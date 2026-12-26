"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function Login() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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
      setBusy(false);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 max-w-sm space-y-4 px-6">
      <h1 className="text-3xl font-extrabold">Welcome back</h1>
      <input name="email" type="email" placeholder="Email" required className="field" />
      <input name="password" type="password" placeholder="Password" required className="field" />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="btn w-full">{busy ? "Signing in..." : "Log in"}</button>
    </form>
  );
}