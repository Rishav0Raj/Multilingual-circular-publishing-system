import mongoose from "mongoose";
import { z } from "zod";
import { guard, json, HttpError } from "@/lib/api";
import { Translation, Document, Review, Notification, User } from "@/models/index.js";
import { runTranslation, recomputeDocStatus } from "@/lib/translate";
import { translateTexts } from "@/lib/ai";
import { audit } from "@/lib/audit";

async function load(id, user, write) {
  if (!mongoose.isValidObjectId(id)) throw new HttpError(404, "Not found");
  const t = await Translation.findById(id);
  if (!t) throw new HttpError(404, "Translation not found");
  const doc = await Document.findById(t.document).select("title docId sourceLanguage uploadedBy").lean();
  const isAdmin = user.role === "super_admin";
  const isReviewer = user.role === "reviewer" && (String(t.assignedReviewer) === String(user._id) || (!t.assignedReviewer && user.languages.includes(t.language)));
  const isOwner = user.role === "official" && String(doc.uploadedBy) === String(user._id);
  if (!(isAdmin || isReviewer || (!write && isOwner))) throw new HttpError(403, "You do not have access to this translation");
  return { t, doc, isAdmin };
}

export const GET = guard(["super_admin", "reviewer", "official"], async (req, { params }, user) => {
  const { t, doc } = await load(params.id, user, false);
  const reviews = await Review.find({ translation: t._id }).populate("reviewer", "name").sort("-createdAt").limit(50).lean();
  return json({ translation: t.toObject(), document: doc, reviews });
});

// Edit one block (reviewer)
export const PATCH = guard(["super_admin", "reviewer"], async (req, { params }, user) => {
  const { index, text } = z.object({ index: z.number().int(), text: z.string().min(1) }).parse(await req.json());
  const { t } = await load(params.id, user, true);
  if (!["ready_for_review", "in_review", "rejected"].includes(t.status)) throw new HttpError(400, "This translation can no longer be edited");
  const b = t.blocks.find((x) => x.index === index);
  if (!b) throw new HttpError(404, "Block not found");
  b.editedText = text; b.flagged = false;
  t.revisions.push({ rev: t.revisions.length + 1, editedBy: user._id, index, text });
  t.status = "in_review"; t.rejectionReason = undefined;
  await t.save(); await recomputeDocStatus(t.document);
  await audit(user, "translation.edit", "Translation", t._id, { index });
  return json({ ok: true });
});

export const POST = guard(["super_admin", "reviewer", "official"], async (req, { params }, user) => {
  const body = z.object({
    action: z.enum(["approve", "reject", "retranslate", "retry", "regenerate", "comment", "assign"]),
    reason: z.string().optional(), index: z.number().int().optional(), comment: z.string().optional(), reviewerId: z.string().optional(),
  }).parse(await req.json());
  const { t, doc, isAdmin } = await load(params.id, user, body.action !== "retry");
  const log = (extra = {}) => Review.create({ translation: t._id, reviewer: user._id, action: body.action, ...extra });
  const notifyOwner = (title) => Notification.create({ user: doc.uploadedBy, type: `translation_${body.action}`, title, message: doc.title, link: `/dashboard/documents/${t.document}` });

  switch (body.action) {
    case "approve": {
      if (user.role === "official") throw new HttpError(403, "Only reviewers can approve");
      if (!["ready_for_review", "in_review"].includes(t.status)) throw new HttpError(400, "This translation is not ready for approval");
      if (t.blocks.some((b) => b.status !== "translated")) throw new HttpError(400, "Some blocks are not translated yet");
      if (t.mode === "mock" && process.env.NODE_ENV === "production") throw new HttpError(400, "Mock translations cannot be approved");
      t.status = "approved"; t.approvedBy = user._id; t.approvedAt = new Date(); await t.save();
      await log(); await notifyOwner(`Translation approved (${t.language.toUpperCase()})`); break;
    }
    case "reject": {
      if (user.role === "official") throw new HttpError(403, "Only reviewers can reject");
      if (!body.reason?.trim()) throw new HttpError(400, "Give a reason for rejecting");
      t.status = "rejected"; t.rejectionReason = body.reason; await t.save();
      await log({ reason: body.reason }); await notifyOwner(`Translation rejected (${t.language.toUpperCase()})`); break;
    }
    case "retranslate": {
      if (user.role === "official") throw new HttpError(403, "Only reviewers can request retranslation");
      await log({ reason: body.reason });
      if (process.env.VERCEL) await runTranslation(t._id).catch(console.error);
      else runTranslation(t._id).catch(console.error);
      break;
    }
    case "retry": {
      if (t.status !== "failed") throw new HttpError(400, "Only failed translations can be retried");
      if (process.env.VERCEL) await runTranslation(t._id).catch(console.error);
      else runTranslation(t._id).catch(console.error);
      break;
    }
    case "regenerate": {
      if (user.role === "official") throw new HttpError(403, "Not allowed");
      const b = t.blocks.find((x) => x.index === body.index);
      if (!b) throw new HttpError(404, "Block not found");
      const out = await translateTexts([b.source], doc.sourceLanguage, t.language);
      Object.assign(b, { aiText: out.results[0].text, editedText: undefined, confidence: out.results[0].confidence, uncertainTerms: out.results[0].uncertain, status: "translated" });
      await t.save(); break;
    }
    case "comment": {
      if (!body.comment?.trim()) throw new HttpError(400, "Write a comment first");
      await log({ blockIndex: body.index, comment: body.comment }); break;
    }
    case "assign": {
      if (!isAdmin) throw new HttpError(403, "Only admins can assign reviewers");
      const rv = await User.findOne({ _id: body.reviewerId, role: "reviewer", isActive: true });
      if (!rv) throw new HttpError(400, "Reviewer not found");
      t.assignedReviewer = rv._id; await t.save();
      await Notification.create({ user: rv._id, type: "review_assigned", title: "Translation assigned to you", message: doc.title, link: `/dashboard/review/${t._id}` }); break;
    }
  }
  await recomputeDocStatus(t.document);
  await audit(user, `translation.${body.action}`, "Translation", t._id, { reason: body.reason });
  return json({ ok: true });
});
