"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PasswordInput from "@/components/PasswordInput";
import { supabase } from "@/lib/supabase";
import type { Role } from "@/lib/types";
import { validateEmail, validateName, validatePassword } from "@/lib/validation";

type FieldErrors = { name?: string; email?: string; password?: string };

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("student");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    // Check every field before calling Supabase
    const errors: FieldErrors = {};
    const nameError = validateName(fullName);
    const emailError = validateEmail(email);
    const passwordError = validatePassword(password);
    if (nameError) errors.name = nameError;
    if (emailError) errors.email = emailError;
    if (passwordError) errors.password = passwordError;
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);

    // full_name and role are stored in user metadata; a database trigger copies them to "profiles"
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { full_name: fullName.trim().replace(/\s+/g, " "), role } },
    });
    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }
    if (data.session) {
      router.replace("/dashboard");
    } else {
      setMessage("Account created. Check your email to confirm it, then log in.");
    }
  }

  const inputClass = (hasError: boolean) =>
    `w-full rounded-lg border bg-slate-900 px-3 py-2 outline-none focus:border-blue-500 ${
      hasError ? "border-red-500" : "border-slate-600"
    }`;

  const roleButton = (value: Role, label: string) => (
    <button
      type="button"
      onClick={() => setRole(value)}
      className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium ${
        role === value
          ? "border-blue-500 bg-blue-600/20 text-blue-300"
          : "border-slate-600 text-slate-400 hover:bg-slate-700"
      }`}
    >
      {label}
    </button>
  );

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form
        onSubmit={onSubmit}
        noValidate
        className="w-full max-w-sm space-y-4 rounded-xl border border-slate-700 bg-slate-800 p-6"
      >
        <h1 className="text-2xl font-bold">Create account</h1>

        <div>
          <input
            placeholder="Full name (letters only)"
            value={fullName}
            maxLength={50}
            onChange={(e) => setFullName(e.target.value)}
            className={inputClass(!!fieldErrors.name)}
          />
          {fieldErrors.name && <p className="mt-1 text-xs text-red-400">{fieldErrors.name}</p>}
        </div>

        <div>
          <input
            type="email"
            placeholder="Email"
            value={email}
            maxLength={100}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass(!!fieldErrors.email)}
          />
          {fieldErrors.email && <p className="mt-1 text-xs text-red-400">{fieldErrors.email}</p>}
        </div>

        <div>
          <PasswordInput
            placeholder="Password (min 6 characters)"
            value={password}
            onChange={setPassword}
            hasError={!!fieldErrors.password}
            autoComplete="new-password"
          />
          {fieldErrors.password && <p className="mt-1 text-xs text-red-400">{fieldErrors.password}</p>}
        </div>

        <div>
          <p className="mb-2 text-sm text-slate-400">I am a...</p>
          <div className="flex gap-2">
            {roleButton("student", "Student")}
            {roleButton("mentor", "Mentor")}
          </div>
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}
        {message && <p className="text-sm text-green-400">{message}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-blue-600 py-2 font-medium hover:bg-blue-500 disabled:opacity-50"
        >
          {loading ? "Creating..." : "Sign up"}
        </button>
        <p className="text-center text-sm text-slate-400">
          Already have an account?{" "}
          <Link href="/login" className="text-blue-400 hover:underline">
            Log in
          </Link>
        </p>
      </form>
    </main>
  );
}