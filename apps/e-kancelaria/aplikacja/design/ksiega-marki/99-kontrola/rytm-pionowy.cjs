/* Rytm pionowy: pomiar, nie deklaracja.
   Rozdział 3.4 podawał moduł 4 px i rytm 24 px, ale nigdy nie sprawdzał,
   czy dokumenty tego pakietu naprawdę się do niego stosują. Ta kontrola mierzy
   wysokość wiersza i marginesy pionowe każdego bloku tekstu i liczy, ile z nich
   ląduje na module.

   node siatka/zmierz.cjs [ścieżka.html ...]   (bez argumentów: cały pakiet) */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');

const MODUL = 4;        // jednostka skali odstępów
const RYTM = 24;        // wiersz tekstu podstawowego: 16 px x 1,5
const SZEROKOSC = 1440;

const POMIAR = ({MODUL, RYTM}) => {
  const bliskie = (v, k) => {
    const r = Math.abs(v) % k;
    return r < 0.51 || k - r < 0.51;      // 0,5 px na zaokrąglenie przeglądarki
  };
  const BLOKI = 'p,li,h1,h2,h3,h4,h5,h6,dt,dd,td,th,figcaption,blockquote';
  // Arkusz do druku ma własny rytm — milimetry i punkty typograficzne, nie moduł
  // ekranowy. Deklaracja stoi w dokumencie (data-arkusz), nie w kontroli.
  const arkusz = document.documentElement.getAttribute('data-arkusz');
  const wynik = {blokow: 0, wierszNaModule: 0, marginesNaModule: 0,
                 wierszNaRytmie: 0, arkuszDruku: !!arkusz, odstajace: []};
  if (arkusz) return wynik;
  document.querySelectorAll(BLOKI).forEach(el => {
    if (!el.textContent.trim()) return;
    if (el.closest('[data-kontrola="rysunek"],[data-kontrola="okaz-niezgodny"]')) return;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden') return;
    const wiersz = parseFloat(s.lineHeight);
    if (!isFinite(wiersz)) return;
    const gora = parseFloat(s.marginBlockStart) || 0;
    const dol = parseFloat(s.marginBlockEnd) || 0;
    wynik.blokow++;
    const wOk = bliskie(wiersz, MODUL);
    const mOk = bliskie(gora, MODUL) && bliskie(dol, MODUL);
    if (wOk) wynik.wierszNaModule++;
    if (mOk) wynik.marginesNaModule++;
    if (bliskie(wiersz, RYTM)) wynik.wierszNaRytmie++;
    if ((!wOk || !mOk) && wynik.odstajace.length < 6)
      wynik.odstajace.push({tag: el.tagName.toLowerCase(),
        kls: String(el.className || '').slice(0, 26),
        wiersz: +wiersz.toFixed(2), gora: +gora.toFixed(2), dol: +dol.toFixed(2),
        t: el.textContent.trim().slice(0, 26)});
  });
  return wynik;
};

(async () => {
  let pliki = process.argv.slice(2);
  if (!pliki.length) {
    // Trzy układy: katalog rozdziału, katalog roboczy i gotowe wydanie (99-kontrola).
    // Kontrola, która u odbiorcy nie znajduje dokumentów, milczy tak samo jak ta,
    // która wszystko przepuściła.
    const wydanie = path.join(__dirname, '..', '00-czytaj-to-najpierw');
    const kat = fs.existsSync(wydanie) ? path.join(__dirname, '..')
              : (__dirname.endsWith('siatka') ? path.join(__dirname, '..') : __dirname);
    const POMIJANE = new Set(['zrodla', 'node_modules', 'out', 'podglad',
                              '__pycache__', '99-kontrola']);
    const zbierz = (k, g = 0) => g > 3 ? [] :
      fs.readdirSync(k, {withFileTypes: true}).flatMap(w => {
        const p = path.join(k, w.name);
        if (w.isDirectory()) return POMIJANE.has(w.name) ? [] : zbierz(p, g + 1);
        return w.name.endsWith('.html') && g > 0 ? [p] : [];
      });
    pliki = zbierz(kat);
  }
  const b = await chromium.launch();
  const c = await b.newContext({viewport: {width: SZEROKOSC, height: 1000}});
  await c.route('**', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  const p = await c.newPage();
  const suma = {blokow: 0, wierszNaModule: 0, marginesNaModule: 0, wierszNaRytmie: 0};
  const raport = [];
  for (const plik of pliki) {
    await p.goto('file://' + path.resolve(plik), {waitUntil: 'load'});
    await p.waitForTimeout(90);
    const w = await p.evaluate(POMIAR, {MODUL, RYTM});
    for (const k of Object.keys(suma)) suma[k] += w[k];
    raport.push({plik: path.relative(process.cwd(), plik), ...w});
  }
  await b.close();
  const pr = (a, b2) => b2 ? (a / b2 * 100).toFixed(1).replace('.', ',') : '—';
  console.log(`rytm pionowy: ${raport.length} dokumentów, ${suma.blokow} bloków tekstu`);
  console.log(`  wysokość wiersza na module ${MODUL} px: ${suma.wierszNaModule} (${pr(suma.wierszNaModule, suma.blokow)} %)`);
  console.log(`  marginesy pionowe na module:            ${suma.marginesNaModule} (${pr(suma.marginesNaModule, suma.blokow)} %)`);
  console.log(`  wiersz równy rytmowi ${RYTM} px:            ${suma.wierszNaRytmie} (${pr(suma.wierszNaRytmie, suma.blokow)} %)`);
  const najgorsze = raport.filter(r => r.blokow)
    .sort((a, b2) => (a.wierszNaModule / a.blokow) - (b2.wierszNaModule / b2.blokow)).slice(0, 5);
  console.log('\nnajdalej od modułu:');
  najgorsze.forEach(r => {
    console.log(`  ${r.plik} — ${pr(r.wierszNaModule, r.blokow)} % z ${r.blokow} bloków`);
    r.odstajace.slice(0, 2).forEach(o =>
      console.log(`      ${o.tag}${o.kls ? '.' + o.kls : ''} wiersz ${o.wiersz} · margines ${o.gora}/${o.dol} — „${o.t}”`));
  });
  fs.writeFileSync(path.join(process.env.EK_WYNIK || __dirname, 'rytm.json'),
    JSON.stringify({modul: MODUL, rytm: RYTM, szerokosc: SZEROKOSC, suma, dokumenty: raport}, null, 1));
  console.log('\nzapisano rytm.json w ' + (process.env.EK_WYNIK || __dirname));
  console.log(`PODSUMOWANIE: ${raport.length} dokumentów, `
    + `${pr(suma.wierszNaModule, suma.blokow)} % wierszy na module ${MODUL} px`);
})();
