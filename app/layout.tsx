import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FinePrint AI — Understand what you sign",
  description: "Spot hidden red flags in contracts, rental agreements, and job offers with a plain-English AI review."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
