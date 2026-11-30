import bcrypt from "bcryptjs";
import { z } from "zod";
import { guard, json, HttpError } from "@/lib/api";
import { User } from "@/models/index.js";
import { ROLES, LANGUAGE_CODES } from "@/lib/constants";
import { audit } from "@/lib/audit";

export const GET = guard(["super_admin"], async () => json({ users: await User.find().sort("role name").lean() }));

export const POST = guard(["super_admin"], async (req, ctx, user) => {
  const d = z.object({
    name: z.string().min(2), email: z.string().email(), password: z.string().min(8, "Password must be at least 8 characters"),
    role: z.enum(Object.values(ROLES)), languages: z.array(z.enum(LANGUAGE_CODES)).default([]), canPublish: z.boolean().default(false),
  }).parse(await req.json());
  if (await User.findOne({ email: d.email.toLowerCase() })) throw new HttpError(409, "A user with this email already exists");
  const u = await User.create({ ...d, passwordHash: await bcrypt.hash(d.password, 12) });
  await audit(user, "user.create", "User", u._id, { email: d.email, role: d.role });
  return json({ id: u._id }, 201);
});
