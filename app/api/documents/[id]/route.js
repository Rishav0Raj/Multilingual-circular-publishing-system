import mongoose from "mongoose";
import { guard, json, HttpError } from "@/lib/api";
import { Document, Translation, Publication } from "@/models/index.js";

export const GET = guard(["super_admin", "official"], async (req, { params }, user) => {
  if (!mongoose.isValidObjectId(params.id)) throw new HttpError(404, "Not found");
  const doc = await Document.findById(params.id).select("-blocks").populate("department", "name").populate("states", "name slug").lean();
  if (!doc || (user.role !== "super_admin" && String(doc.uploadedBy) !== String(user._id))) throw new HttpError(404, "Document not found");
  const translations = await Translation.find({ document: doc._id }).select("-blocks -revisions").populate("assignedReviewer", "name").lean();
  const publication = await Publication.findOne({ document: doc._id }).sort("-createdAt").lean();
  return json({ document: doc, translations, publication, canPublish: user.role === "super_admin" || user.canPublish });
});
