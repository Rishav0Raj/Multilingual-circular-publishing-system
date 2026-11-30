import { z } from "zod";
import crypto from "crypto";
import { guard, json, HttpError } from "@/lib/api";
import { Document, Translation, Publication } from "@/models/index.js";
import { audit } from "@/lib/audit";

export const POST = guard(["super_admin", "official"], async (req, { params }, user) => {
  if (!(user.role === "super_admin" || user.canPublish)) throw new HttpError(403, "You are not authorized to publish");
  const { action, reason } = z.object({ action: z.enum(["publish", "unpublish", "withdraw"]), reason: z.string().optional() }).parse(await req.json());
  const doc = await Document.findById(params.id);
  if (!doc) throw new HttpError(404, "Document not found");
  const pub = await Publication.findOne({ document: doc._id }).sort("-createdAt");

  if (action === "publish") {
    if (doc.status === "published") throw new HttpError(400, "Already published");
    // Publish gate: every required language must be approved by a human reviewer.
    const ts = await Translation.find({ document: doc._id });
    const missing = doc.targetLanguages.filter((l) => ts.find((t) => t.language === l)?.status !== "approved");
    if (missing.length) throw new HttpError(400, `Cannot publish: not approved yet (${missing.join(", ")})`);
    if (process.env.NODE_ENV === "production" && ts.some((t) => t.mode === "mock")) throw new HttpError(400, "Mock translations cannot be published");
    const languages = [...new Set([doc.sourceLanguage, ...doc.targetLanguages])];
    if (pub && pub.status !== "published") {
      Object.assign(pub, { status: "published", languages, states: doc.states, publishedAt: new Date(), publishedBy: user._id, withdrawnReason: undefined });
      await pub.save();
    } else {
      await Publication.create({ document: doc._id, states: doc.states, languages, status: "published", publishedAt: new Date(), publishedBy: user._id,
        publicSlug: doc.docId.toLowerCase(), verificationCode: crypto.randomBytes(8).toString("hex") });
    }
    doc.status = "published";
  } else {
    if (!pub || pub.status !== "published") throw new HttpError(400, "Document is not published");
    if (action === "withdraw" && !reason) throw new HttpError(400, "A reason is required to withdraw");
    pub.status = action === "withdraw" ? "withdrawn" : "unpublished"; pub.withdrawnReason = reason; await pub.save();
    doc.status = action === "withdraw" ? "withdrawn" : "approved";
  }
  await doc.save();
  await audit(user, `document.${action}`, "Document", doc._id, { reason });
  return json({ ok: true, status: doc.status });
});
