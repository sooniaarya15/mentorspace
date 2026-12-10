import Link from "next/link";

export default function RoomNotice({ title, text }: { title: string; text: string }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-3xl font-bold">{title}</h1>
      <p className="max-w-md text-slate-400">{text}</p>
      <Link href="/dashboard" className="rounded-lg bg-blue-600 px-5 py-2 font-medium hover:bg-blue-500">
        Back to dashboard
      </Link>
    </main>
  );
}