"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Sparkles, Wand2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { CATEGORIES } from "@/lib/constants";
import { COIMBATORE_LOCALITIES } from "@/lib/coimbatore";
import type { MaterialCondition } from "@/lib/pricing";
import PriceHint from "@/components/PriceHint";
import VoiceInputButton from "@/components/VoiceInputButton";

const SAMPLE_PROMPTS = [
  "200 sq.ft unused vitrified floor tiles in RS Puram",
  "450 broken red bricks rubble in Peelamedu fair condition",
  "180 kg 12mm TMT steel rods in Singanallur good condition",
];

export default function AddMaterial() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [authState, setAuthState] = useState<"checking" | "signed_in" | "guest">(() =>
    isSupabaseConfigured() ? "checking" : "guest"
  );

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    createClient()
      .auth.getUser()
      .then(({ data }) => setAuthState(data.user ? "signed_in" : "guest"))
      .catch(() => setAuthState("guest"));
  }, []);

  const [aiNote, setAiNote] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiBadge, setAiBadge] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState("100");
  const [unit, setUnit] = useState("pieces");
  const [condition, setCondition] = useState<MaterialCondition>("new");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("Peelamedu");

  async function runAutofill(overrideText?: string) {
    const text = (overrideText ?? aiNote).trim();
    if (text.length < 4) {
      setError("Enter a short 1-line note before running Smart Autofill.");
      return;
    }
    setAiBusy(true);
    setError("");
    setAiBadge(null);

    try {
      const res = await fetch("/api/ai/parse-listing", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not parse note.");
        return;
      }

      setTitle(data.title);
      setCategory(data.category);
      setQuantity(String(data.quantity));
      setUnit(data.unit);
      setCondition(data.condition);
      setLocation(data.location);
      setDescription(data.description);
      setPrice(String(data.pricing.suggestedUnitPrice));
      setAiBadge(
        data.source === "gemini"
          ? "Autofilled via Gemini Flash + Smart Pricing"
          : "Autofilled via Instant Smart Parser"
      );
    } catch {
      setError("Could not reach Smart Autofill service.");
    } finally {
      setAiBusy(false);
    }
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const file = f.get("image") as File;
    if (file.size > 5 * 1024 * 1024) return setError("Image must be under 5 MB");
    setBusy(true);
    setError("");

    if (!isSupabaseConfigured()) {
      setError("Connect Supabase (.env.local) and sign in as a seller to publish listings.");
      return;
    }
    if (authState !== "signed_in") {
      router.push("/login?next=/materials/new");
      return;
    }

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return router.push("/login?next=/materials/new");

    const ext = file.name.split(".").pop() || "jpg";
    const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
    const bucket = supabase.storage.from("material-images");
    const upload = await bucket.upload(path, file);
    if (upload.error) {
      setError(upload.error.message);
      return setBusy(false);
    }

    const { error: insertErr } = await supabase.from("materials").insert({
      title: title.trim(),
      category,
      description: description.trim(),
      quantity: Number(quantity),
      unit,
      condition,
      price: Number(price),
      location: location.trim(),
      image_url: bucket.getPublicUrl(path).data.publicUrl,
    });
    if (insertErr) {
      setError(insertErr.message);
      return setBusy(false);
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-2xl space-y-6 px-6 py-10">
      <div>
        <h1 className="text-3xl font-extrabold">Add material</h1>
        <p className="mt-1 text-sm text-ink/65">
          Type a quick 1-line note to autofill Coimbatore locality, grade, weight, and smart pricing.
        </p>
      </div>

      {authState === "guest" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-forest/15 bg-white px-4 py-3 text-sm">
          <p className="flex items-center gap-2 text-ink/75">
            <Lock size={15} className="shrink-0 text-forest" />
            Try the 1-line AI autofill &amp; pricing preview below. Sign in to publish a live
            listing.
          </p>
          <Link
            href="/login?next=/materials/new"
            className="rounded-full bg-forest px-4 py-1.5 text-xs font-bold text-cream"
          >
            Sign in to publish →
          </Link>
        </div>
      )}

      {/* 1-Line AI Autofill Card */}
      <section className="space-y-3 rounded-3xl bg-forest p-5 text-cream shadow-lg">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-sage">
          <Sparkles size={15} />
          1-Line Smart Listing Autofill
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={aiNote}
            onChange={(e) => setAiNote(e.target.value)}
            placeholder="Speak or type: e.g. 200 sq.ft unused vitrified floor tiles in RS Puram"
            className="w-full rounded-xl border border-cream/20 bg-cream/10 px-4 py-2.5 text-sm text-cream placeholder:text-cream/55 outline-none focus:border-sage"
          />
          <div className="flex shrink-0 items-start gap-2">
            <VoiceInputButton
              disabled={aiBusy}
              onTranscript={(spoken) => {
                setAiNote(spoken);
                runAutofill(spoken);
              }}
            />
            <button
              type="button"
              disabled={aiBusy}
              onClick={() => runAutofill()}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-sage px-4 py-2.5 text-sm font-extrabold text-forest disabled:opacity-50"
            >
              <Wand2 size={15} />
              {aiBusy ? "Parsing..." : "Autofill"}
            </button>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => {
                setAiNote(sample);
                runAutofill(sample);
              }}
              className="rounded-full bg-cream/10 px-3 py-1 text-[11px] text-cream/85 hover:bg-cream/20"
            >
              “{sample}”
            </button>
          ))}
        </div>
        {aiBadge && <p className="text-xs font-semibold text-sage">✓ {aiBadge}</p>}
      </section>

      <form onSubmit={submit} className="space-y-4 rounded-3xl border border-ink/10 bg-white p-6 shadow-sm">
        <div className="space-y-1">
          <label className="text-xs font-bold uppercase text-ink/60">Site photo (max 5 MB)</label>
          <input
            name="image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            className="field"
          />
        </div>

        <input
          name="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (e.g. Vitrified floor tiles)"
          required
          className="field"
        />

        <select
          name="category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="field"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <textarea
          name="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description (dimensions, pickup access, clearance terms)"
          rows={3}
          className="field"
        />

        <div className="grid grid-cols-2 gap-4">
          <input
            name="quantity"
            type="number"
            min="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            placeholder="Quantity"
            required
            className="field"
          />
          <select
            name="unit"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            className="field"
          >
            {["pieces", "kg", "bags", "sq.ft"].map((u) => (
              <option key={u} value={u}>
                {u}
              </option>
            ))}
          </select>

          <PriceHint
            category={category}
            quantity={Number(quantity) || 1}
            unit={unit}
            title={title}
            condition={condition}
            onConditionChange={setCondition}
            onApplySuggestedPrice={(suggested) => setPrice(String(suggested))}
          />

          <input
            name="price"
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="Price per unit (₹ — use 0 for free clearance)"
            required
            className="field col-span-2"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-bold uppercase text-ink/60">Coimbatore locality</label>
          <input
            name="location"
            list="coimbatore-localities"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Area (e.g. Peelamedu, RS Puram)"
            required
            className="field"
          />
          <datalist id="coimbatore-localities">
            {COIMBATORE_LOCALITIES.map((loc) => (
              <option key={loc.name} value={loc.name} />
            ))}
          </datalist>
        </div>

        {error && <p className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-700">{error}</p>}

        {authState === "guest" ? (
          <Link
            href="/login?next=/materials/new"
            className="btn block w-full text-center"
          >
            Sign in to publish listing →
          </Link>
        ) : (
          <button disabled={busy} className="btn w-full">
            {busy ? "Publishing..." : "Publish listing"}
          </button>
        )}
      </form>
    </main>
  );
}
