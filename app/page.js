import Link from "next/link";
import { Landmark } from "lucide-react";
export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center px-6">
      <div className="mb-4 flex items-center gap-3 text-navy"><Landmark size={32} /><span className="text-lg font-semibold">Circular Publishing System</span></div>
      <h1 className="text-3xl font-bold text-navy">Government circulars in your language</h1>
      <p className="mt-3 text-slate-600">Officials upload an order once. AI drafts the translations, language reviewers verify them, and only approved versions reach citizens.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/portal" className="btn-primary">Browse public documents</Link>
        <Link href="/login" className="btn-outline">Official sign in</Link>
      </div>
    </main>
  );
}
