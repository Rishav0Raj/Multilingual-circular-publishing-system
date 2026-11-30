import { z } from "zod";
import { guard, json, HttpError } from "@/lib/api";
import { User } from "@/models/index.js";
import { audit } from "@/lib/audit";

export const PATCH = guard(["super_admin"], async (req, { params }, admin) => {
  const d = z.object({ isActive: z.boolean().optional(), canPublish: z.boolean().optional() }).parse(await req.json());
  if (String(admin._id) === params.id && d.isActive === false) throw new HttpError(400, "You cannot deactivate your own account");
  const u = await User.findByIdAndUpdate(params.id, d, { new: true });
  if (!u) throw new HttpError(404, "User not found");
  await audit(admin, "user.update", "User", u._id, d);
  return json({ ok: true });
});
