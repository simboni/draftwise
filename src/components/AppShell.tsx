import Link from "next/link";
import { requireOnboardedUser } from "@/lib/auth";
import { getBalance } from "@/lib/wallet";
import { SignOutButton } from "@/components/SignOutButton";

const NAV = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/studio", label: "Writing Studio" },
  { href: "/check", label: "Self-check" },
  { href: "/documents", label: "Documents" },
  { href: "/wallet", label: "Wallet" },
];

// Authed app chrome: top nav, live wallet balance, sign-out. Also enforces the
// onboarding/honor-code gate for everything it wraps.
export async function AppShell({ children }: { children: React.ReactNode }) {
  const user = await requireOnboardedUser();
  const balance = await getBalance(user.id);

  return (
    <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
      <header
        style={{
          display: "flex",
          alignItems: "center",
          gap: 24,
          padding: "14px 24px",
          borderBottom: "1px solid rgba(148,163,184,0.25)",
        }}
      >
        <Link href="/dashboard" style={{ fontWeight: 700, letterSpacing: -0.3 }}>
          Draftwise
        </Link>
        <nav style={{ display: "flex", gap: 18, flex: 1, fontSize: 14 }}>
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} style={{ opacity: 0.85 }}>
              {item.label}
            </Link>
          ))}
        </nav>
        <span
          title="Credit balance"
          style={{
            fontSize: 13,
            fontWeight: 600,
            padding: "6px 12px",
            borderRadius: 999,
            background: "rgba(99,102,241,0.15)",
            color: "var(--brand)",
          }}
        >
          {balance.toLocaleString()} credits
        </span>
        <SignOutButton />
      </header>
      <main style={{ flex: 1, width: "100%", maxWidth: 960, margin: "0 auto", padding: 24 }}>
        {children}
      </main>
    </div>
  );
}
