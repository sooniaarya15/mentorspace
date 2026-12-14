"use client";

import { useState } from "react";
import ChatPanel from "@/components/ChatPanel";
import CodeEditor from "@/components/CodeEditor";
import RoomNotice from "@/components/RoomNotice";
import SessionHeader from "@/components/SessionHeader";
import VideoPanel from "@/components/VideoPanel";
import { useSessionSocket } from "@/hooks/useSessionSocket";
import { useWebRTC } from "@/hooks/useWebRTC";
import { api } from "@/lib/api";
import type { Profile, SessionInfo } from "@/lib/types";

// Final version: presence + shared code editor + chat + video call.
export default function SessionRoom({ session, me }: { session: SessionInfo; me: Profile }) {
  const { socket, connected, joined, peer, messages, status, ended, replaced, error } =
    useSessionSocket(session.id, session.status);
  const { localStream, remoteStream, connState, mediaError } = useWebRTC(socket, session.id);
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
        <div className="bg-amber-500 py-1 text-center text-sm text-black">
          Connection lost. Reconnecting...
        </div>
      )}
      {error && <div className="bg-red-600 py-1 text-center text-sm">{error}</div>}
      {actionError && <div className="bg-red-600 py-1 text-center text-sm">{actionError}</div>}

      <main className="grid min-h-0 flex-1 grid-cols-1 gap-3 overflow-y-auto p-3 lg:grid-cols-3">
        <section className="min-h-[360px] lg:col-span-2">
          {joined ? (
            <CodeEditor socket={socket} sessionId={session.id} initial={joined} />
          ) : (
            <div className="flex h-full items-center justify-center text-slate-400">Joining...</div>
          )}
        </section>
        <aside className="flex min-h-0 flex-col gap-3">
          <VideoPanel
            localStream={localStream}
            remoteStream={remoteStream}
            connState={connState}
            peerName={peer?.name}
            mediaError={mediaError}
          />
          <ChatPanel
            socket={socket}
            sessionId={session.id}
            me={me}
            messages={messages}
            disabled={!connected || !joined}
          />
        </aside>
      </main>
    </div>
  );
}