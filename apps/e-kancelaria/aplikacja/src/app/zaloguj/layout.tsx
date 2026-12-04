// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Metadata } from "next";
import { adresStrefy } from "@/lib/strefa-klienta";

export const metadata: Metadata = {
  title: "Zaloguj się",
  description: "Zaloguj się do e-kancelaria.app linkiem wysłanym na email. Bez hasła, bezpiecznie.",
  alternates: { canonical: adresStrefy("/zaloguj") },
  robots: { index: false, follow: true },
};

export default function ZalogujLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
