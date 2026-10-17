/* Rasteryzacja kart do PNG — po jednym pliku na kartę. */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const D = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'karty.json'), 'utf8'));
(async () => {
  const wyj = path.resolve(__dirname, 'pliki');
  fs.mkdirSync(wyj, { recursive: true });
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const p = await c.newPage();
  await p.goto('file://' + path.resolve(__dirname, 'zrodla', 'podglad-kart.html'), { waitUntil: 'load' });
  await p.waitForTimeout(1500);

  // Kontrola wytwarzania: jeśli krój się nie wczytał, plik wyszedłby z zapasowym pismem
  // i nikt by tego nie zauważył aż do publikacji. Sprawdzamy to tak samo, jak
  // w rozdziale 3.2 wykryliśmy niewczytaną wagę 600.
  const kroje = await p.evaluate(async () => {
    await document.fonts.ready;
    // document.fonts.check bywa prawdziwe także wtedy, gdy arkusz krojów w ogóle
    // się nie wczytał — dlatego porównujemy szerokość napisu w kroju docelowym
    // z tym samym napisem w kroju zapasowym. Równe szerokości znaczą, że krój
    // nie działa i przeglądarka rysuje zapasem.
    const zmierz = (rodzina, zapas) => {
      const c = document.createElement('canvas').getContext('2d');
      const probka = 'Handgloves 0123456789 ĄĆĘŁŃÓŚŹŻ';
      c.font = `600 64px ${zapas}`;
      const a = c.measureText(probka).width;
      c.font = `600 64px "${rodzina}", ${zapas}`;
      const b2 = c.measureText(probka).width;
      return Math.abs(a - b2) > 0.5;
    };
    return {
      display: zmierz('Cormorant Garamond', 'serif'),
      ui: zmierz('Plus Jakarta Sans', 'sans-serif'),
      mono: zmierz('JetBrains Mono', 'monospace'),
    };
  });
  const brak = Object.entries(kroje).filter(([, ok]) => !ok).map(([k]) => k);
  if (brak.length) {
    console.error('PRZERWANO: nie wczytano krojów: ' + brak.join(', '));
    console.error('Karty wyszłyby z pismem zapasowym. Sprawdź dostęp do arkusza krojów.');
    await b.close();
    process.exit(1);
  }
  const karty = await p.locator('.karta').all();
  for (let i = 0; i < karty.length; i++) {
    const nazwa = `karta-${String(i + 1).padStart(2, '0')}-${D.karty[i].rodzaj}.png`;
    await karty[i].screenshot({ path: path.join(wyj, nazwa) });
    console.log(nazwa);
  }
  await b.close();
})();
