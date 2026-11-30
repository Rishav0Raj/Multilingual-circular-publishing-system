"use client";
import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/client";
import { langName } from "@/lib/constants";
import StatusBadge from "@/components/StatusBadge";

export default function ReviewWorkspace({ params }) {
  const [data, setData] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [msg, setMsg] = useState("");
  const load = useCallback(() => api(`/api/translations/${params.id}`).then(setData).catch((e) => setMsg(e.message)), [params.id]);
  useEffect(() => { load(); }, [load]);
  if (!data) return <p className={msg ? "text-red-600" : "text-slate-500"}>{msg || "Loading..."}</p>;
  const { translation: t, document: doc, reviews } = data;
  const editable = ["ready_for_review", "in_review", "rejected"].includes(t.status);
  const post = async (body, confirmText) => {
    if (confirmText && !confirm(confirmText)) return;
    try { await api(`/api/translations/${t._id}`, { method: "POST", body }); setMsg(""); await load(); } catch (e) { setMsg(e.message); }
  };
  const save = async (index) => {
    try { await api(`/api/translations/${t._id}`, { method: "PATCH", body: { index, text: drafts[index] } }); setDrafts((d) => { const n = { ...d }; delete n[index]; return n; }); setMsg(""); await load(); } catch (e) { setMsg(e.message); }
  };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><div className="font-mono text-xs text-slate-500">{doc.docId}</div><h1 className="text-2xl font-bold text-navy">{doc.title}</h1>
          <p className="text-sm text-slate-600">{langName(doc.sourceLanguage)} to {langName(t.language)}</p></div>
        <StatusBadge status={t.status} />
      </div>
      {t.mode === "mock" && <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">This text is development mock output, not an AI translation. Set AI_MODE=gemini to translate for real.</p>}
      <p className="text-sm text-slate-500">AI-assisted draft. Your edits and approval make it the verified version. It is not a legally certified translation.</p>
      {msg && <p role="alert" className="text-sm text-red-600">{msg}</p>}
      <div className="space-y-3">
        {t.blocks.map((b) => {
          const current = drafts[b.index] ?? b.editedText ?? b.aiText ?? "";
          return (
            <div key={b.index} className={`card grid gap-3 p-4 md:grid-cols-2 ${b.flagged ? "border-l-4 border-l-saffron" : ""}`}>
              <div><div className="mb-1 text-xs text-slate-500">Original {b.type === "heading" && "(heading)"}</div><p className="whitespace-pre-wrap text-sm">{b.source}</p></div>
              <div>
                <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                  <span>{b.editedText ? "Edited by reviewer" : "AI draft"}{b.flagged && " · Check this block"}{b.uncertainTerms?.length > 0 && ` · Unsure: ${b.uncertainTerms.join(", ")}`}</span>
                  {editable && <button className="text-navy hover:underline" onClick={() => post({ action: "regenerate", index: b.index })}>Regenerate</button>}
                </div>
                <textarea className="input min-h-[80px] text-sm" value={current} disabled={!editable} onChange={(e) => setDrafts({ ...drafts, [b.index]: e.target.value })} />
                {drafts[b.index] !== undefined && <button className="btn-primary mt-2 py-1" onClick={() => save(b.index)}>Save edit</button>}
              </div>
            </div>
          );
        })}
      </div>
      {editable && (
        <div className="card flex flex-wrap gap-2 p-4">
          <button className="btn-green" disabled={Object.keys(drafts).length > 0} onClick={() => post({ action: "approve" }, "Approve this translation as accurate?")}>Approve</button>
          <button className="btn-danger" onClick={() => { const reason = prompt("Reason for rejecting"); if (reason) post({ action: "reject", reason }); }}>Reject</button>
          <button className="btn-outline" onClick={() => { const reason = prompt("Why should this be retranslated?") ; if (reason !== null) post({ action: "retranslate", reason }, "Retranslate? Reviewer edits will be replaced."); }}>Request retranslation</button>
          {Object.keys(drafts).length > 0 && <span className="self-center text-xs text-slate-500">Save your edits before approving.</span>}
        </div>)}
      <div className="card p-4"><h2 className="mb-2 font-semibold">History</h2>
        {reviews.length === 0 ? <p className="text-sm text-slate-500">No review activity yet.</p> :
          <ul className="space-y-1 text-sm">{reviews.map((r) => <li key={r._id}><b>{r.reviewer?.name}</b> {r.action}{r.reason ? `: ${r.reason}` : ""} <span className="text-xs text-slate-500">{new Date(r.createdAt).toLocaleString()}</span></li>)}</ul>}
        <p className="mt-2 text-xs text-slate-500">{t.revisions.length} edit(s) recorded.</p></div>
    </div>
  );
}
