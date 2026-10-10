// Consent Mode v2 tagu Google (Ads i GA4). Wartości ciasteczka cookie_consent: all, analytics, essential, none.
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

export function zgodaAnalityczna(wartosc: string | null | undefined): boolean {
  return wartosc === "all" || wartosc === "analytics";
}

export function wartoscZgody(ciastka: string): string {
  const wpis = ciastka.split("; ").find((c) => c.startsWith("cookie_consent="));
  return wpis ? wpis.slice("cookie_consent=".length) : "";
}

const WZOR_ID_ADS = /^AW-\d+$/;
const WZOR_ID_GA4 = /^G-[A-Z0-9]+$/;

export interface PlanTaguGoogle {
  zrodlo: string | null;
  konfiguracje: string[];
}

// Jeden gtag.js: Ads po zgodzie „all” (albo od razu w trybie zaawansowanym), GA4 wyłącznie po zgodzie analitycznej.
export function planTaguGoogle(
  zgoda: string | null | undefined,
  idAds: string | undefined,
  idGa4: string | undefined,
  tylkoPoZgodzie: boolean,
): PlanTaguGoogle {
  const ads = idAds?.trim() ?? "";
  const ga4 = idGa4?.trim() ?? "";
  const konfiguracje: string[] = [];
  if (WZOR_ID_ADS.test(ads) && (zgodaReklamowa(zgoda) || !tylkoPoZgodzie)) konfiguracje.push(ads);
  if (WZOR_ID_GA4.test(ga4) && zgodaAnalityczna(zgoda)) konfiguracje.push(ga4);
  if (konfiguracje.length === 0) return { zrodlo: null, konfiguracje };
  // Stały adres niezależnie od kolejności zgód, inaczej ładuje się druga kopia gtag.js. Źródłem jest tag Google Ads:
  // GA4 jest jego celem (połączone tagi), a gtag/js?id=G-… zwraca 404 i wtedy nie działa żaden pomiar (10.10.2026).
  return { zrodlo: WZOR_ID_ADS.test(ads) ? ads : ga4, konfiguracje };
}

// GA4 bez sygnałów Google i personalizacji reklam.
export function skryptKonfiguracji(id: string): string {
  const poczatek = "if(!window.ekGtagJs){window.ekGtagJs=1;gtag('js',new Date());}";
  const opcje = id.startsWith("G-") ? ",{allow_google_signals:false,allow_ad_personalization_signals:false}" : "";
  return `${poczatek}gtag('config','${id}'${opcje});`;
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
