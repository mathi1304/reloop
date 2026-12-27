import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { CheckCircle2, Clock, FileCheck2, QrCode, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import QuickPings from "@/components/QuickPings";

type Tx = {
  id: string;
  seller_id: string;
  amount: number;
  status: string;
  created_at: string;
  materials: { title: string; quantity: number; unit: string; location: string } | null;
  handovers: { reference: string; code: string; verified_at: string | null } | null;
};

const STEPS = ["Listed", "Reserved", "Accepted", "QR Pickup", "Verified"];

export default async function Handover() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/handover");

  const { data } = await supabase
    .from("transactions")
    .select(
      "id, seller_id, amount, status, created_at, materials(title, quantity, unit, location), handovers(reference, code, verified_at)"
    )
    .order("created_at", { ascending: false });

  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;

  const list = await Promise.all(
    ((data ?? []) as unknown as Tx[]).map(async (t) => ({
      ...t,
      isSeller: t.seller_id === user.id,
      qr:
        t.seller_id === user.id && t.handovers && t.status !== "completed"
          ? await QRCode.toDataURL(
              `${origin}/handover/verify?ref=${t.handovers.reference}&code=${t.handovers.code}`,
              { margin: 1, width: 220 }
            )
          : null,
    }))
  );

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">QR Handovers &amp; Verification</h1>
          <p className="mt-1 text-sm text-ink/65">
            Track every accepted material transfer from pickup to verified waste diversion
            certificate.
          </p>
        </div>
        <Link href="/handover/verify" className="btn inline-flex items-center gap-2 text-sm">
          <QrCode size={16} /> Scan / Enter Code
        </Link>
      </div>

      {!list.length && (
        <div className="rounded-3xl border border-ink/10 bg-white p-8 text-center">
          <p className="font-bold text-ink">No active handovers yet.</p>
          <p className="mt-1 text-sm text-ink/60">
            Reserve a material in the marketplace or accept a buyer request on your dashboard to
            generate a handover QR passport.
          </p>
          <Link href="/marketplace" className="btn mt-4 text-sm">
            Explore Marketplace →
          </Link>
        </div>
      )}

      {list.map((t) => {
        const completed = t.status === "completed";
        const activeStepIdx = completed ? 4 : 3;

        return (
          <article
            key={t.id}
            className="space-y-4 rounded-3xl border border-ink/10 bg-white p-6 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-bold uppercase text-forest">
                    {t.isSeller ? "Seller Pass" : "Buyer Pickup"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      completed
                        ? "bg-green-100 text-green-900"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {completed ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                    {completed ? "VERIFIED" : "AWAITING HANDOVER"}
                  </span>
                </div>
                <h2 className="mt-2 text-xl font-extrabold capitalize">
                  {t.materials?.title ?? "Material Lot"}
                </h2>
                <p className="text-sm text-ink/65">
                  ₹{Number(t.amount).toLocaleString("en-IN")}
                  {t.materials && (
                    <>
                      {" "}
                      · {t.materials.quantity} {t.materials.unit} · {t.materials.location}
                    </>
                  )}
                </p>
              </div>

              {completed && (
                <Link
                  href={`/certificate/${t.id}`}
                  className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs font-bold text-cream hover:opacity-90"
                >
                  <FileCheck2 size={15} />
                  View Certificate →
                </Link>
              )}
            </div>

            {/* 5-Step Lifecycle Stepper */}
            <div className="grid grid-cols-5 gap-1.5 pt-1">
              {STEPS.map((label, idx) => {
                const done = idx <= activeStepIdx;
                return (
                  <div key={label} className="space-y-1">
                    <div
                      className={`h-1.5 rounded-full ${
                        done ? (completed ? "bg-green-700" : "bg-forest") : "bg-ink/10"
                      }`}
                    />
                    <p
                      className={`text-[10px] font-bold ${
                        done ? "text-forest" : "text-ink/40"
                      }`}
                    >
                      {label}
                    </p>
                  </div>
                );
              })}
            </div>

            {completed ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-green-50 px-4 py-3 text-sm font-semibold text-green-900">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck size={18} />
                  Handover verified &amp; waste diversion logged.
                </span>
                <div className="flex flex-wrap gap-3">
                  <Link href={`/track/${t.id}`} className="underline">
                    Public Audit Trail
                  </Link>
                  <Link href={`/certificate/${t.id}`} className="underline">
                    Download / Print PDF →
                  </Link>
                </div>
              </div>
            ) : t.qr && t.handovers ? (
              <div className="space-y-3">
                <div className="flex flex-col items-center gap-5 rounded-2xl bg-cream/65 p-5 sm:flex-row">
                  <img
                    src={t.qr}
                    alt="Handover QR code"
                    className="h-44 w-44 rounded-2xl border border-ink/10 bg-white p-2 shadow-sm"
                  />
                  <div className="space-y-2 text-center sm:text-left">
                    <p className="text-xs font-bold uppercase tracking-wide text-forest">
                      Show QR to Buyer at Pickup
                    </p>
                    <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                      <span className="rounded-xl bg-white px-3 py-1.5 font-mono text-sm font-extrabold text-forest shadow-xs">
                        Ref: {t.handovers.reference}
                      </span>
                      <span className="rounded-xl bg-forest px-3 py-1.5 font-mono text-sm font-extrabold tracking-widest text-sage">
                        OTP: {t.handovers.code}
                      </span>
                    </div>
                    <p className="text-xs text-ink/65">
                      Buyer scans this QR (or enters the 6-digit OTP) to confirm physical receipt
                      and unlock the Waste Diversion Certificate.
                    </p>
                  </div>
                </div>
                <QuickPings
                  title={t.materials?.title ?? "Material Lot"}
                  location={t.materials?.location ?? "Coimbatore"}
                  reference={t.handovers.reference}
                />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream/65 p-4">
                  <p className="text-sm text-ink/75">
                    Meet the seller at <b>{t.materials?.location}</b> and scan their QR pass to
                    confirm receipt.
                  </p>
                  <Link href="/handover/verify" className="btn text-sm">
                    Verify receipt →
                  </Link>
                </div>
                <QuickPings
                  title={t.materials?.title ?? "Material Lot"}
                  location={t.materials?.location ?? "Coimbatore"}
                />
              </div>
            )}
          </article>
        );
      })}
    </main>
  );
}
