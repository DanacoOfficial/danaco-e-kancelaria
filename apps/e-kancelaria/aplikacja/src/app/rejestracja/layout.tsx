// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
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
