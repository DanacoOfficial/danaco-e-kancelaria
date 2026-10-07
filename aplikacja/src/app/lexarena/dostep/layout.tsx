import type { Metadata } from "next";

// Dostęp do symulatora jest prywatny (token zamówienia w adresie) — poza indeksem.
export const metadata: Metadata = {
  title: "LexArena — Twój dostęp",
  robots: { index: false, follow: false },
  alternates: { canonical: undefined },
};

export default function LexArenaDostepLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
