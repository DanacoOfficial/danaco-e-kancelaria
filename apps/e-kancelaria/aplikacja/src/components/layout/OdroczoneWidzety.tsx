// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

// Czat i powitanie ładują się po pierwszej interakcji albo w czasie bezczynności, a nie przy
// hydracji: ok. 100 KiB nieużywanego JS na każdej stronie (Lighthouse 07.10.2026, K9).
const ChatWidget = dynamic(() => import("@/components/ui/ChatWidget"), { ssr: false });
const LaunchBanner = dynamic(() => import("@/components/ui/LaunchBanner"), { ssr: false });

/** Zdarzenia, którymi strony otwierają czat; przed załadowaniem czatu są buforowane. */
const ZDARZENIA_CZATU = ["chat:open", "case:open", "wizard:step-change"] as const;
export const ZDARZENIE_CZAT_GOTOWY = "czat:gotowy";

const INTERAKCJE = ["pointerdown", "keydown", "touchstart"] as const;

export default function OdroczoneWidzety() {
  const pathname = usePathname();
  const [gotowe, setGotowe] = useState(false);
  const zalegle = useRef<CustomEvent[]>([]);
  const czatGotowy = useRef(false);

  useEffect(() => {
    const start = () => setGotowe(true);
    const buforuj = (e: Event) => {
      if (czatGotowy.current) return;
      zalegle.current.push(new CustomEvent(e.type, { detail: (e as CustomEvent).detail }));
      start();
    };
    const poGotowosci = () => {
      czatGotowy.current = true;
      const kolejka = zalegle.current;
      zalegle.current = [];
      for (const e of kolejka) window.dispatchEvent(e);
    };

    let bezczynnosc: number | undefined;
    let zegar: ReturnType<typeof setTimeout> | undefined;
    if (typeof window.requestIdleCallback === "function") bezczynnosc = window.requestIdleCallback(start, { timeout: 6000 });
    else zegar = setTimeout(start, 4000);

    // Po pierwszej interakcji ładowanie idzie w czasie bezczynności, nie w tej samej ramce co dotyk/klawisz.
    let poInterakcji: number | undefined;
    let zegarInterakcji: ReturnType<typeof setTimeout> | undefined;
    const poPierwszejInterakcji = () => {
      if (poInterakcji !== undefined || zegarInterakcji) return;
      if (typeof window.requestIdleCallback === "function") poInterakcji = window.requestIdleCallback(start, { timeout: 1500 });
      else zegarInterakcji = setTimeout(start, 200);
    };
    for (const z of INTERAKCJE) window.addEventListener(z, poPierwszejInterakcji, { once: true, passive: true });
    for (const z of ZDARZENIA_CZATU) window.addEventListener(z, buforuj);
    window.addEventListener(ZDARZENIE_CZAT_GOTOWY, poGotowosci);
    return () => {
      if (bezczynnosc !== undefined) window.cancelIdleCallback(bezczynnosc);
      if (zegar) clearTimeout(zegar);
      if (poInterakcji !== undefined) window.cancelIdleCallback(poInterakcji);
      if (zegarInterakcji) clearTimeout(zegarInterakcji);
      for (const z of INTERAKCJE) window.removeEventListener(z, poPierwszejInterakcji);
      for (const z of ZDARZENIA_CZATU) window.removeEventListener(z, buforuj);
      window.removeEventListener(ZDARZENIE_CZAT_GOTOWY, poGotowosci);
    };
  }, []);

  if (!gotowe) return null;
  return (
    <>
      {pathname === "/" && <LaunchBanner />}
      <ChatWidget />
    </>
  );
}
