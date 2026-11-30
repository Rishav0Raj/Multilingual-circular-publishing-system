import bcrypt from "bcryptjs";
import { z } from "zod";
import { cookies } from "next/headers";
import { connectDB } from "@/lib/mongodb";
import { User } from "@/models/index.js";
import { signToken } from "@/lib/session";
import { json } from "@/lib/api";

const attempts = globalThis._loginAttempts || (globalThis._loginAttempts = new Map());

export async function POST(req) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rec = attempts.get(ip) || { n: 0, t: Date.now() };
  if (Date.now() - rec.t > 15 * 60 * 1000) { rec.n = 0; rec.t = Date.now(); }
  if (rec.n >= 10) return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
  try {
    const { email, password } = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(await req.json());
    await connectDB();
    const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
    const ok = user && user.isActive && (await bcrypt.compare(password, user.passwordHash));
    if (!ok) { rec.n++; attempts.set(ip, rec); return json({ error: "Invalid email or password" }, 401); }
    user.lastLoginAt = new Date(); await user.save();
    cookies().set("session", await signToken(user._id), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 8 * 3600 });
    return json({ ok: true, role: user.role });
  } catch (e) {
    return json({ error: "Enter a valid email and password" }, 400);
  }
}
