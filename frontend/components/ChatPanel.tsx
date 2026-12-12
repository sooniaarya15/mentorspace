"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Socket } from "socket.io-client";
import type { ChatMessage, Profile } from "@/lib/types";

type Props = {
  socket: Socket | null;
  sessionId: string;
  me: Profile;
  messages: ChatMessage[];
  disabled: boolean;
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function ChatPanel({ socket, sessionId, me, messages, disabled }: Props) {
  const [text, setText] = useState("");
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const content = text.trim();
    if (!content || !socket || disabled) return;
    socket.emit("chat-message", { sessionId, content });
    setText("");
  }

  return (
    <div className="flex min-h-[260px] flex-1 flex-col overflow-hidden rounded-lg border border-slate-700 bg-slate-800">
      <div className="border-b border-slate-700 px-3 py-2 text-sm font-semibold">Chat</div>

      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {messages.length === 0 && <p className="text-sm text-slate-500">No messages yet. Say hello!</p>}
        {messages.map((m) => {
          if (m.is_system) {
            return (
              <p key={m.id} className="text-center text-xs italic text-slate-500">
                {m.content}
              </p>
            );
          }
          const mine = m.sender_id === me.id;
          return (
            <div key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              <div
                className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                  mine ? "bg-blue-600" : "bg-slate-700"
                }`}
              >
                {!mine && <p className="mb-0.5 text-xs font-semibold text-slate-300">{m.sender_name}</p>}
                <p className="whitespace-pre-wrap break-words">{m.content}</p>
              </div>
              <span className="mt-0.5 text-[10px] text-slate-500">{formatTime(m.created_at)}</span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="flex gap-2 border-t border-slate-700 p-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={2000}
          disabled={disabled}
          placeholder={disabled ? "Reconnecting..." : "Type a message"}
          className="min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm outline-none focus:border-blue-500 disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={disabled || !text.trim()}
          className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium hover:bg-blue-500 disabled:opacity-50"
        >
          Send
        </button>
      </form>
    </div>
  );
}