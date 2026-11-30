import Link from "next/link";
import { connectDB } from "@/lib/mongodb";
import { State } from "@/models/index.js";
import { langName } from "@/lib/constants";
export const dynamic = "force-dynamic";

export default async function PortalHome() {
  await connectDB();
  const states = await State.find({ isActive: true }).sort("name").lean();
  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <h1 className="text-3xl font-bold text-navy">Government circulars and orders</h1>
      <p className="mt-2 text-slate-600">Choose your state and language. Every document here has been reviewed by a human language reviewer.</p>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {states.map((s) => (
          <div key={s._id} className="card border-t-4 border-t-saffron p-4">
            <h2 className="font-semibold text-navy">{s.name}</h2>
            <div className="mt-2 flex flex-wrap gap-2">{s.supportedLanguages.map((l) => <Link key={l} href={`/portal/${s.slug}/${l}`} className="rounded-full border border-navy/30 px-3 py-1 text-sm text-navy hover:bg-navy-50">{langName(l)}</Link>)}</div>
          </div>))}
      </div>
    </main>
  );
}
