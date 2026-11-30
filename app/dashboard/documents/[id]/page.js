"use client";
import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { langName } from "@/lib/constants";
import StatusBadge from "@/components/StatusBadge";

export default function DocumentDetail({ params }) {
  const [data, setData] = useState(null);
  const [reviewers, setReviewers] = useState([]);
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api(`/api/documents/${params.id}`).then(setData).catch((e) => setMsg(e.message)), [params.id]);
  useEffect(() => { load(); const t = setInterval(load, 3000); return () => clearInterval(t); }, [load]);
  useEffect(() => { api("/api/users").then((r) => setReviewers(r.users.filter((u) => u.role === "reviewer"))).catch(() => {}); }, []);

  if (!data) return <p className={msg ? "text-red-600" : "text-slate-500"}>{msg || "Loading..."}</p>;
  const { document: d, translations, publication, canPublish } = data;
  const act = async (url, body, confirmText) => {
    if (confirmText && !confirm(confirmText)) return;
    try { await api(url, { method: "POST", body }); setMsg(""); load(); } catch (e) { setMsg(e.message); }
  };
  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><div className="font-mono text-xs text-slate-500">{d.docId}</div><h1 className="text-2xl font-bold text-navy">{d.title}</h1>
          <div className="mt-1 text-sm text-slate-600">{d.department?.name} · {d.states.map((s) => s.name).join(", ")} · Source: {langName(d.sourceLanguage)}</div></div>
        <StatusBadge status={d.status} />
      </div>
      {msg && <p role="alert" className="text-sm text-red-600">{msg}</p>}
      <div className="card overflow-x-auto"><table className="w-full"><thead className="border-b bg-slate-50"><tr><th className="th">Language</th><th className="th">Status</th><th className="th">Progress</th><th className="th">Reviewer</th><th className="th" /></tr></thead>
        <tbody className="divide-y">{translations.map((t) => (
          <tr key={t._id}><td className="td font-medium">{langName(t.language)}{t.mode === "mock" && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-xs text-amber-800">Dev mock</span>}</td>
            <td className="td"><StatusBadge status={t.status} />{t.error?.message && <div className="mt-1 text-xs text-red-600">{t.error.message}</div>}{t.rejectionReason && <div className="mt-1 text-xs text-red-600">Rejected: {t.rejectionReason}</div>}</td>
            <td className="td text-xs">{t.progress?.done}/{t.progress?.total} blocks</td>
            <td className="td text-xs">{t.assignedReviewer?.name || "Unassigned"}
              {reviewers.length > 0 && !["pending", "processing"].includes(t.status) && (
                <select className="input mt-1 py-1 text-xs" value="" onChange={(e) => e.target.value && act(`/api/translations/${t._id}`, { action: "assign", reviewerId: e.target.value })}>
                  <option value="">Assign...</option>{reviewers.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}</select>)}</td>
            <td className="td text-right">{t.status === "failed" && <button className="btn-outline" onClick={() => act(`/api/translations/${t._id}`, { action: "retry" })}>Retry</button>}
              {reviewers.length > 0 && !["pending", "processing", "failed"].includes(t.status) && <Link className="btn-outline" href={`/dashboard/review/${t._id}`}>Open</Link>}</td></tr>))}</tbody></table></div>
      <div className="card p-5">
        <h2 className="mb-2 font-semibold">Publication</h2>
        {publication?.status === "published" ? <p className="mb-3 text-sm">Published. Public link: <Link className="text-navy underline" href={`/portal/${d.states[0]?.slug}/${d.sourceLanguage}/${publication.publicSlug}`}>{publication.publicSlug}</Link></p>
          : <p className="mb-3 text-sm text-slate-600">A document can be published only after every selected language is approved by a reviewer.</p>}
        {canPublish ? <div className="flex gap-2">
          {d.status !== "published" && <button className="btn-green" disabled={d.status !== "approved"} onClick={() => act(`/api/documents/${d._id}/publish`, { action: "publish" }, "Publish this document to the selected state portals?")}>Publish</button>}
          {d.status === "published" && <button className="btn-outline" onClick={() => act(`/api/documents/${d._id}/publish`, { action: "unpublish" }, "Unpublish this document?")}>Unpublish</button>}
          {d.status === "published" && <button className="btn-danger" onClick={() => { const reason = prompt("Reason for withdrawal"); if (reason) act(`/api/documents/${d._id}/publish`, { action: "withdraw", reason }); }}>Withdraw</button>}
        </div> : <p className="text-sm text-slate-500">You do not have publishing rights. Ask an administrator.</p>}
      </div>
    </div>
  );
}
