import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Załóż bezpłatne konto",
  description:
    "Załóż bezpłatne konto w e-kancelaria.app i przeszukuj bazę Danaco LEX. Bez hasła — wystarczy adres e-mail, na który przyjdzie odsyłacz.",
  alternates: { canonical: "https://e-kancelaria.app/rejestracja" },
  robots: { index: false, follow: true },
};

export default function RejestracjaLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
