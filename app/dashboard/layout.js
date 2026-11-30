import Link from "next/link";
import { redirect } from "next/navigation";
import { Landmark, LayoutDashboard, Upload, FileText, ClipboardCheck, Users, Globe } from "lucide-react";
import { currentUser } from "@/lib/session";
import { connectDB } from "@/lib/mongodb";
import { Notification } from "@/models/index.js";
import LogoutButton from "@/components/LogoutButton";
import { label } from "@/lib/constants";

export default async function DashboardLayout({ children }) {
  const user = await currentUser();
  if (!user || user.role === "citizen") redirect("/login");
  await connectDB();
  const unread = await Notification.find({ user: user._id, readAt: null }).sort("-createdAt").limit(5).lean();
  const r = user.role;
  const nav = [
    ["/dashboard", "Overview", LayoutDashboard, true],
    ["/dashboard/upload", "Upload document", Upload, r !== "reviewer"],
    ["/dashboard/documents", "Documents", FileText, r !== "reviewer"],
    ["/dashboard/review", "Reviews", ClipboardCheck, r === "reviewer" || r === "super_admin"],
    ["/dashboard/users", "Users", Users, r === "super_admin"],
    ["/portal", "Public portal", Globe, true],
  ].filter((n) => n[3]);
  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-navy text-white md:w-60 md:shrink-0">
        <div className="flex items-center gap-2 border-b-4 border-saffron px-4 py-4 font-semibold"><Landmark size={20} />Circulars</div>
        <nav className="flex gap-1 overflow-x-auto p-2 md:flex-col">
          {nav.map(([href, text, Icon]) => (
            <Link key={href} href={href} className="flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm hover:bg-white/10"><Icon size={16} />{text}</Link>
          ))}
        </nav>
      </aside>
      <div className="flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3">
          <div className="text-sm"><span className="font-medium">{user.name}</span> <span className="text-slate-500">({label(user.role)})</span></div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-600" title={unread.map((n) => n.title).join("\n")}>{unread.length} unread notification{unread.length === 1 ? "" : "s"}</span>
            <LogoutButton />
          </div>
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}
