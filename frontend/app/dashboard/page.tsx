"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Protected from "@/components/Protected";
import { useAuth } from "@/context/AuthProvider";
import { api } from "@/lib/api";
import { LANGUAGES } from "@/lib/languages";
import type { SessionInfo } from "@/lib/types";

export default function DashboardPage() {
  return (
    <Protected>
      <Dashboard />
    </Protected>
  );
}

function Dashboard() {
  const { profile, signOut } = useAuth();
  const router = useRouter();
  const isMentor = profile?.role === "mentor";

  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState("javascript");
  const [link, setLink] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api<{ sessions: SessionInfo[] }>("/api/sessions");
      setSessions(data.sessions);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load sessions");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function createSession(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    try {
      const data = await api<{ session: SessionInfo }>("/api/sessions", {
        method: "POST",
        body: JSON.stringify({ title, language }),
      });
      router.push(`/session/${data.session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create session");
    }
  }

  function joinByLink(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const id = link.trim().split("/").filter(Boolean).pop();
    if (id) router.push(`/session/${id}`);
  }

  async function copyInvite(id: string) {
    const url = `${window.location.origin}/session/${id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      window.prompt("Copy this invite link:", url);
    }
  }

  const inputClass =
    "w-full rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 outline-none focus:border-blue-500";

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-slate-400">
            {profile?.full_name} ({profile?.role})
          </p>
        </div>
        <button onClick={signOut} className="rounded-lg border border-slate-600 px-4 py-2 text-sm hover:bg-slate-800">
          Sign out
        </button>
      </header>

      {error && <p className="rounded-lg bg-red-900/40 p-3 text-sm text-red-300">{error}</p>}

      {isMentor ? (
        <form onSubmit={createSession} className="space-y-3 rounded-xl border border-slate-700 bg-slate-800 p-4">
          <h2 className="font-semibold">Create a session</h2>
          <input
            placeholder="Session title (for example: React basics)"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={inputClass}
          />
          <select value={language} onChange={(e) => setLanguage(e.target.value)} className={inputClass}>
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
          <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 font-medium hover:bg-blue-500">
            Create and open
          </button>
        </form>
      ) : (
        <form onSubmit={joinByLink} className="space-y-3 rounded-xl border border-slate-700 bg-slate-800 p-4">
          <h2 className="font-semibold">Join a session</h2>
          <input
            required
            placeholder="Paste the invite link from your mentor"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            className={inputClass}
          />
          <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 font-medium hover:bg-blue-500">
            Join
          </button>
        </form>
      )}

      <section className="space-y-3">
        <h2 className="font-semibold">Your sessions</h2>
        {loading && <p className="text-slate-400">Loading...</p>}
        {!loading && sessions.length === 0 && <p className="text-slate-400">No sessions yet.</p>}
        {sessions.map((s) => (
          <div key={s.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-700 bg-slate-800 p-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{s.title}</p>
              <p className="text-xs text-slate-400">
                {s.language} - {s.status} - {new Date(s.created_at).toLocaleString()}
              </p>
            </div>
            {isMentor && s.status !== "ended" && (
              <button onClick={() => copyInvite(s.id)} className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm hover:bg-slate-700">
                {copiedId === s.id ? "Copied!" : "Copy invite"}
              </button>
            )}
            {s.status !== "ended" ? (
              <Link href={`/session/${s.id}`} className="rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium hover:bg-blue-500">
                Open
              </Link>
            ) : (
              <span className="text-sm text-slate-500">Ended</span>
            )}
          </div>
        ))}
      </section>
    </main>
  );
}