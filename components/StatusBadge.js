import { label } from "@/lib/constants";
const tone = {
  published: "bg-green-100 text-green-800", approved: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-800", rejected: "bg-red-100 text-red-800", withdrawn: "bg-red-100 text-red-800",
  processing: "bg-blue-100 text-blue-800", pending: "bg-slate-100 text-slate-700",
  translation_pending: "bg-amber-100 text-amber-800", under_review: "bg-orange-100 text-orange-800",
  ready_for_review: "bg-orange-100 text-orange-800", in_review: "bg-orange-100 text-orange-800",
};
export default function StatusBadge({ status }) {
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${tone[status] || "bg-slate-100 text-slate-700"}`}>{label(status)}</span>;
}
