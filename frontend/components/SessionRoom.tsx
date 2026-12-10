"use client";

import { useState } from "react";
import RoomNotice from "@/components/RoomNotice";
import SessionHeader from "@/components/SessionHeader";
import { useSessionSocket } from "@/hooks/useSessionSocket";
import { api } from "@/lib/api";
import type { Profile, SessionInfo } from "@/lib/types";

// Day 3-5 version: presence + start/end. The editor, chat and video are added on the next days.
export default function SessionRoom({ session, me }: { session: SessionInfo; me: Profile }) {
  const { connected, peer, status, ended, replaced, error } = useSessionSocket(
    session.id,
    session.status
  );
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function run(action: "start" | "end") {
    if (action === "end" && !window.confirm("End this session for everyone?")) return;
    setBusy(true);
    setActionError(null);
    try {
      await api(`/api/sessions/${session.id}/${action}`, { method: "POST" });
    } catch (e) {
      setActionError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  if (ended) return <RoomNotice title="Session ended" text={ended} />;
  if (replaced) {
    return (
      <RoomNotice
        title="Opened in another tab"
        text="This session was opened in another tab or window, so this one was closed."
      />
    );
  }

  return (
    <div className="flex h-screen flex-col">
      <SessionHeader
        session={session}
        me={me}
        status={status}
        connected={connected}
        peer={peer}
        busy={busy}
        onStart={() => run("start")}
        onEnd={() => run("end")}
      />
      {!connected && !error && (
        <div className="bg-amber-500 py-1 text-center text-sm text-black">Connecting...</div>
      )}
      {error && <div className="bg-red-600 py-1 text-center text-sm">{error}</div>}
      {actionError && <div className="bg-red-600 py-1 text-center text-sm">{actionError}</div>}

      <main className="flex flex-1 items-center justify-center p-6 text-center text-slate-400">
        Session room is working. The code editor, chat and video are added on the next days.
      </main>
    </div>
  );
}