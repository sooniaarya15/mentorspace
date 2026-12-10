"use client";

import { useEffect, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { BACKEND_URL } from "@/lib/config";
import { supabase } from "@/lib/supabase";
import type { ChatMessage, Peer, SessionState } from "@/lib/types";

type JoinAck = {
  error?: string;
  state?: SessionState;
  peer?: Peer | null;
  messages?: ChatMessage[];
};

function mergeMessages(a: ChatMessage[], b: ChatMessage[]) {
  const map = new Map<string, ChatMessage>();
  [...a, ...b].forEach((m) => map.set(m.id, m));
  return Array.from(map.values()).sort(
    (x, y) => Date.parse(x.created_at) - Date.parse(y.created_at)
  );
}

// One socket connection per session page.
// It joins the room, keeps presence + chat messages, and re-joins automatically after a reconnect.
export function useSessionSocket(sessionId: string, initialStatus: string) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [joined, setJoined] = useState<SessionState | null>(null);
  const [peer, setPeer] = useState<Peer | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState(initialStatus);
  const [ended, setEnded] = useState<string | null>(null);
  const [replaced, setReplaced] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const s = io(BACKEND_URL, {
      transports: ["websocket", "polling"],
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      // Function form: always sends a fresh token, also after a reconnect
      auth: (cb) => {
        supabase.auth.getSession().then(({ data }) => cb({ token: data.session?.access_token }));
      },
    });

    const join = () => {
      s.emit("join-session", { sessionId }, (res: JoinAck) => {
        if (res.error) {
          setError(res.error);
          return;
        }
        setError(null);
        if (res.state) {
          setJoined(res.state);
          setStatus(res.state.status);
        }
        setPeer(res.peer ?? null);
        setMessages((prev) => mergeMessages(prev, res.messages ?? []));
      });
    };

    s.on("connect", () => {
      setConnected(true);
      join(); // runs on first connect AND after every automatic reconnect
    });
    s.on("disconnect", () => setConnected(false));
    s.on("connect_error", (err) => {
      setError(
        err.message === "Unauthorized"
          ? "Your login expired. Please log in again."
          : "Cannot reach the server. Retrying..."
      );
    });
    s.on("peer-joined", (p: Peer) => setPeer(p));
    s.on("peer-left", () => setPeer(null));
    s.on("chat-message", (m: ChatMessage) => setMessages((prev) => mergeMessages(prev, [m])));
    s.on("session-status", (d: { status: string }) => setStatus(d.status));
    s.on("session-ended", (d: { reason?: string }) => {
      setEnded(d.reason || "The session has ended.");
      s.disconnect();
    });
    s.on("replaced", () => setReplaced(true));

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSocket(s);

    return () => {
      s.removeAllListeners();
      s.disconnect();
    };
  }, [sessionId]);

  return { socket, connected, joined, peer, messages, status, ended, replaced, error };
}