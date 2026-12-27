"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AuthShell from "@/components/AuthShell";

function sanitizeNextPath(raw: string | null): string {
  if (!raw) return "/choose";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;
  return "/choose";
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = sanitizeNextPath(searchParams.get("next"));

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const { error: authErr } = await createClient().auth.signInWithPassword({
      email: String(f.get("email")),
      password: String(f.get("password")),
    });
    if (authErr) {
      setError(authErr.message);
      return setBusy(false);
    }
    router.push(nextPath);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      {nextPath.startsWith("/handover/verify") && (
        <p className="rounded-xl bg-sage/25 px-3.5 py-2.5 text-xs font-semibold text-forest">
          Sign in with your buyer account to finish verifying your QR handover.
        </p>
      )}
      <input name="email" type="email" placeholder="✉  Email address" required className="field" />
      <input
        name="password"
        type={show ? "text" : "password"}
        placeholder="🔒  Password"
        required
        className="field"
      />
      <label className="flex gap-2 text-sm">
        <input type="checkbox" onChange={(e) => setShow(e.target.checked)} />
        Show password
      </label>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="btn w-full">
        {busy ? "Signing in..." : "Login →"}
      </button>
    </form>
  );
}

export default function Login() {
  return (
    <AuthShell tab="login">
      <Suspense fallback={<p className="text-sm text-ink/60">Loading sign-in...</p>}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
