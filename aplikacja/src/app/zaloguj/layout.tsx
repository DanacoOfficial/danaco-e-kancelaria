import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Zaloguj się",
  description: "Zaloguj się do e-kancelaria.app linkiem wysłanym na email. Bez hasła, bezpiecznie.",
  alternates: { canonical: "https://e-kancelaria.app/zaloguj" },
  robots: { index: false, follow: true },
};

export default function ZalogujLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
