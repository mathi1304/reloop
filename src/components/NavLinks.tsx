"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = ["Marketplace", "Dashboard", "Transport", "Handover","History", "Impact"];
const pill = "rounded-full bg-cream px-4 py-2 text-forest";

export default function NavLinks({ signedIn, signOut }: { signedIn: boolean; signOut: () => Promise<void> }) {
  const home = usePathname() === "/";

  if (!signedIn)
    return (
      <>
        <Link href="/marketplace">Marketplace</Link>
        <Link href="/transport">Transport</Link>
        <Link href="/materials/new">List</Link>
        <Link href="/login">Login</Link>
        <Link href="/signup" className={pill}>Get Started</Link>
      </>
    );

  if (home) return <Link href="/choose" className={pill}>Continue →</Link>;

  return (
    <>
      {LINKS.map((l) => <Link key={l} href={`/${l.toLowerCase()}`}>{l}</Link>)}
      <form action={signOut}><button className={pill}>Log out</button></form>
    </>
  );
}