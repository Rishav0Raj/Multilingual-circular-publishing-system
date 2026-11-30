"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Landmark } from "lucide-react";
import { api } from "@/lib/client";

export default function Login() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError("");
    const f = new FormData(e.target);
    try { await api("/api/auth/login", { method: "POST", body: { email: f.get("email"), password: f.get("password") } }); router.push("/dashboard"); router.refresh(); }
    catch (err) { setError(err.message); setBusy(false); }
  }
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-6">
        <div className="flex items-center gap-2 text-navy"><Landmark /><span className="font-semibold">Circular Publishing System</span></div>
        <h1 className="text-xl font-bold">Sign in</h1>
        <div><label className="label" htmlFor="email">Email</label><input id="email" name="email" type="email" required className="input" /></div>
        <div><label className="label" htmlFor="password">Password</label><input id="password" name="password" type="password" required className="input" /></div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
        <p className="text-xs text-slate-500">Development accounts: admin@, official@, reviewer.pa@, reviewer.hi@ example.gov.in. Password is set in SEED_PASSWORD.</p>
      </form>
    </main>
  );
}
