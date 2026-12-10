"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Protected from "@/components/Protected";
import RoomNotice from "@/components/RoomNotice";
import SessionRoom from "@/components/SessionRoom";
import { useAuth } from "@/context/AuthProvider";
import { api } from "@/lib/api";
import type { SessionInfo } from "@/lib/types";

export default function SessionPage() {
  return (
    <Protected>
      <SessionLoader />
    </Protected>
  );
}

function SessionLoader() {
  const params = useParams<{ id: string }>();
  const id = params.id;
  const { profile } = useAuth();
  const role = profile?.role;
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!role) return;
    let cancelled = false;

    // A student opening the invite link joins the session (safe to call again).
    // A mentor just loads their own session.
    const request =
      role === "student"
        ? api<{ session: SessionInfo }>(`/api/sessions/${id}/join`, { method: "POST" })
        : api<{ session: SessionInfo }>(`/api/sessions/${id}`);

    request
      .then((data) => {
        if (!cancelled) setSession(data.session);
      })
      .catch((e: Error) => {
        if (!cancelled) setError(e.message);
      });

    return () => {
      cancelled = true;
    };
  }, [id, role]);

  if (error) return <RoomNotice title="Cannot open session" text={error} />;
  if (!session || !profile) {
    return <div className="flex min-h-screen items-center justify-center text-slate-400">Loading session...</div>;
  }
  if (session.status === "ended") {
    return <RoomNotice title="Session ended" text="This session has already ended." />;
  }
  return <SessionRoom session={session} me={profile} />;
}