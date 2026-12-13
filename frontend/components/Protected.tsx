"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthProvider";
import type { Role } from "@/lib/types";

function FullScreenMessage({ text }: { text: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center text-slate-400">{text}</div>
  );
}

// Route protection: wrap any page with <Protected> (optionally with a required role)
export default function Protected({
  children,
  role,
}: {
  children: React.ReactNode;
  role?: Role;
}) {
  const { session, profile, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !session) {
      // window.location is read only in the browser, so Next.js does not block the page render
      router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
    }
  }, [loading, session, router]);

  if (loading || !session) return <FullScreenMessage text="Loading..." />;
  if (!profile) {
    return <FullScreenMessage text="Profile not found. Sign out and sign up again." />;
  }
  if (role && profile.role !== role) {
    return <FullScreenMessage text={`This page is only for ${role}s.`} />;
  }
  return <>{children}</>;
}