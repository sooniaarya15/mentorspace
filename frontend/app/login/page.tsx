"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PasswordInput from "@/components/PasswordInput";
import { supabase } from "@/lib/supabase";
import { validateEmail } from "@/lib/validation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    // Check the fields before calling Supabase
    const emailProblem = validateEmail(email);
    const passwordProblem = password ? null : "Password is required.";
    setEmailError(emailProblem);
    setPasswordError(passwordProblem);
    if (emailProblem || passwordProblem) return;

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }

    // Go back to the page the user wanted (for example an invite link), else the dashboard
    const next = new URLSearchParams(window.location.search).get("next");
    router.replace(next && next.startsWith("/") ? next : "/dashboard");
  }

  const inputClass = (hasError: boolean) =>
    `w-full rounded-lg border bg-slate-900 px-3 py-2 outline-none focus:border-blue-500 ${
      hasError ? "border-red-500" : "border-slate-600"
    }`;

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form
        onSubmit={onSubmit}
        noValidate
        className="w-full max-w-sm space-y-4 rounded-xl border border-slate-700 bg-slate-800 p-6"
      >
        <h1 className="text-2xl font-bold">Log in</h1>

        <div>
                    <PasswordInput
            placeholder="Password"
            value={password}
            onChange={setPassword}
            hasError={!!passwordError}
            autoComplete="current-password"
          />
          {emailError && <p className="mt-1 text-xs text-red-400">{emailError}</p>}
        </div>

        <div>
          <input
            type="password"
            placeholder="Password"
            value={password}
            maxLength={72}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass(!!passwordError)}
          />
          {passwordError && <p className="mt-1 text-xs text-red-400">{passwordError}</p>}
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 py-2 font-medium hover:bg-blue-500 disabled:opacity-50"
        >
          {loading ? "Logging in..." : "Log in"}
        </button>
        <p className="text-center text-sm text-slate-400">
          No account?{" "}
          <Link href="/signup" className="text-blue-400 hover:underline">
            Sign up
          </Link>
        </p>
      </form>
    </main>
  );
}