import type { Metadata } from "next";
import { adresStrefy } from "@/lib/strefa-klienta";

export const metadata: Metadata = {
  title: "Załóż bezpłatne konto",
  description:
    "Załóż bezpłatne konto w e-kancelaria.app i przeszukuj bazę Danaco LEX. Bez hasła — wystarczy adres e-mail, na który przyjdzie odsyłacz.",
  alternates: { canonical: adresStrefy("/rejestracja") },
  robots: { index: false, follow: true },
};

export default function RejestracjaLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
