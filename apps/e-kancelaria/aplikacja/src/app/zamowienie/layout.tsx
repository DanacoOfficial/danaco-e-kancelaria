import type { Metadata } from "next";

// Strona zamówienia produktu jest prywatna (token w adresie) — poza indeksem.
export const metadata: Metadata = {
  title: "Zamówienie",
  robots: { index: false, follow: false },
  alternates: { canonical: undefined },
};

export default function ZamowienieLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
