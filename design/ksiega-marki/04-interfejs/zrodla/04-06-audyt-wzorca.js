/* Audyt wzorca widoku — reguły księgi projektowej sprawdzane maszynowo.
   Uruchomienie: wklej w konsoli przeglądarki na dowolnej stronie serwisu
   albo podaj jako skrypt w narzędziu przeglądarki bezobsługowej. */
(() => {
  const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = rgb => { const m = rgb.match(/\d+(\.\d+)?/g).map(Number);
    return 0.2126 * lin(m[0]) + 0.7152 * lin(m[1]) + 0.0722 * lin(m[2]); };
  const kontrast = (a, b) => { const la = lum(a), lb = lum(b), hi = Math.max(la, lb), lo = Math.min(la, lb);
    return +((hi + 0.05) / (lo + 0.05)).toFixed(2); };
  const tlo = el => { let e = el;
    while (e && e !== document.documentElement) {
      const bg = getComputedStyle(e).backgroundColor;
      if (bg && !/rgba\(0, 0, 0, 0\)|transparent/.test(bg)) return bg;
      e = e.parentElement; }
    return 'rgb(255, 255, 255)'; };
  const duzy = el => { const s = getComputedStyle(el), px = parseFloat(s.fontSize), w = +s.fontWeight;
    return px >= 24 || (px >= 18.66 && w >= 700); };

  const dzialania = [...document.querySelectorAll('a,button,[role="button"]')]
    .filter(e => { const r = e.getBoundingClientRect(); return r.width > 60 && r.height >= 24; });

  const wypelnione = dzialania.filter(e =>
    !/rgba\(0, 0, 0, 0\)|transparent|rgb\(255, 255, 255\)/.test(getComputedStyle(e).backgroundColor));

  const barwyDzialania = {};
  wypelnione.forEach(e => { const b = getComputedStyle(e).backgroundColor;
    (barwyDzialania[b] = barwyDzialania[b] || []).push(e.textContent.trim().slice(0, 30)); });

  const tekstyPonizejProgu = [...document.querySelectorAll('*')]
    .filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1))
    .map(e => { const s = getComputedStyle(e), t = tlo(e), k = kontrast(s.color, t), prog = duzy(e) ? 3 : 4.5;
      return { tekst: e.textContent.trim().slice(0, 40), kontrast: k, prog, kolor: s.color, tlo: t }; })
    .filter(x => x.kontrast < x.prog);

  const malePola = dzialania
    .filter(e => e.getBoundingClientRect().height < 44 && !e.closest('nav,footer'))
    .map(e => ({ etykieta: e.textContent.trim().slice(0, 30), wysokosc: Math.round(e.getBoundingClientRect().height) }));

  const poziomy = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(e => +e.tagName[1]);

  return {
    adres: location.pathname,
    dzialan: dzialania.length,
    barwy_dzialania: Object.fromEntries(Object.entries(barwyDzialania).map(([k, v]) => [k, v.length])),
    barw_dzialania: Object.keys(barwyDzialania).length,
    etykiety_wg_barwy: barwyDzialania,
    tekstow_ponizej_progu: tekstyPonizejProgu.length,
    najgorsze_teksty: tekstyPonizejProgu.sort((a, b) => a.kontrast - b.kontrast).slice(0, 6),
    pol_ponizej_44: malePola.length,
    male_pola: malePola.slice(0, 6),
    h1: document.querySelectorAll('h1').length,
    przeskoki_poziomow: poziomy.filter((p, i) => i > 0 && p - poziomy[i - 1] > 1).length,
  };
})()
