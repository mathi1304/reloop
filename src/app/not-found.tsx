import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto my-20 max-w-lg rounded-3xl border border-ink/10 bg-white p-8 text-center shadow-lg">
      <p className="text-xs font-extrabold uppercase tracking-widest text-green-800">404</p>
      <h1 className="mt-2 text-3xl font-extrabold text-forest">Page not found</h1>
      <p className="mt-2 text-sm text-ink/65">
        That material lot, certificate, or route may have been completed or moved.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/marketplace" className="btn text-sm">
          Browse Marketplace →
        </Link>
        <Link
          href="/"
          className="rounded-full border border-forest/20 px-5 py-3 text-sm font-bold text-forest"
        >
          Home
        </Link>
      </div>
    </main>
  );
}
