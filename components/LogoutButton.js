"use client";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { api } from "@/lib/client";
export default function LogoutButton() {
  const router = useRouter();
  return <button className="btn-outline" onClick={async () => { await api("/api/auth/logout", { method: "POST" }); router.push("/login"); router.refresh(); }}><LogOut size={16} />Sign out</button>;
}
