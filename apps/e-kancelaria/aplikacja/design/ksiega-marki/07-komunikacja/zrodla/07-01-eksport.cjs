/* Eksport kreacji do plików gotowych do wysyłki.

   Poprzednia wersja robiła zrzuty przy deviceScaleFactor 2 i nazywała je formatem
   sieci reklamowej — plik „300x250” miał w rzeczywistości 600 x 500 px. Wygląda
   dobrze na ekranie i zostaje odrzucony przez każdą sieć, bo one sprawdzają
   piksele, nie intencję.

   Teraz powstają dwa komplety:
     · 1x — dokładny format sieci, to jest plik do wysyłki,
     · 2x — ten sam kadr w podwójnej gęstości, do podglądu i do prezentacji,
       z sufiksem -2x w nazwie, żeby nikt go nie wysłał przez pomyłkę.
       Sufiks bez znaku @: składanie wydania normalizuje nazwy plików i znak @
       z nich wypadał, zostawiając nieczytelne „160x6002x.png”.
*/
(async () => {
  const { chromium } = require('playwright');
  const fs = require('fs'), path = require('path');
  const KAT = '/home/claude/ek/roboczy/kreacje/out/';
  // Arkusze i gęstość można ograniczyć z wiersza poleceń — cały komplet nie mieści
  // się w limicie czasu jednego wywołania, a eksport musi dać się wznowić.
  const ARG = process.argv.slice(2);
  const WSZYSTKIE = ['nakaz-ciemne', 'nakaz-jasne', 'windykacja-ciemne', 'windykacja-jasne', 'praca-ciemne', 'praca-jasne'];
  const ARKUSZE = ARG.filter(a => WSZYSTKIE.includes(a)).length
    ? ARG.filter(a => WSZYSTKIE.includes(a)) : WSZYSTKIE;
  const GESTOSCI = ARG.includes('--1x') ? [1] : ARG.includes('--2x') ? [2] : [1, 2];
  const LIMIT = 150 * 1024;            // granica wagi pliku w sieciach displayowych

  const b = await chromium.launch();
  const raport = [];
  for (const gestosc of GESTOSCI) {
    const p = await b.newPage({viewport: {width: 1400, height: 1200}, deviceScaleFactor: gestosc});
    for (const a of ARKUSZE) {
      // kroje z sieci są w tym środowisku nieosiągalne i tylko przedłużają wczytanie
      await p.route('**', r => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
      await p.goto('file://' + KAT + 'arkusz-' + a + '.html', {waitUntil: 'load'});
      await p.waitForTimeout(400);
      if (gestosc === 1) {
        const r = await p.evaluate(() => [...document.querySelectorAll('.k')].map(k => {
          const et = k.parentNode.querySelector('.etyk').textContent;
          const obc = [...k.querySelectorAll('.nag,.pod,.btn,.licznik')]
            .some(e => e.scrollWidth > e.clientWidth + 1);
          const prz = k.scrollHeight > k.clientHeight + 1 || k.scrollWidth > k.clientWidth + 1;
          return et + ':' + k.dataset.mnoznik + (obc ? ' OBCIECIE' : '') + (prz ? ' PRZEPELNIENIE' : '');
        }));
        console.log(a, r.join(' | '));
      }
      for (const el of await p.$$('.k')) {
        const et = await p.evaluate(e => e.parentNode.querySelector('.etyk').textContent, el);
        const nazwa = a + '-' + et + (gestosc === 2 ? '-2x' : '') + '.png';
        await el.screenshot({path: KAT + nazwa});
        raport.push({nazwa, gestosc, format: et, bajtow: fs.statSync(KAT + nazwa).size});
      }
    }
    await p.close();
  }
  await b.close();

  const ciezkie = raport.filter(r => r.gestosc === 1 && r.bajtow > LIMIT);
  const plikRaportu = KAT + '../eksport.json';
  let poprzednie = [];
  try { poprzednie = JSON.parse(fs.readFileSync(plikRaportu, 'utf8')).pliki || []; } catch (e) {}
  const scalone = [...poprzednie.filter(s => !raport.some(r => r.nazwa === s.nazwa)), ...raport];
  fs.writeFileSync(plikRaportu, JSON.stringify({
    limit_bajtow: LIMIT, plikow: scalone.length,
    jedynka: scalone.filter(r => r.gestosc === 1).length,
    dwojka: scalone.filter(r => r.gestosc === 2).length,
    ponad_limit: scalone.filter(r => r.gestosc === 1 && r.bajtow > LIMIT),
    pliki: scalone,
  }, null, 1));
  console.log(`\nwytworzono ${raport.length} plików: `
    + `${raport.filter(r => r.gestosc === 1).length} w formacie sieci, `
    + `${raport.filter(r => r.gestosc === 2).length} w podwójnej gęstości`);
  const jedynki = raport.filter(r => r.gestosc === 1).map(r => r.bajtow);
  if (jedynki.length) {
    console.log(`  najcięższy plik 1x: ${Math.max(...jedynki)} B przy limicie ${LIMIT} B`);
  }
  if (ciezkie.length) {
    console.log(`  ✗ ponad limit: ${ciezkie.map(r => r.nazwa).join(', ')}`);
  }
  process.exit(ciezkie.length ? 1 : 0);
})();
