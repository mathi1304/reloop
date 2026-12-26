"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AuthShell from "@/components/AuthShell";

export default function Signup() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const { data, error } = await createClient().auth.signUp({
      email: String(f.get("email")),
      password: String(f.get("password")),
      options: { data: { full_name: f.get("name") } },
    });
    if (error || !data.session) {
      setError(error?.message ?? "Turn off 'Confirm email' in Supabase.");
      return setBusy(false);
    }
    router.push("/choose");
    router.refresh();
  }

  return (
    <AuthShell tab="signup">
      <form onSubmit={submit} className="space-y-4">
        <input name="name" placeholder="👤  Full name" required className="field" />
        <input name="email" type="email" placeholder="✉  Email address" required className="field" />
        <input name="password" type="password" placeholder="🔒  Password (min 6)" minLength={6} required className="field" />
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="btn w-full">{busy ? "Creating..." : "Sign up →"}</button>
      </form>
    </AuthShell>
  );
}