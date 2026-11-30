import { cookies } from "next/headers";
import { json } from "@/lib/api";
export async function POST() { cookies().delete("session"); return json({ ok: true }); }
