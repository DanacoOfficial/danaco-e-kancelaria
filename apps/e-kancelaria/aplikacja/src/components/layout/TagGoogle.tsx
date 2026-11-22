// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import Script from "next/script";
import { useEffect, useSyncExternalStore } from "react";
import {
  SKRYPT_CONSENT_MODE, planTaguGoogle, skryptKonfiguracji, wartoscZgody, zgodaAnalityczna, zgodaReklamowa,
} from "@/lib/consent-mode";
import { utrwalZrodlo, zapamietajWejscie } from "@/lib/zrodlo-ruchu";
import { licznikWejscia } from "@/lib/analytics";
import { ZDARZENIE_ZGODY } from "@/lib/zgoda-cookies";
import { ID_GA4_SAMODZIELNY, TAG_TYLKO_PO_ZGODZIE, adresZParametramiKlikniecia, parametryKlikniecia } from "@/lib/google-ads";

// Tag Google (Ads i GA4) z Consent Mode v2. Skrypt zgód (domyślna odmowa czterech zgód) jest zawsze; jeden gtag.js
// ładuje się po pierwszej zgodzie, która włącza którykolwiek identyfikator (planTaguGoogle).

interface TagGoogleProps {
  id: string;
  ga4?: string;
}

// Parametry kliknięcia i źródło ruchu z adresu wejścia, tylko w pamięci karty do czasu zgody.
const KLIKNIECIE_WEJSCIA = typeof window === "undefined" ? "" : parametryKlikniecia(window.location.href);
if (typeof window !== "undefined") zapamietajWejscie(window.location.href, document.referrer);

function pamiecSesji(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

const zgodaZCiasteczka = () => wartoscZgody(document.cookie);

// gtag.js czyta gclid z adresu strony: zgoda dana na innej podstronie niż wejście przywraca parametry przed jego załadowaniem.
function przywrocKlikniecie(): void {
  if (!KLIKNIECIE_WEJSCIA || !zgodaReklamowa(zgodaZCiasteczka())) return;
  const adres = adresZParametramiKlikniecia(window.location.href, KLIKNIECIE_WEJSCIA);
  if (adres !== window.location.href) window.history.replaceState(window.history.state, "", adres);
}

function subskrybuj(powiadom: () => void): () => void {
  const poZmianie = () => {
    przywrocKlikniecie();
    powiadom();
  };
  window.addEventListener(ZDARZENIE_ZGODY, poZmianie);
  return () => window.removeEventListener(ZDARZENIE_ZGODY, poZmianie);
}

export default function TagGoogle({ id, ga4 }: TagGoogleProps) {
  const zgoda = useSyncExternalStore(subskrybuj, zgodaZCiasteczka, () => "");
  const plan = planTaguGoogle(zgoda, id, ga4, TAG_TYLKO_PO_ZGODZIE, ID_GA4_SAMODZIELNY);
  useEffect(() => {
    if (zgodaAnalityczna(zgoda)) utrwalZrodlo(pamiecSesji());
  }, [zgoda]);
  // Anonimowy dzienny licznik wejść z zewnątrz (bez cookies i bez zgody): raz na pełne załadowanie karty.
  useEffect(() => {
    licznikWejscia();
  }, []);
  return (
    <>
      <Script id="tag-google-zgoda" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: SKRYPT_CONSENT_MODE }} />
      {plan.zrodlo && (
        <Script id="tag-google" strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${plan.zrodlo}`} />
      )}
      {plan.konfiguracje.map((cel) => (
        <Script
          key={cel}
          id={`tag-google-config-${cel}`}
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: skryptKonfiguracji(cel) }}
        />
      ))}
    </>
  );
}
