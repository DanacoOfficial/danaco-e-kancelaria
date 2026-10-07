"use client";

import Script from "next/script";

/**
 * Tag Google Ads z trybem uzyskiwania zgody (Consent Mode).
 *
 * Skrypt laduje sie na kazdej stronie, zeby Google mogl wykryc tag i liczyc
 * konwersje. Zgoda jest domyslnie odmowna — do czasu jej udzielenia tag nie
 * zapisuje niczego w przegladarce i nie przekazuje danych reklamowych.
 * Zgode podnosi CookieConsent zdarzeniem `cookie-consent:change`.
 *
 * Wariant z ladowaniem dopiero po zgodzie (AnalyticsGate) nie nadaje sie dla
 * Google Ads: robot sprawdzajacy witryne zgody nie udziela, wiec zglaszal
 * brak tagu i konwersje nie ruszaly.
 */

interface TagGoogleProps {
  id: string;
}

export default function TagGoogle({ id }: TagGoogleProps) {
  return (
    <>
      <Script
        id="tag-google-zgoda"
        strategy="beforeInteractive"
        dangerouslySetInnerHTML={{
          __html: `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = window.gtag || gtag;
gtag('consent', 'default', {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
  wait_for_update: 500
});
(function () {
  function zgodaZCiasteczka() {
    var w = document.cookie.split('; ').find(function (c) { return c.indexOf('cookie_consent=') === 0; });
    if (!w) return false;
    var v = w.split('=')[1];
    return v === 'all' || v === 'analytics';
  }
  function odbierz() {
    gtag('consent', 'update', {
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      analytics_storage: 'denied'
    });
  }
  function podnies() {
    gtag('consent', 'update', {
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'granted'
    });
  }
  if (zgodaZCiasteczka()) podnies();
  window.addEventListener('cookie-consent:change', function (e) {
    var v = e && e.detail && e.detail.value;
    if (v === 'all' || v === 'analytics') podnies();
    else odbierz();
  });
})();
`,
        }}
      />
      <Script
        id="tag-google"
        strategy="afterInteractive"
        src={`https://www.googletagmanager.com/gtag/js?id=${id}`}
      />
      <Script
        id="tag-google-config"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `gtag('js', new Date());\ngtag('config', '${id}');`,
        }}
      />
    </>
  );
}
