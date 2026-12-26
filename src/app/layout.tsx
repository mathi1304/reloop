import type { Metadata } from "next";
import { Manrope } from "next/font/google";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import "./globals.css";

const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" });

export const metadata: Metadata = {
  title: "ReLoop",
  description: "List it. Match it. Prove it.",
};

async function signOut() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <html lang="en" className={manrope.variable}>
      <body className="font-sans antialiased">
        <header className="flex items-center justify-between bg-forest px-6 py-4 text-cream md:px-16">
          <Link href="/" className="text-2xl font-extrabold">reloop<span className="text-sage">.</span></Link>
          <nav className="flex items-center gap-4 text-sm font-semibold">
            <Link href="/marketplace">Marketplace</Link>
            {user ? (
              <>
                <Link href="/dashboard">Dashboard</Link>
                <Link href="/transport">Transport</Link>
<Link href="/handover">Handover</Link>
                <form action={signOut}>
                  <button className="rounded-full bg-cream px-4 py-2 text-forest">Log out</button>
                </form>
              </>
            ) : (
              <>
                <Link href="/login">Login</Link>
                <Link href="/signup" className="rounded-full bg-cream px-4 py-2 text-forest">Get Started</Link>
              </>
            )}
          </nav>
        </header>
        {children}
      </body>
    </html>
  );
}