"use client";

import Link from "next/link";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto my-20 max-w-lg rounded-3xl border border-ink/10 bg-white p-8 text-center shadow-lg">
      <p className="text-xs font-extrabold uppercase tracking-widest text-red-700">
        Something went wrong
      </p>
      <h1 className="mt-2 text-2xl font-extrabold text-forest">
        We hit an unexpected snag
      </h1>
      <p className="mt-2 text-sm text-ink/65">
        {error.message || "Please try again or head back to the ReLoop marketplace."}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn text-sm">
          Try again
        </button>
        <Link
          href="/"
          className="rounded-full border border-forest/20 px-5 py-3 text-sm font-bold text-forest"
        >
          Back home
        </Link>
      </div>
    </main>
  );
}
