import { AppShell } from "@/components/AppShell";

// Every route in this group renders inside the authed chrome and passes through
// the auth + honor-code gate enforced by AppShell.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
