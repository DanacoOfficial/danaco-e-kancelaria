/* Jedna kontrola dla całego pakietu — zamiast kopii sprawdz.cjs w każdym katalogu.
   node kontrola-pakietu.cjs [ścieżka.html ...]   (bez argumentów: wszystkie tablice) */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SZER = [360, 768, 1024, 1440];

const KONTROLA = () => {
  const lin = c => { c /= 255; return c <= 0.04045 ? c/12.92 : ((c+0.055)/1.055)**2.4; };
  // rozbija zapis barwy na składowe 0–255 i krycie; obsługuje rgb(), rgba()
  // oraz color(srgb r g b / a), gdzie składowe idą w zakresie 0–1
  const rozbij = s => {
    const m = (String(s).match(/[\d.]+/g) || []).map(Number);
    if (!m.length) return {r: 0, g: 0, b: 0, a: 1};
    const skala = /color\(/.test(s) ? 255 : 1;
    return {r: (m[0]||0)*skala, g: (m[1]||0)*skala, b: (m[2]||0)*skala,
            a: m.length > 3 ? m[3] : 1};
  };
  const zloz = (przod, tyl) => {   // składa barwę pisma na podłożu, jeśli nie jest kryjąca
    const f = rozbij(przod), b2 = rozbij(tyl);
    if (f.a >= 1) return f;
    return {r: f.r*f.a + b2.r*(1-f.a), g: f.g*f.a + b2.g*(1-f.a),
            b: f.b*f.a + b2.b*(1-f.a), a: 1};
  };
  const lumRGB = c => 0.2126*lin(c.r) + 0.7152*lin(c.g) + 0.0722*lin(c.b);
  const kon = (a,b) => { const fa = zloz(a, b), la = lumRGB(fa), lb = lumRGB(rozbij(b));
    const h = Math.max(la,lb), l = Math.min(la,lb);
    return +((h+0.05)/(l+0.05)).toFixed(2); };
  // Barwy przystanków gradientu. Tło malowane gradientem ma computed
  // backgroundColor rgba(0,0,0,0) — pierwsza wersja kontroli szła wtedy wyżej
  // po drzewie i mierzyła pismo względem tła strony zamiast względem karty.
  // Stąd brały się i fałszywe alarmy, i przeoczenia.
  const przystanki = s => {
    const bi = s.backgroundImage || '';
    if (!/gradient/.test(bi)) return [];
    return (bi.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/gi) || []).map(rozbij).filter(c => c.a > 0);
  };

  // składa warstwy tła w górę drzewa z uwzględnieniem krycia; zwraca WSZYSTKIE
  // podłoża, na jakich pismo może stanąć (gradient daje ich kilka), bo próg musi
  // być spełniony na każdym z nich, nie średnio
  const tla = el => {
    const stos = []; let e = el;
    while (e && e !== document.documentElement) {
      const s = getComputedStyle(e);
      const grad = przystanki(s);
      if (grad.length) { stos.push(grad); if (grad.every(c => c.a >= 1)) break; }
      const c = rozbij(s.backgroundColor);
      if (c.a > 0) stos.push([c]);
      if (c.a >= 1) break;
      e = e.parentElement;
    }
    // od spodu w górę: zaczynamy od bieli albo od najniższej warstwy kryjącej
    let dolne = [{r: 255, g: 255, b: 255, a: 1}];
    if (stos.length && stos[stos.length - 1].every(c => c.a >= 1)) dolne = stos.pop();
    let wyniki = dolne.map(c => ({r: c.r, g: c.g, b: c.b, a: 1}));
    for (let i = stos.length - 1; i >= 0; i--) {
      const warstwa = stos[i], nowe2 = [];
      warstwa.forEach(c => wyniki.forEach(o => nowe2.push({
        r: c.r*c.a + o.r*(1-c.a), g: c.g*c.a + o.g*(1-c.a),
        b: c.b*c.a + o.b*(1-c.a), a: 1})));
      wyniki = nowe2.slice(0, 8);       // gradient o wielu przystankach — bierzemy do ośmiu
    }
    return wyniki.map(o => `rgb(${Math.round(o.r)}, ${Math.round(o.g)}, ${Math.round(o.b)})`);
  };
  const tlo = el => tla(el)[0];

  // Wyjątki muszą być zadeklarowane w dokumencie, nie w kontroli.
  //   data-kontrola="okaz-niezgodny"  — element pokazuje celowo złą parę barw
  //   data-kontrola="stan-wylaczony"  — element wyłączony (WCAG 1.4.3 go nie obejmuje)
  //   data-kontrola="rysunek"         — RYSUNEK interfejsu w zmniejszonej skali,
  //        a nie interfejs. WCAG 1.4.3 wyłącza tekst poboczny stanowiący część
  //        obrazu o istotnej innej treści wizualnej, a 2.5.5 dotyczy celów, które
  //        da się nacisnąć — narysowany przycisk nie jest celem. Liczbę elementów
  //        wyjętych tą deklaracją kontrola WYPISUJE, żeby deklaracja nie znikała
  //        z pola widzenia razem z tym, co wycisza.
  //   <html data-arkusz="A4">         — dokument do druku, nie widok ekranowy
  // WCAG 1.4.3 nie obejmuje elementów wyłączonych — wyjmujemy je bez deklaracji w dokumencie
  const wyjety = el => !!el.closest(
    '[data-kontrola="okaz-niezgodny"],[data-kontrola="stan-wylaczony"],' +
    ':disabled,[aria-disabled="true"]');
  const wRysunku = el => !!el.closest('[data-kontrola="rysunek"]');
  let wRysunkach = 0;
  const arkuszDruku = document.documentElement.getAttribute('data-arkusz');
  // element ukryty wizualnie (dla czytnika ekranu) nie podlega progowi pola dotykowego
  const ukrytyWizualnie = el => {
    const s = getComputedStyle(el);
    return /inset\(50%\)/.test(s.clipPath) || /rect\(0px, 0px, 0px, 0px\)/.test(s.clip)
           || (el.clientWidth <= 1 && el.clientHeight <= 1);
  };

  const vw = document.documentElement.clientWidth;
  const boki = arkuszDruku ? 0 : document.documentElement.scrollWidth - vw;

  const przyciete = [];
  document.querySelectorAll('*').forEach(el => {
    const s = getComputedStyle(el);
    if (s.overflow === 'hidden' || s.overflowX === 'auto' || s.overflowX === 'scroll') return;
    if (el.ownerSVGElement || el.tagName.toLowerCase() === 'svg') return;
    if (arkuszDruku) return;
    if (ukrytyWizualnie(el)) return;
    if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0)
      przyciete.push({tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0,44),
                      sw: el.scrollWidth, cw: el.clientWidth, t: el.textContent.trim().slice(0,34)});
  });

  const slabe = [], niepoliczalne = [];
  const malowanyTlem = el => {
    const s = getComputedStyle(el);
    const przyciete = s.webkitBackgroundClip || s.backgroundClip;
    return przyciete === 'text' && /gradient|image/.test(s.backgroundImage || '');
  };
  document.querySelectorAll('*').forEach(el => {
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 1)) return;
    const s = getComputedStyle(el);
    // Krycie NIE dziedziczy się w stylu obliczonym, ale mnoży się przy rysowaniu:
    // <g opacity=".08"> nad napisem daje znak wodny, a nie tekst do czytania.
    // Bez mnożenia w górę drzewa kontrola zgłaszała znaki wodne jako błąd kontrastu.
    let kryciePelne = 1, przodek = el;
    while (przodek && przodek !== document.documentElement) {
      kryciePelne *= parseFloat(getComputedStyle(przodek).opacity);
      if (kryciePelne < 0.5) break;
      przodek = przodek.parentElement;
    }
    if (s.visibility === 'hidden' || kryciePelne < 0.5) return;
    if (wyjety(el)) return;
    if (wRysunku(el)) { wRysunkach++; return; }
    const wSvg = !!el.ownerSVGElement;                 // w SVG glify maluje fill, nie color
    const kolor = wSvg ? s.fill : s.color;
    if (!kolor || kolor === 'none') return;
    // barwa pisma z gradientu (folia, tłoczenie) — jedna liczba jej nie opisuje
    if (malowanyTlem(el) || (el.parentElement && malowanyTlem(el.parentElement))
        || /^url\(/.test(kolor)) {
      niepoliczalne.push({t: el.textContent.trim().slice(0,38), powod: 'pismo malowane gradientem'});
      return;
    }
    // w SVG podłożem tekstu bywa prostokąt narysowany wcześniej w tym samym rodzicu;
    // bez tego kontrola porównywałaby podpis z tłem strony, a nie z tym, na czym leży
    // W SVG podłożem tekstu jest to, co narysowano pod nim WCZEŚNIEJ w kolejności
    // malowania — niekoniecznie rodzeństwo bezpośrednie i niekoniecznie kryjące.
    // Zbieramy więc wszystkie prostokąty poprzedzające tekst, które go obejmują,
    // i składamy je od spodu do wierzchu. Wersja pierwsza brała pierwszy lepszy
    // prostokąt i zwracała go nawet przy kryciu 0,06 — kontrast wychodził wtedy
    // 1 : 1 i kontrola zgłaszała zdrowe napisy.
    const podSvg = el => {
      // Porównanie we WSPÓŁRZĘDNYCH EKRANU, nie w jednostkach użytkownika:
      // tekst i prostokąt pod nim bywają w różnych grupach z własnymi
      // transformacjami, a wtedy getBBox() obu daje liczby nieporównywalne.
      const r = el.getBoundingClientRect();
      if (!r.width && !r.height) return null;
      const px = r.left + Math.min(2, r.width / 2), py = r.top + r.height / 2;
      const svg = el.ownerSVGElement;
      // tylko prostokąty: w tych rysunkach podłożem jest apla, a nie ikona czy
      // krzywa, która akurat przechodzi pod napisem
      const poprzedzajace = [...svg.querySelectorAll('rect')]
        .filter(s2 => el.compareDocumentPosition(s2) & Node.DOCUMENT_POSITION_PRECEDING);
      const warstwy = [];
      poprzedzajace.forEach(s2 => {
        const b2 = s2.getBoundingClientRect();
        if (!(px >= b2.left && px <= b2.right && py >= b2.top && py <= b2.bottom)) return;
        // podłoże musi mieścić cały napis, nie tylko jego początek
        if (b2.right < r.right - 0.5 || b2.bottom < r.bottom - 0.5
            || b2.left > r.left + 0.5 || b2.top > r.top + 0.5) return;
        const st = getComputedStyle(s2);
        const f = st.fill;
        if (!f || f === 'none') return;
        // apla wypełniona gradientem albo wzorem nie ma jednej barwy — wtedy nie
        // udajemy pomiaru i nie zjeżdżamy na tło strony, tylko mówimy „nie wiem”
        if (/^url\(/.test(f)) { warstwy.push({wzor: true}); return; }
        const c = rozbij(f);
        const kr = c.a * (parseFloat(st.opacity) || 1)
                       * (st.fillOpacity === '' ? 1 : (parseFloat(st.fillOpacity) || 1));
        if (kr <= 0) return;
        warstwy.push({r: c.r, g: c.g, b: c.b, a: kr});
      });
      if (!warstwy.length) return null;
      // Składamy od spodu do wierzchu. Apla wzorzysta (gradient) czyni podłoże
      // nieznanym, ale warstwa kryjąca narysowana NAD nią to nieznane zasłania —
      // dlatego nie przerywamy na pierwszym wzorze, tylko idziemy dalej.
      let out = null, nieznane = false;
      warstwy.forEach(c => {
        if (c.wzor) { out = null; nieznane = true; return; }
        if (c.a >= 1) { out = {r: c.r, g: c.g, b: c.b, a: 1}; nieznane = false; return; }
        if (!out) { out = {...c}; return; }
        out = {r: c.r*c.a + out.r*(1-c.a), g: c.g*c.a + out.g*(1-c.a),
               b: c.b*c.a + out.b*(1-c.a), a: out.a + c.a*(1 - out.a)};
      });
      if (nieznane) return 'wzor';
      if (!out) return null;
      if (out.a < 1) return {czesciowe: out};   // resztę dokłada tło rysunku
      return `rgb(${Math.round(out.r)}, ${Math.round(out.g)}, ${Math.round(out.b)})`;
    };

    let pod = wSvg ? podSvg(el) : null;
    if (pod && pod.czesciowe) {
      // apla półprzezroczysta nad tłem rysunku — składamy jedno z drugim
      const spod = rozbij(tla(el.ownerSVGElement.parentElement || el)[0]);
      const c = pod.czesciowe;
      pod = `rgb(${Math.round(c.r*c.a + spod.r*(1-c.a))}, ${Math.round(c.g*c.a + spod.g*(1-c.a))}, `
          + `${Math.round(c.b*c.a + spod.b*(1-c.a))})`;
    }
    if (pod === 'wzor') {
      niepoliczalne.push({t: el.textContent.trim().slice(0,38), powod: 'apla gradientowa pod napisem'});
      return;
    }
    const podklady = wSvg ? (pod ? [pod] : tla(el.ownerSVGElement.parentElement || el)) : tla(el);
    // W rysunku skalowanym font-size jest w jednostkach użytkownika: 6,6 w viewBoksie
    // rozciągniętym na 1000 px daje na ekranie kilkanaście pikseli. Próg 1.4.3 zależy
    // od wielkości WIDZIANEJ, więc przeliczamy przez macierz rysunku.
    let px = parseFloat(s.fontSize);
    if (wSvg && el.getScreenCTM) {
      const m = el.getScreenCTM();
      if (m) px *= Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
    }
    const w = +s.fontWeight;
    const prog = (px >= 24 || (px >= 18.66 && w >= 700)) ? 3 : 4.5;
    let k = Infinity, podklad = podklady[0];
    podklady.forEach(p2 => { const x = kon(kolor, p2); if (x < k) { k = x; podklad = p2; } });
    if (k < prog) slabe.push({t: el.textContent.trim().slice(0,38), k, prog, px: +px.toFixed(1),
                              kolor, tlo: podklad, svg: wSvg});
  });

  const cele = [...document.querySelectorAll('a[href],button,input,select,textarea')]
    // 2.5.5 nie obejmuje odnośnika osadzonego w zdaniu ani pola ukrytego wizualnie
    .filter(el => !wyjety(el) && !wRysunku(el) && !el.disabled
                  && el.getAttribute('data-pole-inline') !== 'true'
                  && !ukrytyWizualnie(el))
    .map(el => ({t: (el.textContent||'').trim().slice(0,26),
                 h: Math.round(el.getBoundingClientRect().height)}))
    .filter(x => x.h > 0 && x.h < 44);

  return { vw, arkuszDruku, niepoliczalnych: niepoliczalne.length, wRysunkach,
           przewijaBok: boki > 1 ? boki : 0, przycietych: przyciete.length,
           przyciete: przyciete.slice(0,5), slabych: slabe.length,
           slabe: slabe.sort((a,b)=>a.k-b.k).slice(0, +(document.documentElement.getAttribute('data-ile')||5)),
           celowPonizej44: cele.length, cele: cele.slice(0,5) };
};

(async () => {
  let pliki = process.argv.slice(2);
  if (!pliki.length) {
    // Kontrola musi działać w obu układach: w katalogu roboczym (rozdzial/plik.html)
    // i w gotowym wydaniu (NN-tom/dokumentacja/plik.html). Dlatego schodzi w głąb
    // zamiast zakładać jeden poziom zagnieżdżenia — inaczej u odbiorcy pakietu
    // znajduje zero dokumentów i milczy, co wygląda jak wynik pozytywny.
    const korzen = fs.existsSync(path.join(__dirname, '..', '00-czytaj-to-najpierw'))
      ? path.join(__dirname, '..')       // uruchomiona z 99-kontrola/ w wydaniu
      : __dirname;
    const POMIJANE = new Set(['zrodla', 'node_modules', 'out', 'podglad',
                              '__pycache__', '99-kontrola']);
    const zbierz = (kat, glebokosc = 0) => {
      if (glebokosc > 3) return [];
      return fs.readdirSync(kat, { withFileTypes: true }).flatMap(w => {
        const pelna = path.join(kat, w.name);
        if (w.isDirectory()) return POMIJANE.has(w.name) ? [] : zbierz(pelna, glebokosc + 1);
        return w.name.endsWith('.html') && glebokosc > 0 ? [pelna] : [];
      });
    };
    pliki = zbierz(korzen);
    // Teka prezentacyjna leży piętro wyżej niż rozdziały, a podlega tym samym progom.
    // W wydaniu jest już w tomie zerowym — dokładamy ją tylko w katalogu roboczym,
    // inaczej ten sam dokument liczyłby się dwa razy.
    if (korzen === __dirname) {
      const teka = path.join(korzen, '..', 'teka-projektowa-ekancelaria.html');
      if (fs.existsSync(teka)) pliki.push(teka);
    }
  }
  const b = await chromium.launch();
  // kroje z sieci nie są w tym środowisku osiągalne i tylko blokują wczytanie;
  // dokumenty deklarują zapasowe rodziny, więc pomiar wykonujemy na nich
  const konteksty = {};
  for (const w of SZER) {
    const c = await b.newContext({ viewport: { width: w, height: 1000 } });
    await c.route('**', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
    konteksty[w] = { ctx: c, page: await c.newPage() };
  }
  let bledow = 0;
  for (const plik of pliki) {
    const wiersze = [];
    for (const w of SZER) {
      const p = konteksty[w].page;
      await p.goto('file://' + path.resolve(plik), { waitUntil: 'load' });
      await p.waitForTimeout(120);
      wiersze.push(await p.evaluate(KONTROLA));
    }
    const suma = wiersze.reduce((a, x) => ({
      bok: a.bok + x.przewijaBok, przyc: a.przyc + x.przycietych,
      slabe: a.slabe + x.slabych, cele: a.cele + x.celowPonizej44,
      niepol: a.niepol + (x.niepoliczalnych || 0),
      rys: a.rys + (x.wRysunkach || 0)}), {bok:0,przyc:0,slabe:0,cele:0,niepol:0,rys:0});
    const zle = suma.bok || suma.przyc || suma.slabe || suma.cele;
    if (zle) bledow++;
    const nazwa = path.relative(__dirname, plik);
    console.log(`${zle ? '✗' : '✓'} ${nazwa.padEnd(46)} bok ${String(suma.bok).padStart(4)} · przycięć ${String(suma.przyc).padStart(3)} · kontrast ${String(suma.slabe).padStart(3)} · cele<44 ${String(suma.cele).padStart(3)}`
      + (suma.niepol ? ` · niepoliczalnych ${suma.niepol / SZER.length}` : '')
      + (suma.rys ? ` · w rysunkach ${suma.rys / SZER.length}` : ''));
    if (zle) {
      const w = wiersze.find(x => x.slabych || x.przycietych || x.celowPonizej44 || x.przewijaBok);
      w.slabe.slice(0,3).forEach(x => console.log(`    kontrast ${x.k}/${x.prog} ${JSON.stringify(x.t)} ${x.kolor} na ${x.tlo}${x.svg?' [svg]':''}`));
      w.przyciete.slice(0,3).forEach(x => console.log(`    przycięcie ${x.tag}.${x.cls} ${x.sw}>${x.cw}`));
      w.cele.slice(0,3).forEach(x => console.log(`    cel ${x.h}px ${JSON.stringify(x.t)}`));
    }
  }
  await b.close();
  console.log(`\n${pliki.length} dokumentów, ${bledow} z uwagami`);
  // Linia w umówionej postaci, żeby kontrola scalenia nie musiała zgadywać,
  // która linia wyjścia jest podsumowaniem.
  console.log(`PODSUMOWANIE: ${pliki.length} dokumentów, ${bledow} z uwagami`);
  process.exit(bledow ? 1 : 0);
})();
