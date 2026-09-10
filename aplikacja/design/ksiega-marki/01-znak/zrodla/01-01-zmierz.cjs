/* Pomiar geometrii znaku — getBBox na realnych ścieżkach, nie szacunek z rysunku. */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const svg = fs.readFileSync(path.resolve(__dirname, '../znak-bez-kafla-jasne.svg'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext()).newPage();
  await p.setContent(`<!doctype html><body style="margin:0">${svg}</body>`);
  const wynik = await p.evaluate(() => {
    const s = document.querySelector('svg');
    const [vx, vy, vw, vh] = s.getAttribute('viewBox').split(/\s+/).map(Number);
    const p3 = [...s.querySelectorAll('path')];
    const opis = ['rama', 'litera-e', 'litera-k'];
    const bb = p3.map((el, i) => {
      const r = el.getBBox();
      const t = el.getAttribute('transform');
      const m = t ? t.match(/translate\(([-\d.]+),([-\d.]+)\)/) : null;
      const dx = m ? +m[1] : 0, dy = m ? +m[2] : 0;
      const sw = parseFloat(getComputedStyle(el).strokeWidth) || 0;
      return {co: opis[i], x: +(r.x + dx).toFixed(2), y: +(r.y + dy).toFixed(2),
              w: +r.width.toFixed(2), h: +r.height.toFixed(2), obrys: sw};
    });
    return {viewBox: {x: vx, y: vy, w: vw, h: vh}, elementy: bb};
  });
  await b.close();
  fs.writeFileSync(path.resolve(__dirname, 'geometria.json'), JSON.stringify(wynik, null, 1));
  console.log(JSON.stringify(wynik, null, 1));
})();
