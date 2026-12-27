import Link from "next/link";

export default function AuthShell({ tab, children }: { tab: "login" | "signup"; children: React.ReactNode }) {
  const tabClass = (on: boolean) => `border-b-2 pb-3 text-center font-bold ${on ? "border-forest" : "border-ink/10 text-ink/40"}`;
  return (
    <main
      className="fixed inset-0 z-50 overflow-auto bg-forest"
      style={{
        backgroundImage:
          "radial-gradient(circle at 20% 20%, rgba(155, 196, 128, 0.22), transparent 45%), linear-gradient(135deg, #14241b 0%, #0b1610 100%)",
      }}
    >
      <div className="mx-auto grid min-h-full max-w-6xl items-center gap-10 p-6 lg:grid-cols-2">
        <div className="hidden text-cream lg:block">
          <Link href="/" className="text-4xl font-extrabold">reloop<span className="text-sage">.</span></Link>
          <h1 className="mt-10 text-6xl font-extrabold leading-tight">Build a<br /><span className="text-sage">Greener</span> Tomorrow</h1>
          <p className="mt-4 max-w-sm text-lg text-cream/80">Be part of smarter construction material reuse.</p>
          <div className="mt-10 flex gap-8 text-sm font-semibold">
            <p>❧<br />Give materials<br />a second life</p>
            <p>⌖<br />Find materials<br />nearby</p>
            <p>♻<br />Track every<br />handover</p>
          </div>
        </div>
        <div className="mx-auto w-full max-w-md rounded-3xl bg-cream p-8 shadow-2xl">
          <Link href="/" className="block text-center text-3xl font-extrabold">reloop<span className="text-green-700">.</span></Link>
          <div className="my-6 grid grid-cols-2">
            <Link href="/login" className={tabClass(tab === "login")}>Login</Link>
            <Link href="/signup" className={tabClass(tab === "signup")}>Sign Up</Link>
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}