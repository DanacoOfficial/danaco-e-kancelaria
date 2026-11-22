// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { MetadataRoute } from "next";
import { KOLOR_MOTYWU } from "@/lib/schema";
import { KROTKO_CZAS_ANALIZY } from "@/data/czas-realizacji";

/**
 * Manifest aplikacji internetowej.
 *
 * Ikony 192, 512 i maskable lezaly w `public/` bez zadnego odwolania —
 * bez manifestu nic ich nie uzywalo.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "e-kancelaria.app — Kancelaria pomocy prawnej online",
    short_name: "e-kancelaria",
    description:
      `Analiza prawna i gotowe pismo procesowe online. Sprzeciw od nakazu zapłaty, pozew, analiza umowy — ${KROTKO_CZAS_ANALIZY}.`,
    start_url: "/",
    display: "standalone",
    background_color: "#0C1F14",
    theme_color: KOLOR_MOTYWU,
    lang: "pl",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/logo-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
