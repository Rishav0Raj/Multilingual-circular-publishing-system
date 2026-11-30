"use client";
import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/client";
import { ROLES, LANGUAGES, label } from "@/lib/constants";

export default function Users() {
  const [users, setUsers] = useState([]);
  const [msg, setMsg] = useState("");
  const [langs, setLangs] = useState([]);
  const load = useCallback(() => api("/api/users").then((d) => setUsers(d.users)).catch((e) => setMsg(e.message)), []);
  useEffect(() => { load(); }, [load]);
  async function create(e) {
    e.preventDefault(); const f = new FormData(e.target);
    try { await api("/api/users", { method: "POST", body: { name: f.get("name"), email: f.get("email"), password: f.get("password"), role: f.get("role"), canPublish: f.get("canPublish") === "on", languages: langs } }); e.target.reset(); setLangs([]); setMsg(""); load(); }
    catch (err) { setMsg(err.message); }
  }
  const patch = (id, body) => api(`/api/users/${id}`, { method: "PATCH", body }).then(load).catch((e) => setMsg(e.message));
  return (
    <div className="space-y-5"><h1 className="text-2xl font-bold text-navy">Users</h1>
      {msg && <p role="alert" className="text-sm text-red-600">{msg}</p>}
      <form onSubmit={create} className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <input name="name" placeholder="Full name" required className="input" /><input name="email" type="email" placeholder="Email" required className="input" />
        <input name="password" type="password" placeholder="Password (8+ characters)" required minLength={8} className="input" />
        <select name="role" className="input">{Object.values(ROLES).map((r) => <option key={r} value={r}>{label(r)}</option>)}</select>
        <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-4">{LANGUAGES.map((l) => <label key={l.code} className="flex items-center gap-1 text-xs"><input type="checkbox" checked={langs.includes(l.code)} onChange={() => setLangs(langs.includes(l.code) ? langs.filter((x) => x !== l.code) : [...langs, l.code])} />{l.name}</label>)}<span className="text-xs text-slate-500">(languages: for reviewers)</span></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="canPublish" />Can publish</label>
        <button className="btn-primary">Add user</button>
      </form>
      <div className="card overflow-x-auto"><table className="w-full"><thead className="border-b bg-slate-50"><tr><th className="th">Name</th><th className="th">Role</th><th className="th">Publish</th><th className="th">Status</th></tr></thead>
        <tbody className="divide-y">{users.map((u) => (
          <tr key={u._id}><td className="td"><div className="font-medium">{u.name}</div><div className="text-xs text-slate-500">{u.email}</div></td><td className="td">{label(u.role)}</td>
            <td className="td"><input type="checkbox" aria-label="Can publish" checked={!!u.canPublish} onChange={(e) => patch(u._id, { canPublish: e.target.checked })} /></td>
            <td className="td"><button className="btn-outline py-1" onClick={() => patch(u._id, { isActive: !u.isActive })}>{u.isActive ? "Deactivate" : "Activate"}</button></td></tr>))}</tbody></table></div>
    </div>
  );
}
