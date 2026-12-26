"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AuthShell from "@/components/AuthShell";

export default function Login() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const f = new FormData(e.currentTarget);
    const { error } = await createClient().auth.signInWithPassword({
      email: String(f.get("email")),
      password: String(f.get("password")),
    });
    if (error) {
      setError(error.message);
      return setBusy(false);
    }
    router.push("/choose");
    router.refresh();
  }

  return (
    <AuthShell tab="login">
      <form onSubmit={submit} className="space-y-4">
        <input name="email" type="email" placeholder="✉  Email address" required className="field" />
        <input name="password" type={show ? "text" : "password"} placeholder="🔒  Password" required className="field" />
        <label className="flex gap-2 text-sm"><input type="checkbox" onChange={(e) => setShow(e.target.checked)} />Show password</label>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="btn w-full">{busy ? "Signing in..." : "Login →"}</button>
      </form>
    </AuthShell>
  );
}