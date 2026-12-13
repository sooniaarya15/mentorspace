"use client";

import { useState } from "react";

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hasError?: boolean;
  autoComplete?: string;
};

// Password field with a Show / Hide button
export default function PasswordInput({
  value,
  onChange,
  placeholder = "Password",
  hasError = false,
  autoComplete = "current-password",
}: Props) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        type={visible ? "text" : "password"}
        placeholder={placeholder}
        value={value}
        maxLength={72}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-lg border bg-slate-900 py-2 pl-3 pr-16 outline-none focus:border-blue-500 ${
          hasError ? "border-red-500" : "border-slate-600"
        }`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 px-3 text-xs font-medium text-slate-400 hover:text-white"
      >
        {visible ? "Hide" : "Show"}
      </button>
    </div>
  );
}