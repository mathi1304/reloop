import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function verify(form: FormData) {
  "use server";
  const supabase = await createClient();
  const { error } = await supabase.rpc("verify_handover", {
    p_reference: String(form.get("ref")).trim().toUpperCase(),
    p_code: String(form.get("code")).trim(),
  });
  redirect(error ? `/handover/verify?error=${encodeURIComponent(error.message)}` : "/handover");
}

type Props = { searchParams: Promise<{ ref?: string; code?: string; error?: string }> };

export default async function Verify({ searchParams }: Props) {
  const { ref, code, error } = await searchParams;
  return (
    <form action={verify} className="mx-auto mt-16 max-w-sm space-y-4 px-6">
      <h1 className="text-3xl font-extrabold">Confirm receipt</h1>
      <input name="ref" defaultValue={ref} placeholder="Reference (RL-...)" required className="field" />
      <input name="code" defaultValue={code} placeholder="6-digit code" required className="field" />
      {error && <p className="text-sm text-red-700">{error}</p>}
      <button className="btn w-full">Confirm handover</button>
    </form>
  );
}