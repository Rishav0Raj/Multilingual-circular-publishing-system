"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { LANGUAGES, DOC_CATEGORIES, PRIORITIES, label } from "@/lib/constants";

export default function Upload() {
  const router = useRouter();
  const [meta, setMeta] = useState({ states: [], departments: [] });
  const [file, setFile] = useState(null);
  const [states, setStates] = useState([]);
  const [langs, setLangs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { api("/api/meta").then(setMeta).catch((e) => setError(e.message)); }, []);
  const toggle = (arr, set, v) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  async function submit(e) {
    e.preventDefault(); setError("");
    if (!file) return setError("Choose a PDF or DOCX file");
    const f = new FormData(e.target);
    f.set("file", file); f.set("states", JSON.stringify(states)); f.set("targetLanguages", JSON.stringify(langs));
    setBusy(true);
    try { const r = await api("/api/documents", { method: "POST", body: f }); router.push(`/dashboard/documents/${r.id}`); }
    catch (err) { setError(err.message); setBusy(false); }
  }
  return (
    <form onSubmit={submit} className="mx-auto max-w-3xl space-y-5">
      <h1 className="text-2xl font-bold text-navy">Upload document</h1>
      <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); setFile(e.dataTransfer.files[0]); }}
        className="card flex cursor-pointer flex-col items-center gap-1 border-dashed p-8 text-center">
        <span className="font-medium text-navy">{file ? file.name : "Drop a PDF or DOCX here, or click to choose"}</span>
        <span className="text-xs text-slate-500">Up to 20 MB. Text is extracted automatically.</span>
        <input type="file" accept=".pdf,.docx" className="sr-only" onChange={(e) => setFile(e.target.files[0])} />
      </label>
      <div className="card grid gap-4 p-5 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label">Title</label><input name="title" required className="input" /></div>
        <div className="sm:col-span-2"><label className="label">Description</label><textarea name="description" rows={2} className="input" /></div>
        <div><label className="label">Reference number</label><input name="referenceNumber" className="input" /></div>
        <div><label className="label">Issuing department</label>
          <select name="department" required className="input"><option value="">Select</option>{meta.departments.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}</select></div>
        <div><label className="label">Category</label>
          <select name="category" required className="input">{DOC_CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}</select></div>
        <div><label className="label">Priority</label>
          <select name="priority" defaultValue="normal" className="input">{PRIORITIES.map((p) => <option key={p} value={p}>{label(p)}</option>)}</select></div>
        <div><label className="label">Issue date</label><input name="issueDate" type="date" className="input" /></div>
        <div><label className="label">Effective date</label><input name="effectiveDate" type="date" className="input" /></div>
        <div><label className="label">Source language</label>
          <select name="sourceLanguage" defaultValue="en" className="input">{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}</select></div>
        <div><label className="label">Tags (comma separated)</label><input name="tags" className="input" /></div>
      </div>
      <fieldset className="card p-5"><legend className="px-1 text-sm font-medium">Applicable states</legend>
        <div className="flex flex-wrap gap-3">{meta.states.map((s) => <label key={s._id} className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={states.includes(s._id)} onChange={() => toggle(states, setStates, s._id)} />{s.name}</label>)}</div></fieldset>
      <fieldset className="card p-5"><legend className="px-1 text-sm font-medium">Translate into</legend>
        <div className="flex flex-wrap gap-3">{LANGUAGES.map((l) => <label key={l.code} className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={langs.includes(l.code)} onChange={() => toggle(langs, setLangs, l.code)} />{l.name}</label>)}</div>
        <p className="mt-2 text-xs text-slate-500">Translations are AI drafts. Nothing is published until a human reviewer approves each language.</p></fieldset>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button className="btn-primary" disabled={busy}>{busy ? "Uploading..." : "Upload and start translation"}</button>
    </form>
  );
}
