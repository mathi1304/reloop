"use client";
import { useState } from "react";

export default function ShareButtons() {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function whatsapp() {
    const text = `Check this material on ReLoop: ${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  }

  return (
    <div className="mx-auto flex max-w-5xl gap-3 px-6 pb-10">
      <button onClick={whatsapp} className="btn text-sm">Share on WhatsApp</button>
      <button onClick={copy} className="rounded-full border border-forest px-5 py-2 text-sm font-bold">
        {copied ? "Link copied ✓" : "Copy link"}
      </button>
    </div>
  );
}