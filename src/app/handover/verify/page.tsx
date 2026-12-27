import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import QrScanner from "@/components/QrScanner";

async function verify(form: FormData) {
  "use server";
  const ref = String(form.get("ref") ?? "").trim().toUpperCase();
  const code = String(form.get("code") ?? "").trim();

  if (!isSupabaseConfigured()) {
    redirect(
      `/handover/verify?ref=${encodeURIComponent(ref)}&code=${encodeURIComponent(code)}&error=${encodeURIComponent("Add .env.local Supabase keys to submit live handover verification.")}`
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    const next = `/handover/verify?ref=${encodeURIComponent(ref)}&code=${encodeURIComponent(code)}`;
    redirect(`/login?next=${encodeURIComponent(next)}`);
  }

  const { data: txId, error } = await supabase.rpc("verify_handover", {
    p_reference: ref,
    p_code: code,
  });

  if (error) {
    redirect(
      `/handover/verify?ref=${encodeURIComponent(ref)}&code=${encodeURIComponent(code)}&error=${encodeURIComponent(error.message)}`
    );
  }

  redirect(txId ? `/certificate/${txId}` : "/handover");
}

type Props = { searchParams: Promise<{ ref?: string; code?: string; error?: string }> };

export default async function Verify({ searchParams }: Props) {
  const { ref, code, error } = await searchParams;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      const qs = new URLSearchParams();
      if (ref) qs.set("ref", ref);
      if (code) qs.set("code", code);
      const nextUrl = qs.toString() ? `/handover/verify?${qs.toString()}` : "/handover/verify";
      redirect(`/login?next=${encodeURIComponent(nextUrl)}`);
    }
  }

  return (
    <main className="mx-auto max-w-md space-y-5 px-6 py-10">
      <div>
        <Link href="/handover" className="text-xs font-bold text-forest hover:underline">
          ← Back to Handovers
        </Link>
        <h1 className="mt-2 text-3xl font-extrabold">Confirm receipt</h1>
        <p className="mt-1 text-sm text-ink/65">
          Scan the seller&apos;s QR code or enter the reference and 6-digit OTP to complete
          handover and issue the Waste Diversion Certificate.
        </p>
      </div>

      <QrScanner />

      <form
        action={verify}
        className="space-y-4 rounded-3xl border border-ink/10 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-forest">
          <ShieldCheck size={16} />
          Verified Handover Code
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-ink/65">Batch Reference</label>
          <input
            key={ref ?? "ref-empty"}
            name="ref"
            defaultValue={ref}
            placeholder="RL-XXXXXXXX"
            required
            className="field font-mono uppercase"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-ink/65">6-Digit Handover OTP</label>
          <input
            key={code ?? "code-empty"}
            name="code"
            defaultValue={code}
            placeholder="6-digit code"
            inputMode="numeric"
            maxLength={6}
            required
            className="field font-mono tracking-widest"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-700">
            {error}
          </p>
        )}

        <button className="btn w-full">Confirm handover &amp; generate certificate</button>
      </form>
    </main>
  );
}
