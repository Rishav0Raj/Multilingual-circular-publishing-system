import Link from "next/link";
import { currentUser } from "@/lib/session";
import { connectDB } from "@/lib/mongodb";
import { Document, Translation, Publication, State, Notification } from "@/models/index.js";

export default async function Overview() {
  const user = await currentUser();
  await connectDB();
  const mine = user.role === "official" ? { uploadedBy: user._id } : {};
  const [total, published, review, inProgress, states, downloads, notes] = await Promise.all([
    Document.countDocuments(mine), Document.countDocuments({ ...mine, status: "published" }),
    Translation.countDocuments({ status: { $in: ["ready_for_review", "in_review"] }, ...(user.role === "reviewer" ? { assignedReviewer: user._id } : {}) }),
    Translation.countDocuments({ status: { $in: ["pending", "processing"] } }), State.countDocuments({ isActive: true }),
    Publication.aggregate([{ $group: { _id: null, n: { $sum: "$downloadCount" }, v: { $sum: "$viewCount" } } }]),
    Notification.find({ user: user._id }).sort("-createdAt").limit(8).lean(),
  ]);
  const cards = [["Total documents", total], ["Published", published], ["Pending reviews", review], ["Translations in progress", inProgress], ["Active states", states], ["Public views", downloads[0]?.v || 0]];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-navy">Overview</h1>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(([t, n]) => <div key={t} className="card border-l-4 border-l-saffron p-4"><div className="text-sm text-slate-500">{t}</div><div className="text-3xl font-bold text-navy">{n}</div></div>)}
      </div>
      <div className="card p-4">
        <h2 className="mb-3 font-semibold">Recent notifications</h2>
        {notes.length === 0 ? <p className="text-sm text-slate-500">Nothing yet. Notifications appear here when translations finish or reviews are assigned.</p> :
          <ul className="divide-y">{notes.map((n) => <li key={n._id} className="py-2 text-sm"><Link href={n.link || "#"} className="font-medium text-navy hover:underline">{n.title}</Link><div className="text-slate-500">{n.message}</div></li>)}</ul>}
      </div>
    </div>
  );
}
