import { NextResponse } from "next/server";
import { currentUser } from "./session.js";
import { connectDB } from "./mongodb.js";

export class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
export const json = (data, status = 200) => NextResponse.json(data, { status });

// Server-side RBAC: every protected route handler is wrapped in guard().
export function guard(roles, fn) {
  return async (req, ctx) => {
    try {
      const user = await currentUser();
      if (!user) return json({ error: "Not signed in" }, 401);
      if (roles && !roles.includes(user.role)) return json({ error: "You do not have permission to do this" }, 403);
      await connectDB();
      return await fn(req, ctx, user);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status);
      if (e?.name === "ZodError") return json({ error: e.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") }, 400);
      console.error(e);
      return json({ error: "Something went wrong" }, 500);
    }
  };
}
