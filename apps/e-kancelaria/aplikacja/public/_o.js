// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/* Pomiar czasu na stronie e-kancelaria.app. Ładowany tylko po zgodzie na cookies analityczne; bez cookies i bez
   pamięci przeglądarki, bez identyfikatorów, z pominięciem stron prywatnych oraz sygnałów GPC i DNT.
   Opis: Polityka prywatności § 13 ust. 10, Polityka cookies § 6 ust. 6. */
(function () {
  "use strict";

  if (window.__pomiarCzasu) return;
  window.__pomiarCzasu = true;

  var ADRES = "https://api.e-kancelaria.app/track";
  var MAKS_SEKUND = 14400;
  var PRYWATNE = /^\/(wynik|panel|administracja|zaloguj|rejestracja|potwierdz-email|wypisz|konsultacja|zamowienie|rozbudowa|lexarena\/dostep)(\/|$)/;
  var ZGODA = /(?:^|;\s*)cookie_consent=(all|analytics)(?:;|$)/;
  var NAZWA_UTM = /^[A-Za-z0-9_.+ -]{1,40}$/;

  function zgoda() {
    try { return ZGODA.test(document.cookie); } catch { return false; }
  }

  function sygnalOdmowy() {
    var n = window.navigator || {};
    return n.globalPrivacyControl === true || n.doNotTrack === "1" || window.doNotTrack === "1" || n.msDoNotTrack === "1";
  }

  if (sygnalOdmowy() || !zgoda()) return;

  var wylaczony = false;
  var widoczny = 0;
  var od = 0;
  var przewiniecie = 0;
  var sciezka = null;
  var odsylacz = "";
  var kampania = null;

  function normalizuj(sciezkaUrl) {
    if (PRYWATNE.test(sciezkaUrl)) return null;
    var czesci = sciezkaUrl.split("/");
    for (var i = 0; i < czesci.length; i++) {
      // Identyfikatory w ścieżce nie trafiają do pomiaru.
      if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(czesci[i]) || /^[0-9a-f]{24,}$/i.test(czesci[i])) {
        czesci[i] = ":id";
      }
    }
    return czesci.join("/").slice(0, 120);
  }

  function szerokosc() {
    var w = window.innerWidth || 0;
    if (w < 480) return "<480";
    if (w < 768) return "480-767";
    if (w < 1024) return "768-1023";
    if (w < 1440) return "1024-1439";
    return "1440+";
  }

  function odczytajWejscie() {
    try {
      if (document.referrer) {
        var host = new URL(document.referrer).hostname;
        if (host && host !== location.hostname) odsylacz = host.slice(0, 80);
      }
    } catch { odsylacz = ""; }
    try {
      var parametry = new URLSearchParams(location.search);
      var nazwy = ["utm_source", "utm_medium", "utm_campaign"];
      for (var i = 0; i < nazwy.length; i++) {
        var wartosc = parametry.get(nazwy[i]);
        if (wartosc && NAZWA_UTM.test(wartosc)) {
          kampania = kampania || {};
          kampania[nazwy[i]] = wartosc;
        }
      }
    } catch { kampania = null; }
  }

  function dolicz() {
    if (od) {
      var teraz = Date.now();
      widoczny += teraz - od;
      od = teraz;
    }
  }

  function przewin() {
    var d = document.documentElement;
    var wysokosc = Math.max(d.scrollHeight || 0, 1);
    var polozenie = (window.pageYOffset || d.scrollTop || 0) + (window.innerHeight || 0);
    var procent = Math.min(100, Math.round(polozenie / wysokosc * 100));
    if (procent > przewiniecie) przewiniecie = procent;
  }

  function ruszaj() {
    widoczny = 0;
    przewiniecie = 0;
    od = document.visibilityState === "visible" ? Date.now() : 0;
    sciezka = normalizuj(location.pathname);
  }

  function wyslij() {
    dolicz();
    var sekundy = Math.round(widoczny / 1000);
    var ktora = sciezka;
    widoczny = 0;
    if (wylaczony || !ktora || sekundy < 1) return;
    if (!zgoda()) { wylaczony = true; return; }
    var props = { p: ktora, t: Math.min(sekundy, MAKS_SEKUND), s: przewiniecie, o: szerokosc() };
    if (odsylacz) props.r = odsylacz;
    if (kampania) props.u = kampania;
    odsylacz = "";
    kampania = null;
    var tresc = JSON.stringify({ event: "strona_czas", props: props });
    try {
      // text/plain: żądanie proste, bez zapytania wstępnego.
      if (navigator.sendBeacon && navigator.sendBeacon(ADRES, new Blob([tresc], { type: "text/plain;charset=UTF-8" }))) return;
    } catch { /* dalej fetch */ }
    try {
      fetch(ADRES, { method: "POST", body: tresc, keepalive: true, credentials: "omit", headers: { "Content-Type": "text/plain;charset=UTF-8" } })
        .catch(function () {});
    } catch { /* pomiar nie przeszkadza w korzystaniu ze strony */ }
  }

  function zmianaWidocznosci() {
    if (document.visibilityState === "hidden") {
      wyslij();
      od = 0;
    } else if (!od) {
      od = Date.now();
    }
  }

  function nowaPodstrona() {
    wyslij();
    ruszaj();
    setTimeout(przewin, 600);
  }

  // Next.js zmienia adres przez History API bez przeładowania.
  function obejmij(nazwa) {
    var oryginal = history[nazwa];
    if (typeof oryginal !== "function") return;
    history[nazwa] = function () {
      var przed = location.pathname;
      var wynik = oryginal.apply(this, arguments);
      if (location.pathname !== przed) nowaPodstrona();
      return wynik;
    };
  }

  odczytajWejscie();
  ruszaj();
  przewin();
  obejmij("pushState");
  obejmij("replaceState");
  window.addEventListener("popstate", nowaPodstrona);
  window.addEventListener("scroll", przewin, { passive: true });
  document.addEventListener("visibilitychange", zmianaWidocznosci);
  window.addEventListener("pagehide", wyslij);
  window.addEventListener("cookie-consent:change", function () { if (!zgoda()) wylaczony = true; });
})();
