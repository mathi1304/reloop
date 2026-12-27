"use client";

import { useState } from "react";
import { Check, MessageSquareShare } from "lucide-react";

const PINGS = [
  "On my way — reaching pickup site in ~15 mins",
  "At site gate — ready for loading",
  "Need loading help at site entrance",
  "Loaded & departing for delivery",
];

interface Props {
  title: string;
  location: string;
  reference?: string;
}

export default function QuickPings({ title, location, reference }: Props) {
  const [lastPing, setLastPing] = useState<string | null>(null);

  function sendPing(text: string) {
    const refTag = reference ? ` [${reference}]` : "";
    const fullMessage = `ReLoop Pickup Update${refTag} — ${title} (${location}): ${text}`;
    setLastPing(text);
    try {
      navigator.clipboard?.writeText(fullMessage).catch(() => {});
    } catch {
      // ignore clipboard errors
    }
    window.open(
      `https://wa.me/?text=${encodeURIComponent(fullMessage)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  return (
    <div className="space-y-2 rounded-2xl border border-forest/10 bg-white p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-forest">
          <MessageSquareShare size={13} /> Post-Lock Logistics Quick-Pings
        </p>
        <span className="text-[10px] font-semibold text-ink/50">
          Zero pre-lock haggling · 1-tap dispatch
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {PINGS.map((ping) => {
          const active = lastPing === ping;
          return (
            <button
              key={ping}
              type="button"
              onClick={() => sendPing(ping)}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                active
                  ? "border-forest bg-forest text-cream"
                  : "border-ink/15 bg-cream/60 text-forest hover:border-forest"
              }`}
            >
              {active && <Check size={11} />}
              {ping}
            </button>
          );
        })}
      </div>
    </div>
  );
}
