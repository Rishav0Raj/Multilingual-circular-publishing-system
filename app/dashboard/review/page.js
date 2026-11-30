"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { langName } from "@/lib/constants";
import StatusBadge from "@/components/StatusBadge";

export default function ReviewList() {
  const [items, setItems] = useState(null);
  useEffect(() => { api("/api/translations").then((d) => setItems(d.translations)); }, []);
  if (!items) return <p className="text-slate-500">Loading...</p>;
  return (
    <div className="space-y-4"><h1 className="text-2xl font-bold text-navy">Translation reviews</h1>
      {items.length === 0 ? <div className="card p-8 text-center text-slate-500">No translations are waiting for review.</div> :
        <div className="card overflow-x-auto"><table className="w-full"><thead className="border-b bg-slate-50"><tr><th className="th">Document</th><th className="th">Language</th><th className="th">Status</th></tr></thead>
          <tbody className="divide-y">{items.map((t) => <tr key={t._id}><td className="td"><Link className="font-medium text-navy hover:underline" href={`/dashboard/review/${t._id}`}>{t.document?.title}</Link></td><td className="td">{langName(t.language)}</td><td className="td"><StatusBadge status={t.status} /></td></tr>)}</tbody></table></div>}
    </div>
  );
}
