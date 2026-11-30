import crypto from "crypto";
import { AuditLog } from "../models/index.js";

export async function audit(user, action, entityType, entityId, metadata = {}) {
  const last = await AuditLog.findOne().sort({ createdAt: -1 }).select("hash").lean();
  const prevHash = last?.hash || "";
  const body = JSON.stringify({ a: user?._id, action, entityType, entityId, metadata, prevHash, t: Date.now() });
  const hash = crypto.createHash("sha256").update(body).digest("hex");
  await AuditLog.create({ actor: user?._id, actorRole: user?.role, action, entityType, entityId, metadata, prevHash, hash });
}
