/* Czy podgląd naprawdę się renderuje — bez tego kontrola bada pustą stronę. */
const { chromium } = require('playwright'); const path = require('path');
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1200, height: 900 } });
  await c.route('**', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  const p = await c.newPage();
  const bledy = [];
  p.on('pageerror', e => bledy.push(String(e).slice(0, 120)));
  p.on('console', m => { if (m.type() === 'error') bledy.push('konsola: ' + m.text().slice(0, 120)); });
  await p.goto('file://' + path.resolve(process.argv[2]), { waitUntil: 'load' });
  await p.waitForTimeout(900);
  const stan = await p.evaluate(() => {
    const k = document.getElementById('korzen');
    return {korzenIstnieje: !!k, dzieci: k ? k.children.length : 0,
            przyciskow: document.querySelectorAll('button').length,
            tekstu: document.body.innerText.length};
  });
  console.log(JSON.stringify({...stan, bledow: bledy.length, bledy: bledy.slice(0,4)}, null, 1));
  await b.close();
})();
