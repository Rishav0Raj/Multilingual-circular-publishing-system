import Link from "next/link";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/mongodb";
import { State, Publication } from "@/models/index.js";
import { DOC_CATEGORIES, LANGUAGE_CODES, label, langName } from "@/lib/constants";
export const dynamic = "force-dynamic";
const PER = 10;

export default async function StatePortal({ params, searchParams }) {
  if (!LANGUAGE_CODES.includes(params.lang)) notFound();
  await connectDB();
  const state = await State.findOne({ slug: params.state, isActive: true }).lean();
  if (!state) notFound();
  const q = (searchParams.q || "").toLowerCase().trim();
  const cat = searchParams.category || "";
  const page = Math.max(1, Number(searchParams.page) || 1);
  let pubs = await Publication.find({ status: "published", states: state._id, languages: params.lang })
    .populate({ path: "document", select: "title docId referenceNumber category tags priority issueDate department", populate: { path: "department", select: "name" } }).sort("-publishedAt").lean();
  pubs = pubs.filter((p) => p.document && (!cat || p.document.category === cat) &&
    (!q || [p.document.title, p.document.referenceNumber, p.document.department?.name, ...(p.document.tags || [])].join(" ").toLowerCase().includes(q)));
  const pages = Math.max(1, Math.ceil(pubs.length / PER));
  const shown = pubs.slice((page - 1) * PER, page * PER);
  const qs = (o) => "?" + new URLSearchParams({ q, category: cat, ...o }).toString();
  return (
    <main className="mx-auto max-w-4xl px-6 py-8">
      <Link href="/portal" className="text-sm text-navy hover:underline">All states</Link>
      <h1 className="mt-1 text-3xl font-bold text-navy">{state.name}</h1>
      <div className="mt-2 flex flex-wrap gap-2 text-sm">{state.supportedLanguages.map((l) => <Link key={l} href={`/portal/${state.slug}/${l}`} className={`rounded-full px-3 py-1 ${l === params.lang ? "bg-navy text-white" : "border border-navy/30 text-navy"}`}>{langName(l)}</Link>)}</div>
      <form className="card mt-5 flex flex-wrap gap-3 p-4">
        <input name="q" defaultValue={searchParams.q || ""} placeholder="Search title, reference number, department or tag" className="input flex-1" aria-label="Search" />
        <select name="category" defaultValue={cat} className="input w-auto" aria-label="Category"><option value="">All categories</option>{DOC_CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}</select>
        <button className="btn-primary">Search</button>
      </form>
      <div className="mt-5 space-y-3">
        {shown.length === 0 ? <div className="card p-8 text-center text-slate-500">No published documents match. Try a different search or language.</div> :
          shown.map((p) => (
            <Link key={p._id} href={`/portal/${state.slug}/${params.lang}/${p.publicSlug}`} className="card block p-4 hover:border-navy">
              <div className="text-xs text-slate-500">{label(p.document.category)} · {p.document.department?.name} · {new Date(p.publishedAt).toLocaleDateString("en-IN")}</div>
              <div className="font-semibold text-navy">{p.document.title}</div>
              {p.document.referenceNumber && <div className="text-xs text-slate-500">Ref: {p.document.referenceNumber}</div>}
            </Link>))}
      </div>
      {pages > 1 && <div className="mt-5 flex items-center gap-3 text-sm">
        {page > 1 && <Link className="btn-outline" href={qs({ page: page - 1 })}>Previous</Link>}<span>Page {page} of {pages}</span>
        {page < pages && <Link className="btn-outline" href={qs({ page: page + 1 })}>Next</Link>}</div>}
    </main>
  );
}
