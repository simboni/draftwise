import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Draftwise — write, check, submit with confidence",
  description:
    "Academic writing + integrity platform: a Claude-powered writing coach paired with an originality & AI self-check. Improve your own work and submit it with confidence.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
