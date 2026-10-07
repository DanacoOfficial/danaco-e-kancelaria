// Consent Mode v2 tagu Google Ads. Wartości ciasteczka cookie_consent: all, analytics, essential, none.
// Zgody reklamowe daje wyłącznie „all”; zgoda analityczna obejmuje tylko analytics_storage.

export type RodzajZgodyGoogle = "granted" | "denied";

export interface StanZgodyGoogle {
  ad_storage: RodzajZgodyGoogle;
  ad_user_data: RodzajZgodyGoogle;
  ad_personalization: RodzajZgodyGoogle;
  analytics_storage: RodzajZgodyGoogle;
}

export function stanZgodyGoogle(wartosc: string | null | undefined): StanZgodyGoogle {
  const reklamy: RodzajZgodyGoogle = wartosc === "all" ? "granted" : "denied";
  const statystyki: RodzajZgodyGoogle = wartosc === "all" || wartosc === "analytics" ? "granted" : "denied";
  return { ad_storage: reklamy, ad_user_data: reklamy, ad_personalization: reklamy, analytics_storage: statystyki };
}

export function zgodaReklamowa(wartosc: string | null | undefined): boolean {
  return wartosc === "all";
}

export function wartoscZgody(ciastka: string): string {
  const wpis = ciastka.split("; ").find((c) => c.startsWith("cookie_consent="));
  return wpis ? wpis.slice("cookie_consent=".length) : "";
}

// Wstawiany przed gtag.js; musi dawać ten sam wynik co stanZgodyGoogle() (pilnuje tego consent-mode.test.ts).
export const SKRYPT_CONSENT_MODE = `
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
gtag('set', 'ads_data_redaction', true);
(function () {
  function stan(v) {
    var reklamy = v === 'all' ? 'granted' : 'denied';
    var statystyki = v === 'all' || v === 'analytics' ? 'granted' : 'denied';
    return { ad_storage: reklamy, ad_user_data: reklamy, ad_personalization: reklamy, analytics_storage: statystyki };
  }
  function zCiasteczka() {
    var w = document.cookie.split('; ').find(function (c) { return c.indexOf('cookie_consent=') === 0; });
    return w ? w.slice('cookie_consent='.length) : '';
  }
  var zapisana = zCiasteczka();
  if (zapisana) gtag('consent', 'update', stan(zapisana));
  window.addEventListener('cookie-consent:change', function (e) {
    gtag('consent', 'update', stan(e && e.detail ? e.detail.value : ''));
  });
})();
`;
