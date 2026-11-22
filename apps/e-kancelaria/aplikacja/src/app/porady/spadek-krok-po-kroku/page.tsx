// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { tytulZMarka } from "../tytul-z-marka";
import type { Metadata } from "next";
import PoradnikZRejestru from "@/components/porady/PoradnikZRejestru";
import { SPADEK_KROK_PO_KROKU as P } from "@/data/tresci/poradniki";

const URL_STRONY = `https://e-kancelaria.app/porady/${P.slug}`;

export const metadata: Metadata = {
  title: { absolute: tytulZMarka(P.title) },
  description: P.meta,
  alternates: { canonical: URL_STRONY },
  robots: { index: true, follow: true },
  openGraph: {
    images: [{ url: "https://e-kancelaria.app/og-image.png", width: 1200, height: 630 }],
    title: P.title,
    description: P.meta,
    url: URL_STRONY,
    siteName: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    locale: "pl_PL",
    type: "article",
  },
};

export default function SpadekKrokPoKroku() {
  return <PoradnikZRejestru poradnik={P} />;
}
