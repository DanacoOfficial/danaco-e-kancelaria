// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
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

// Czy tag Google Ads działa: poprawny identyfikator i zgoda reklamowa (albo tryb zaawansowany). Jedna reguła dla planu tagu
// (planTaguGoogle) i dla zdarzeń (wywolaniaKonwersji), żeby wybór celu GA4 nie rozjechał się z załadowanym tagiem.
export function tagAdsDziala(idAds: string | undefined, zgodaReklamowaDana: boolean, tylkoPoZgodzie: boolean): boolean {
  return WZOR_ID_ADS.test(idAds?.trim() ?? "") && (zgodaReklamowaDana || !tylkoPoZgodzie);
}

// Jeden gtag.js: Ads po zgodzie „all” (w trybie zaawansowanym od razu), GA4 po zgodzie analitycznej (w zaawansowanym od razu).
// Dobór strumienia GA4: przy działającym tagu Ads zawsze strumień połączony z Ads (G-EDD0F5RSYN), żeby Ads i GA4 widziały
// te same zdarzenia i sygnały modelowane; samodzielny G-J1RQP5VRQX tylko wtedy, gdy tag Ads nie działa.
// GA4 połączone z tagiem Ads (idGa4) działa tylko razem z config Ads; bez Ads idzie samodzielny strumień idGa4Samodzielny.
export function planTaguGoogle(
  zgoda: string | null | undefined,
  idAds: string | undefined,
  idGa4: string | undefined,
  tylkoPoZgodzie: boolean,
  idGa4Samodzielny?: string,
): PlanTaguGoogle {
  const ads = idAds?.trim() ?? "";
  const zAds = tagAdsDziala(ads, zgodaReklamowa(zgoda), tylkoPoZgodzie);
  const ga4 = celGa4(zAds, idGa4, idGa4Samodzielny);
  const konfiguracje: string[] = [];
  if (zAds) konfiguracje.push(ads);
  // Tryb zaawansowany: GA4 jest konfigurowane od pierwszej wizyty (zgody „denied” = pingi bez cookies, modelowanie).
  if (ga4 && (zgodaAnalityczna(zgoda) || !tylkoPoZgodzie)) konfiguracje.push(ga4);
  if (konfiguracje.length === 0) return { zrodlo: null, konfiguracje };
  // Stały adres niezależnie od kolejności zgód, inaczej ładuje się druga kopia gtag.js. GA4 połączone z Ads jest celem
  // tagu Ads: gtag/js?id=G-EDD0F5RSYN zwraca 404, a bez config Ads ten cel nic nie wysyła (10.10.2026).
  const samodzielny = !zAds && ga4 !== "" && ga4 === idGa4Samodzielny?.trim();
  return { zrodlo: WZOR_ID_ADS.test(ads) && !samodzielny ? ads : konfiguracje[0], konfiguracje };
}

// Identyfikator GA4 dla zdarzeń i config: połączony z Ads, gdy tag Ads działa, inaczej samodzielny (o ile podany).
export function celGa4(zAds: boolean, idGa4: string | undefined, idGa4Samodzielny?: string): string {
  const polaczony = idGa4?.trim() ?? "";
  const samodzielny = idGa4Samodzielny?.trim() ?? "";
  const wybrany = !zAds && WZOR_ID_GA4.test(samodzielny) ? samodzielny : polaczony;
  return WZOR_ID_GA4.test(wybrany) ? wybrany : "";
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
gtag('set', 'url_passthrough', true);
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
