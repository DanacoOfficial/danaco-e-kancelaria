"use client";

import Script from "next/script";
import { useSyncExternalStore } from "react";
import { SKRYPT_CONSENT_MODE, wartoscZgody, zgodaReklamowa } from "@/lib/consent-mode";
import { ZDARZENIE_ZGODY } from "@/lib/zgoda-cookies";
import { TAG_TYLKO_PO_ZGODZIE, adresZParametramiKlikniecia, parametryKlikniecia } from "@/lib/google-ads";

// Tag Google Ads z Consent Mode v2. Skrypt zgód (domyślna odmowa czterech zgód) jest zawsze; gtag.js ładuje się albo
// dopiero po zgodzie reklamowej (tryb podstawowy, domyślny), albo od razu (tryb zaawansowany).

interface TagGoogleProps {
  id: string;
}

// Parametry kliknięcia z adresu wejścia, tylko w pamięci karty.
const KLIKNIECIE_WEJSCIA = typeof window === "undefined" ? "" : parametryKlikniecia(window.location.href);

const maZgode = () => zgodaReklamowa(wartoscZgody(document.cookie));

// gtag.js czyta gclid z adresu strony: zgoda dana na innej podstronie niż wejście przywraca parametry przed jego załadowaniem.
function przywrocKlikniecie(): void {
  if (!KLIKNIECIE_WEJSCIA || !maZgode()) return;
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

export default function TagGoogle({ id }: TagGoogleProps) {
  const zgoda = useSyncExternalStore(subskrybuj, maZgode, () => false);
  const ladujTag = zgoda || !TAG_TYLKO_PO_ZGODZIE;
  return (
    <>
      <Script id="tag-google-zgoda" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: SKRYPT_CONSENT_MODE }} />
      {ladujTag && (
        <>
          <Script id="tag-google" strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${id}`} />
          <Script
            id="tag-google-config"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{ __html: `gtag('js', new Date());\ngtag('config', '${id}');` }}
          />
        </>
      )}
    </>
  );
}
