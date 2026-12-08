"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthProvider";

export default function Home() {
  const { session, loading } = useAuth();

  return (
    <main className="mx-auto flex min-h-screen max-w-3xl flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="text-4xl font-bold">MentorSpace</h1>
      <p className="text-slate-400">
        One-on-one mentoring with a shared code editor, live video and chat.
      </p>
      {!loading && (
        <div className="flex gap-3">
          {session ? (
            <Link href="/dashboard" className="rounded-lg bg-blue-600 px-5 py-2 font-medium hover:bg-blue-500">
              Go to dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="rounded-lg bg-blue-600 px-5 py-2 font-medium hover:bg-blue-500">
                Log in
              </Link>
              <Link href="/signup" className="rounded-lg border border-slate-600 px-5 py-2 font-medium hover:bg-slate-800">
                Sign up
              </Link>
            </>
          )}
        </div>
      )}
    </main>
  );
}