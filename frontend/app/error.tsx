"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-bold">Something went wrong</h1>
      <p className="max-w-md text-slate-400">An unexpected error happened. Please try again.</p>
      <button onClick={reset} className="rounded-lg bg-blue-600 px-5 py-2 font-medium hover:bg-blue-500">
        Try again
      </button>
    </main>
  );
}