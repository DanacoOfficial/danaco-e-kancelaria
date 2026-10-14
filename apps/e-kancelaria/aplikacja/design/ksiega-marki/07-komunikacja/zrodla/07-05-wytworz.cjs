/* Wytwarza pliki znaku do press kitu: PNG w kilku wielkościach z tego samego SVG.
   Rasteryzacja przez przeglądarkę, żeby wynik był tym samym rysunkiem, który widzi użytkownik. */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');

const ZRODLA = {
  jasne:        '../znak-bez-kafla-jasne.svg',
  ciemne:       '../znak-bez-kafla-ciemne.svg',
  'mono-czarny': '../znak-bez-kafla-mono-czarny.svg',
  'mono-bialy':  '../znak-bez-kafla-mono-bialy.svg',
};
const WIELKOSCI = [256, 512, 1024];
const TLA = { jasne: 'transparent', ciemne: 'transparent',
              'mono-czarny': 'transparent', 'mono-bialy': 'transparent' };

(async () => {
  const wyj = path.resolve(__dirname, 'pliki');
  fs.mkdirSync(wyj, { recursive: true });
  const b = await chromium.launch();
  const c = await b.newContext({ deviceScaleFactor: 1 });
  const p = await c.newPage();
  const zrobione = [];
  for (const [wariant, sciezka] of Object.entries(ZRODLA)) {
    const svg = fs.readFileSync(path.resolve(__dirname, sciezka), 'utf8');
    // Pole ochronne wchodzi do pliku, a nie do instrukcji: plik przekazywany
    // trzeciej stronie ma je nieść ze sobą, bo instrukcji nikt nie przeczyta.
    // 70,40 = szerokość znaku 50,20 + dwa razy pole ochronne 10,10 (tablica C · 01).
    const zPolem = svg.replace('viewBox="4 4 56 56"', 'viewBox="-3.20 -3.20 70.40 70.40"');
    fs.writeFileSync(path.join(wyj, `ek-znak-${wariant}.svg`), zPolem, 'utf8');
    for (const r of WIELKOSCI) {
      const bezWym = zPolem.replace(/\swidth="\d+"\sheight="\d+"/, '');
      await p.setViewportSize({ width: r, height: r });
      await p.setContent(
        `<style>html,body{margin:0;background:${TLA[wariant]}}
         svg{display:block;width:${r}px;height:${r}px}</style>${bezWym}`);
      const plik = path.join(wyj, `ek-znak-${wariant}-${r}.png`);
      await p.screenshot({ path: plik, omitBackground: true });
      zrobione.push(path.basename(plik));
    }
  }
  await b.close();
  console.log(`wytworzono ${zrobione.length} plików PNG i ${Object.keys(ZRODLA).length} SVG`);
})();
