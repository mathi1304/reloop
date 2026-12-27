"use client";

import { useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";

export default function ShareButtons() {
  const [status, setStatus] = useState<"idle" | "copied" | "fallback">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setStatus("copied");
      setTimeout(() => setStatus("idle"), 2000);
    } catch {
      setStatus("fallback");
      setTimeout(() => setStatus("idle"), 3000);
    }
  }

  function whatsapp() {
    const text = `Check out this reusable construction material lot on ReLoop Coimbatore: ${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-6 pb-10">
      <button
        type="button"
        onClick={whatsapp}
        className="btn inline-flex items-center gap-2 text-sm"
      >
        <Share2 size={15} /> Share on WhatsApp
      </button>
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-2 rounded-full border border-forest/25 bg-white px-5 py-2.5 text-sm font-bold text-forest transition hover:border-forest"
      >
        {status === "copied" ? (
          <>
            <Check size={15} className="text-green-700" /> Link copied
          </>
        ) : (
          <>
            <Copy size={15} /> Copy listing link
          </>
        )}
      </button>
      {status === "fallback" && (
        <span className="text-xs font-medium text-ink/60">
          Copy the URL directly from your browser address bar.
        </span>
      )}
    </div>
  );
}
