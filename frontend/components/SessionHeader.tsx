"use client";

import { useState } from "react";
import Link from "next/link";
import type { Peer, Profile, SessionInfo } from "@/lib/types";

type Props = {
  session: SessionInfo;
  me: Profile;
  status: string;
  connected: boolean;
  peer: Peer | null;
  busy: boolean;
  onStart: () => void;
  onEnd: () => void;
};

const badgeColors: Record<string, string> = {
  scheduled: "bg-slate-600 text-slate-100",
  active: "bg-green-600 text-white",
  ended: "bg-red-600 text-white",
};

export default function SessionHeader({
  session,
  me,
  status,
  connected,
  peer,
  busy,
  onStart,
  onEnd,
}: Props) {
  const [copied, setCopied] = useState(false);
  const isMentor = me.role === "mentor";
  const inviteLink = typeof window !== "undefined" ? `${window.location.origin}/session/${session.id}` : "";

  async function copyInvite() {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this invite link:", inviteLink);
    }
  }

  let presence = "Connecting...";
  if (connected) {
    presence = peer ? `${peer.name} (${peer.role}) is here` : "Waiting for the other person...";
  }

  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-slate-700 bg-slate-800 px-4 py-3">
      <Link href="/dashboard" className="text-sm text-slate-400 hover:text-white">
        Leave
      </Link>
      <h1 className="text-lg font-semibold">{session.title}</h1>
      <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${badgeColors[status] ?? badgeColors.scheduled}`}>
        {status}
      </span>
      <span className="text-sm text-slate-400">{presence}</span>

      <div className="ml-auto flex gap-2">
        {isMentor && (
          <button onClick={copyInvite} className="rounded-lg border border-slate-600 px-3 py-1.5 text-sm hover:bg-slate-700">
            {copied ? "Copied!" : "Copy invite link"}
          </button>
        )}
        {isMentor && status === "scheduled" && (
          <button
            onClick={onStart}
            disabled={busy}
            className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-medium hover:bg-green-500 disabled:opacity-50"
          >
            Start session
          </button>
        )}
        {isMentor && status !== "ended" && (
          <button
            onClick={onEnd}
            disabled={busy}
            className="rounded-lg bg-red-600 px-3 py-1.5 text-sm font-medium hover:bg-red-500 disabled:opacity-50"
          >
            End session
          </button>
        )}
      </div>
    </header>
  );
}