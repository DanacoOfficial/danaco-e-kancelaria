"use client";

import Script from "next/script";
import { SKRYPT_CONSENT_MODE } from "@/lib/consent-mode";

// Tag Google Ads z Consent Mode v2: ładuje się na każdej stronie z domyślną odmową wszystkich zgód
// (robot weryfikujący tag nie udziela zgody), a zgody podnosi i cofa pasek zgody (lib/consent-mode.ts).

interface TagGoogleProps {
  id: string;
}

export default function TagGoogle({ id }: TagGoogleProps) {
  return (
    <>
      <Script id="tag-google-zgoda" strategy="beforeInteractive" dangerouslySetInnerHTML={{ __html: SKRYPT_CONSENT_MODE }} />
      <Script id="tag-google" strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${id}`} />
      <Script
        id="tag-google-config"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{ __html: `gtag('js', new Date());\ngtag('config', '${id}');` }}
      />
    </>
  );
}
