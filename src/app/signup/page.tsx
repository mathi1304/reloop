"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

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
      options: { data: { full_name: f.get("name"), role: f.get("role") } },
    });
    if (error || !data.session) {
      setError(error?.message ?? "Turn off 'Confirm email' in Supabase.");
      setBusy(false);
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-16 max-w-sm space-y-4 px-6">
      <h1 className="text-3xl font-extrabold">Create account</h1>
      <input name="name" placeholder="Full name" required className="field" />
      <input name="email" type="email" placeholder="Email" required className="field" />
      <input name="password" type="password" placeholder="Password (min 6)" minLength={6} required className="field" />
      <select name="role" className="field">
        <option value="buyer">I want to buy</option>
        <option value="seller">I want to sell</option>
      </select>
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button disabled={busy} className="btn w-full">{busy ? "Creating..." : "Sign up"}</button>
    </form>
  );
}