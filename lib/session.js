import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { connectDB } from "./mongodb.js";
import { User } from "../models/index.js";

const key = () => new TextEncoder().encode(process.env.JWT_SECRET);

export async function signToken(uid) {
  return new SignJWT({ uid: String(uid) }).setProtectedHeader({ alg: "HS256" }).setExpirationTime("8h").sign(key());
}
export async function verifyToken(token) {
  try { return (await jwtVerify(token, key())).payload; } catch { return null; }
}
// Always re-loads the user so deactivation / role changes apply immediately.
export async function currentUser() {
  const token = cookies().get("session")?.value;
  if (!token) return null;
  const p = await verifyToken(token);
  if (!p) return null;
  await connectDB();
  const u = await User.findById(p.uid).lean();
  return u && u.isActive ? u : null;
}
