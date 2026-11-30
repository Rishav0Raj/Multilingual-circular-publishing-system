import Link from "next/link";
import { notFound } from "next/navigation";
import { connectDB } from "@/lib/mongodb";
import { State, Publication, Translation, Document } from "@/models/index.js";
import { langName, label } from "@/lib/constants";
export const dynamic = "force-dynamic";

export default async function PublicDocument({ params }) {
  await connectDB();
  const state = await State.findOne({ slug: params.state }).lean();
  const pub = state && await Publication.findOne({ publicSlug: params.slug, status: "published", states: state._id }).lean();
  if (!pub || !pub.languages.includes(params.lang)) notFound();
  const doc = await Document.findById(pub.document).populate("department", "name").lean();
  let blocks;
  if (params.lang === doc.sourceLanguage) blocks = doc.blocks.map((b) => ({ index: b.index, type: b.type, text: b.text }));
  else {
    const t = await Translation.findOne({ document: doc._id, language: params.lang, status: "approved" }).lean();
    if (!t) notFound(); // never show unapproved translations
    blocks = t.blocks.map((b) => ({ index: b.index, type: b.type, text: b.editedText ?? b.aiText }));
  }
  await Publication.updateOne({ _id: pub._id }, { $inc: { viewCount: 1 } });
  return (
    <main className="mx-auto max-w-3xl px-6 py-8 print:py-0">
      <Link href={`/portal/${params.state}/${params.lang}`} className="text-sm text-navy hover:underline print:hidden">Back to {state.name}</Link>
      <div className="mt-2 text-xs text-slate-500">{label(doc.category)} · {doc.department?.name} · Published {new Date(pub.publishedAt).toLocaleDateString("en-IN")}</div>
      <h1 className="text-2xl font-bold text-navy">{doc.title}</h1>
      {doc.referenceNumber && <div className="text-sm text-slate-600">Reference: {doc.referenceNumber}</div>}
      <div className="mt-3 flex flex-wrap gap-2 text-sm print:hidden">
        {pub.languages.map((l) => <Link key={l} href={`/portal/${params.state}/${l}/${pub.publicSlug}`} className={`rounded-full px-3 py-1 ${l === params.lang ? "bg-navy text-white" : "border border-navy/30 text-navy"}`}>{langName(l)}</Link>)}
      </div>
      <article className="card mt-5 space-y-3 p-6" dir={params.lang === "ur" ? "rtl" : "ltr"}>
        {blocks.map((b) => b.type === "heading" ? <h2 key={b.index} className="text-lg font-semibold">{b.text}</h2> : <p key={b.index} className="whitespace-pre-wrap leading-relaxed">{b.text}</p>)}
      </article>
      <p className="mt-4 text-xs text-slate-500">This {params.lang === doc.sourceLanguage ? "is the original text." : "translation was prepared with AI assistance and verified by a human reviewer."} It is not a legally certified translation. Verification code: {pub.verificationCode}</p>
      <p className="mt-2 text-xs text-slate-500 print:hidden">Use your browser's Print option and choose Save as PDF to download this page.</p>
    </main>
  );
}
