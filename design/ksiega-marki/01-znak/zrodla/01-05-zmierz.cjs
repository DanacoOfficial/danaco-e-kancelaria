/* Pomiar geometrii logo poziomego z produkcji — getBBox na rzeczywistych ścieżkach. */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const svg = fs.readFileSync(path.resolve(__dirname, 'logo-poziomy-produkcja.svg'), 'utf8');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext()).newPage();
  await p.setContent(`<body style="margin:0">${svg}</body>`);
  const w = await p.evaluate(() => {
    const s = document.querySelector('svg');
    const el = [...s.querySelectorAll('rect,path')];
    // pomiar w układzie SVG z uwzględnieniem wszystkich przekształceń nadrzędnych
    const m0 = s.getScreenCTM().inverse();
    const opis = el.map((e, i) => {
      const r = e.getBoundingClientRect();
      const pkt = (x, y) => { const q = s.createSVGPoint(); q.x = x; q.y = y;
                              return q.matrixTransform(m0); };
      const a = pkt(r.left, r.top), b2 = pkt(r.right, r.bottom);
      const sw = parseFloat(getComputedStyle(e).strokeWidth) || 0;
      return {i, tag: e.tagName.toLowerCase(), fill: e.getAttribute('fill'),
              x: +a.x.toFixed(2), y: +a.y.toFixed(2),
              w: +(b2.x - a.x).toFixed(2), h: +(b2.y - a.y).toFixed(2), obrys: sw};
    });
    const vb = s.getAttribute('viewBox').split(/\s+/).map(Number);
    return {viewBox: vb, elementy: opis};
  });
  await b.close();
  fs.writeFileSync(path.resolve(__dirname, 'geometria.json'), JSON.stringify(w, null, 1));
  console.log(JSON.stringify(w, null, 1));
})();
