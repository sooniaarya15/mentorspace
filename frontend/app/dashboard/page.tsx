"use client";

import { useState } from "react";
import Protected from "@/components/Protected";
import { useAuth } from "@/context/AuthProvider";
import { api } from "@/lib/api";

// Temporary dashboard for Day 2-3. It is replaced with the real one on Day 3-5.
export default function DashboardPage() {
  return (
    <Protected>
      <Dashboard />
    </Protected>
  );
}

function Dashboard() {
  const { profile, signOut } = useAuth();
  const [result, setResult] = useState("");

  async function checkBackend() {
    try {
      const data = await api<{ user: { name: string; role: string } }>("/api/me");
      setResult(`Backend says: ${data.user.name} (${data.user.role})`);
    } catch (e) {
      setResult(e instanceof Error ? e.message : "Request failed");
    }
  }

  return (
    <main className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p>
        Logged in as <b>{profile?.full_name}</b> ({profile?.role})
      </p>
      <div className="flex gap-3">
        <button onClick={checkBackend} className="rounded-lg bg-blue-600 px-4 py-2 hover:bg-blue-500">
          Check backend JWT
        </button>
        <button onClick={signOut} className="rounded-lg border border-slate-600 px-4 py-2 hover:bg-slate-800">
          Sign out
        </button>
      </div>
      {result && <p className="text-green-400">{result}</p>}
    </main>
  );
}