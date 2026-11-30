import { guard, json } from "@/lib/api";
import { Translation } from "@/models/index.js";

export const GET = guard(["super_admin", "reviewer"], async (req, ctx, user) => {
  const q = user.role === "super_admin" ? {} : { $or: [{ assignedReviewer: user._id }, { assignedReviewer: null, language: { $in: user.languages } }] };
  const items = await Translation.find({ ...q, status: { $nin: ["pending", "processing", "failed"] } })
    .select("-blocks -revisions").populate("document", "title docId category priority").sort("-updatedAt").limit(200).lean();
  return json({ translations: items });
});
