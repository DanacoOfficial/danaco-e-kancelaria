/* Znak do podpisu poczty: PNG w podwójnej rozdzielczości.
   Poczta nie renderuje SVG w liczącej się części programów, więc znak idzie jako raster. */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SZER = 148;                 // szerokość wyświetlana
(async () => {
  const wyj = path.resolve(__dirname, 'pliki');
  fs.mkdirSync(wyj, { recursive: true });
  const b = await chromium.launch();
  for (const [wariant, tlo] of [['jasne', '#FFFFFF'], ['ciemne', '#0C1F14']]) {
    const svg = fs.readFileSync(
      path.resolve(__dirname, '../poziomy/pliki/ek-znak-poziomy-' + wariant + '.svg'), 'utf8')
      .replace(/\swidth="\d+"\sheight="\d+"/, '');
    const wys = Math.round(SZER * 64 / 365.67);
    const c = await b.newContext({ viewport: { width: SZER * 2, height: wys * 2 },
                                   deviceScaleFactor: 1 });
    const p = await c.newPage();
    await p.setContent(`<style>html,body{margin:0;background:${tlo}}
      svg{display:block;width:${SZER * 2}px;height:${wys * 2}px}</style>${svg}`);
    await p.screenshot({ path: path.join(wyj, `ek-podpis-${wariant}-2x.png`) });
    await c.close();
    console.log(`ek-podpis-${wariant}-2x.png · ${SZER * 2} × ${wys * 2} px (wyświetlany ${SZER} × ${wys})`);
  }
  await b.close();
})();
