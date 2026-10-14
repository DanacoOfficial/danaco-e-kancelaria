import type { Metadata } from "next";

// Strona zamówienia dokupionego do konkretnej sprawy — prywatna, poza indeksem.
export const metadata: Metadata = {
  title: "Rozbudowa analizy",
  robots: { index: false, follow: false },
  alternates: { canonical: undefined },
};

export default function RozbudowaLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
