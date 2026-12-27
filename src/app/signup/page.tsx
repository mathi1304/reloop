"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import AuthShell from "@/components/AuthShell";

function sanitizeNextPath(raw: string | null): string {
  if (!raw) return "/choose";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/choose";
}

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get("next"));

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!isSupabaseConfigured()) {
      setError("Connect Supabase (.env.local) to create an account.");
      return;
    }
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const { data, error: authErr } = await createClient().auth.signUp({
      email: String(f.get("email")),
      password: String(f.get("password")),
      options: { data: { full_name: f.get("name") } },
    });
    if (authErr || !data.session) {
      setError(authErr?.message ?? "Turn off 'Confirm email' in Supabase.");
      return setBusy(false);
    }
    router.push(nextPath);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <input name="name" placeholder="👤  Full name" required className="field" />
      <input name="email" type="email" placeholder="✉  Email address" required className="field" />
      <input
        name="password"
        type="password"
        placeholder="🔒  Password (min 6)"
        minLength={6}
        required
        className="field"
      />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="btn w-full">
        {busy ? "Creating..." : "Sign up →"}
      </button>
    </form>
  );
}

export default function Signup() {
  return (
    <AuthShell tab="signup">
      <Suspense fallback={<p className="text-sm text-ink/60">Loading sign-up...</p>}>
        <SignupForm />
      </Suspense>
    </AuthShell>
  );
}
