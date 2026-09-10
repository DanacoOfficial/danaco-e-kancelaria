/* Audyt paska nawigacji e-kancelaria.app — przemiatanie szerokości.
   node nawigacja/audyt-nawigacji.js  →  nawigacja/ustalenia.json  */
const { chromium } = require('playwright');
const fs = require('fs');

const SZEROKOSCI = [360, 414, 768, 1024, 1180, 1280, 1366, 1440, 1536, 1600, 1728, 1800, 1920];
const ADRES = 'https://e-kancelaria.app/';

const POMIAR = () => {
  const vw = document.documentElement.clientWidth;
  const nav = document.querySelector('nav');
  const el = nav ? [...nav.querySelectorAll('a,button')] : [];
  const poz = el.map(e => {
    const b = e.getBoundingClientRect();
    return { etykieta: (e.textContent || '').trim().slice(0, 24) || '(znak)',
             adres: e.getAttribute('href') || null,
             x: Math.round(b.left), r: Math.round(b.right),
             y: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height) };
  }).filter(p => p.h > 0 && p.w > 0);

  const rzedy = [...new Set(poz.map(p => p.y))].sort((a, b) => a - b);
  const stopka = document.querySelector('footer');
  const linki = stopka ? [...stopka.querySelectorAll('a')] : [];
  const widoczne = linki.filter(a => { const b = a.getBoundingClientRect(); return b.width > 0 && b.height > 0; });

  const male = poz.filter(p => p.h < 44);

  return {
    vw,
    scrollW: document.documentElement.scrollWidth,
    przewijaBok: document.documentElement.scrollWidth > vw + 1,
    nadmiar: Math.max(0, document.documentElement.scrollWidth - vw),
    pozycji: poz.length,
    rzedow: rzedy.length,
    prawaKrawedz: poz.length ? Math.max(...poz.map(p => p.r)) : null,
    wystajePozaOkno: poz.length ? Math.max(...poz.map(p => p.r)) - vw : null,
    ponizej44: male.length,
    ponizej44_etykiety: male.map(p => p.etykieta + ' ' + p.h + 'px'),
    stopkaWDom: linki.length,
    stopkaWidocznych: widoczne.length,
    stopkaUnikalnych: new Set(widoczne.map(a => a.getAttribute('href'))).size,
    pozycje: poz,
  };
};

(async () => {
  const b = await chromium.launch({
    proxy: { server: process.env.HTTPS_PROXY || process.env.HTTP_PROXY || '' },
    args: ['--ignore-certificate-errors','--disable-http2','--disable-quic','--disable-features=UseChromeOSDirectVideoDecoder'] });
  const wyniki = [];
  for (const w of SZEROKOSCI) {
    const ctx = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
    const p = await ctx.newPage();
    await p.goto(ADRES, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await p.waitForTimeout(600);
    wyniki.push(await p.evaluate(POMIAR));
    await ctx.close();
    process.stderr.write(w + ' ');
  }
  await b.close();
  fs.writeFileSync(__dirname + '/ustalenia.json', JSON.stringify({ adres: ADRES, data: new Date().toISOString(), pomiary: wyniki }, null, 1));
  console.log('\ngotowe');
})();
