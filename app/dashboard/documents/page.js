"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import StatusBadge from "@/components/StatusBadge";

export default function Documents() {
  const [docs, setDocs] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    const load = () => api("/api/documents").then((d) => setDocs(d.documents)).catch((e) => setError(e.message));
    load(); const t = setInterval(load, 5000); return () => clearInterval(t);
  }, []);
  if (error) return <p className="text-red-600">{error}</p>;
  if (!docs) return <p className="text-slate-500">Loading...</p>;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold text-navy">Documents</h1><Link href="/dashboard/upload" className="btn-primary">Upload document</Link></div>
      {docs.length === 0 ? <div className="card p-8 text-center text-slate-500">No documents yet. Upload your first circular to begin.</div> :
        <div className="card overflow-x-auto"><table className="w-full"><thead className="border-b bg-slate-50"><tr><th className="th">ID</th><th className="th">Title</th><th className="th">Status</th><th className="th">Translations</th></tr></thead>
          <tbody className="divide-y">{docs.map((d) => (
            <tr key={d._id}><td className="td font-mono text-xs">{d.docId}</td>
              <td className="td"><Link className="font-medium text-navy hover:underline" href={`/dashboard/documents/${d._id}`}>{d.title}</Link><div className="text-xs text-slate-500">{d.department?.name}</div></td>
              <td className="td"><StatusBadge status={d.status} /></td>
              <td className="td text-xs">{d.translations.filter((t) => t.status === "approved").length} of {d.translations.length} approved</td></tr>))}</tbody></table></div>}
    </div>
  );
}
