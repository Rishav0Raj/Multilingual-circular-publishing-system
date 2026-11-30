import { Translation, Document, User, Notification } from "../models/index.js";
import { translateTexts } from "./ai.js";
import { LOW_RESOURCE_LANGUAGES } from "./constants.js";

const LOCKED = ["published", "scheduled", "archived", "withdrawn", "draft"];

export async function recomputeDocStatus(docId) {
  const doc = await Document.findById(docId);
  if (!doc || LOCKED.includes(doc.status)) return;
  const ts = await Translation.find({ document: docId }).select("status").lean();
  let s = "under_review";
  if (!ts.length) s = "uploaded";
  else if (ts.some((t) => t.status === "processing")) s = "processing";
  else if (ts.some((t) => ["pending", "failed"].includes(t.status))) s = "translation_pending";
  else if (ts.every((t) => t.status === "approved")) s = "approved";
  if (doc.status !== s) { doc.status = s; await doc.save(); }
}

// Runs in the background (fire-and-forget from the API). Progress and errors are stored on the Translation.
export async function runTranslation(translationId) {
  const t = await Translation.findById(translationId);
  if (!t) return;
  const doc = await Document.findById(t.document).lean();
  const attempts = (t.error?.attempts || 0);
  t.status = "processing"; t.error = undefined; t.rejectionReason = undefined; t.approvedBy = undefined; t.approvedAt = undefined;
  t.blocks = doc.blocks.map((b) => ({ index: b.index, type: b.type, source: b.text, status: "pending" }));
  t.progress = { done: 0, total: t.blocks.length };
  await t.save();
  await recomputeDocStatus(doc._id);
  const BATCH = 15;
  try {
    for (let i = 0; i < t.blocks.length; i += BATCH) {
      const slice = t.blocks.slice(i, i + BATCH);
      const out = await translateTexts(slice.map((b) => b.source), doc.sourceLanguage, t.language);
      slice.forEach((b, j) => {
        const r = out.results[j];
        b.aiText = r.text; b.confidence = r.confidence; b.uncertainTerms = r.uncertain;
        b.flagged = r.confidence < 0.7 || r.uncertain.length > 0 || LOW_RESOURCE_LANGUAGES.includes(t.language);
        b.status = "translated"; b.editedText = undefined;
      });
      t.mode = out.mode; t.aiModel = out.model; t.progress.done = Math.min(i + BATCH, t.blocks.length);
      await t.save();
    }
    t.status = "ready_for_review";
    if (!t.assignedReviewer) {
      const rv = await User.findOne({ role: "reviewer", isActive: true, languages: t.language }).select("_id");
      if (rv) {
        t.assignedReviewer = rv._id;
        await Notification.create({ user: rv._id, type: "review_assigned", title: `New ${t.language.toUpperCase()} translation to review`, message: doc.title, link: `/dashboard/review/${t._id}` });
      }
    }
    await Notification.create({ user: doc.uploadedBy, type: "translation_ready", title: `Translation ready (${t.language.toUpperCase()})`, message: doc.title, link: `/dashboard/documents/${doc._id}` });
  } catch (e) {
    t.status = "failed"; t.error = { message: e.message, attempts: attempts + 1, at: new Date() };
  }
  await t.save();
  await recomputeDocStatus(doc._id);
}
