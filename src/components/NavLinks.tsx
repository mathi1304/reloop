"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const AUTH_LINKS = [
  { label: "Marketplace", href: "/marketplace" },
  { label: "Dashboard", href: "/dashboard" },
  { label: "Transport", href: "/transport" },
  { label: "Handover", href: "/handover" },
  { label: "History", href: "/history" },
  { label: "Impact", href: "/impact" },
];

const GUEST_LINKS = [
  { label: "Marketplace", href: "/marketplace" },
  { label: "Transport", href: "/transport" },
  { label: "How it works", href: "/how-it-works" },
];

const pill = "rounded-full bg-cream px-4 py-2 text-forest transition hover:brightness-95";

export default function NavLinks({
  signedIn,
  signOut,
}: {
  signedIn: boolean;
  signOut: () => Promise<void>;
}) {
  const pathname = usePathname();
  const home = pathname === "/";

  const linkClass = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`)
      ? "text-sage underline underline-offset-4"
      : "text-cream/85 transition hover:text-cream";

  if (!signedIn) {
    return (
      <>
        {GUEST_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={linkClass(l.href)}>
            {l.label}
          </Link>
        ))}
        <Link href="/login" className={linkClass("/login")}>
          Login
        </Link>
        <Link href="/signup" className={pill}>
          Get Started
        </Link>
      </>
    );
  }

  if (home) {
    return (
      <Link href="/choose" className={pill}>
        Continue →
      </Link>
    );
  }

  return (
    <>
      {AUTH_LINKS.map((l) => (
        <Link key={l.href} href={l.href} className={linkClass(l.href)}>
          {l.label}
        </Link>
      ))}
      <form action={signOut}>
        <button className={pill}>Log out</button>
      </form>
    </>
  );
}
