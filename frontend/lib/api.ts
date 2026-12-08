import { BACKEND_URL } from "@/lib/config";
import { supabase } from "@/lib/supabase";

// Calls our Express backend and automatically sends the Supabase JWT.
export async function api<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BACKEND_URL}${path}`, { ...options, headers });
  const body = (await res.json().catch(() => ({}))) as { error?: string };

  if (!res.ok) {
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return body as T;
}