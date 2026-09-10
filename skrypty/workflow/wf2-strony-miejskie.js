export const meta = {
  name: 'wf2-strony-miejskie',
  description: 'Huby tematów i pełne przepisanie 105 stron miasto×temat na treść lokalną ze źródeł, bramka podobieństwa ≤10%',
  phases: [
    { title: 'Szablon i treści', detail: '1 programista + 3 autorów treści' },
    { title: 'Weryfikacja', detail: 'bramka podobieństwa i faktów' },
  ],
}

const APP = '/srv/danaco/e-kancelaria/aplikacja'
const DOK = '/srv/danaco/e-kancelaria/dokumentacja/audyt-seo-20260910'
const WSP = `Pracujesz w repozytorium ${APP} (Next.js 16 App Router — przeczytaj AGENTS.md; dokumentacja wersji w node_modules/next/dist/docs/), gałąź robocza zmiana/dokonczenie-prac-20260910 jest już wybrana.
Kontekst: ${DOK}/11-plan-dokonczenia-prac.md (N-3, N-11 i sekcja „Zasada budowy treści prawnych” — wiążąca), ${DOK}/04-agent3-seo-on-page.md (O-06: podobieństwo szablonu), ${DOK}/surowe/konfiguracja-dok/twierdzenia-prawne-tresci-miejskich-20260904.md (zweryfikowane twierdzenia prawne treści miejskich).
ZASADY TWARDE:
- Nie commitujesz, nie uruchamiasz \`npm run build\` ani serwera (robi to orkiestrator). Kontrola typów wyłącznie \`npx tsc --noEmit --incremental false\`.
- Nie dotykasz produkcji (serwis/, /etc, nginx, systemd). Nie tworzysz kopii plików (*.bak, *.przed-*).
- Edytujesz WYŁĄCZNIE pliki swojego zakresu. Kontrakt danych src/data/tresci-miejskie/typ.ts ma ustalony kształt — nie zmieniaj typów.
- Baza Danaco LEX przez most POST http://127.0.0.1:3200/<czynnosc> (orzecznictwo, orzeczenie_pelne, szukaj, artykul; kształt ładunków — src/lib/przepisy.ts, src/lib/repozytorium-lex.ts). Semafor 4 współdzielony z produkcją: jedno żądanie naraz, ≥1 s przerwy, przy 503 czekaj 10 s. Repozytorium instytucji (sądy, wydziały, adresy): src/lib/instytucje.ts i jego most.
- TREŚĆ: fakty wyłącznie z danych i źródeł: właściwość i dane sądów z repozytorium instytucji, orzeczenia sądów z danego miasta/okręgu z bazy LEX (DOSŁOWNE fragmenty z sygnaturą, datą, sądem, URL), przepisy (tekst z bazy), opłaty i terminy wyłącznie z ustawy (z podaniem przepisu). Materiał źródłowy przeważa, nasz tekst tylko porządkuje i łączy. Żadnych wymyślonych liczb, statystyk, nazw, adresów, opinii. Publikacje kancelarii nie są źródłem.
- TWARDA REGUŁA OPERATORA: w treści <main> żadna para stron tego samego tematu nie może dzielić więcej niż 10% ciągów 5-wyrazowych (definicja: funkcje tekst_main/ciagi w /srv/danaco/e-kancelaria/skrypty/podobienstwo-tresci.py; miara dla strony A = max po B |S(A)∩S(B)|/|S(A)|). Stałe elementy szablonu w <main> liczą się do tej miary.`

const RAPORT = { type: 'object', properties: {
  zmienione_pliki: { type: 'array', items: { type: 'string' } },
  wykonane: { type: 'string' }, niewykonane: { type: 'string' }, tsc: { type: 'string' },
  podobienstwo_max: { type: 'number', description: 'najwyższa miara w obrębie Twoich tematów, liczona na danych' } },
  required: ['zmienione_pliki', 'wykonane', 'niewykonane', 'tsc'] }

const AUTOR = (tematy) => `ZAKRES: WYŁĄCZNIE pliki danych ${tematy.map(t => `src/data/tresci-miejskie/${t}.ts`).join(', ')} (kształt: src/data/tresci-miejskie/typ.ts; miasta: src/data/cities.ts i cityProfiles.ts — 15 miast).
Napisz od nowa treść dla każdej pary temat×miasto (${tematy.join(', ')} × 15 miast = ${tematy.length * 15} stron). Każda strona 700–1200 słów, z czego większość to materiał źródłowy: (1) właściwy sąd pierwszej i drugiej instancji dla tego miasta i tego rodzaju sprawy, wydział, adres i dane kontaktowe z repozytorium instytucji; (2) 2–4 orzeczenia sądów z tego miasta lub okręgu w tej kategorii spraw z bazy LEX — dosłowne fragmenty uzasadnień z podpisem (jeśli dla danego sądu brak orzeczeń w bazie — orzeczenia sądu apelacyjnego tego okręgu, a przy braku — SN, zaznaczając to w podpisie); (3) przepisy właściwe dla sprawy (odnośniki do /przepisy/... tylko dla artykułów z listy jawnej); (4) opłaty i terminy z ustawy z przywołaniem przepisu — napisane za każdym razem innymi słowami i w innym układzie; (5) FAQ lokalne tylko z odpowiedziami opartymi na źródłach. Tytuł ≤ 60 znaków (szablon dokleja „ | e-kancelaria.app”), opis 120–155 znaków, H1 unikalne. Każda strona inna w budowie zdań i kolejności sekcji tam, gdzie to naturalne.
Kontrola własna przed zakończeniem: policz miarę podobieństwa na złożonym tekście każdej strony (wszystkie pola tekstowe w kolejności renderowania + stałe teksty szablonu z src/app/[topic]/[miasto]/page.tsx, jeśli je znasz) w obrębie każdego tematu — maks. ≤ 0,08 (zapas na elementy szablonu). Przepisuj, aż przejdzie. Zwróć podobienstwo_max.`

const ZADANIA = [
  { key: 'szablon-i-huby', prompt: `ZAKRES: src/app/[topic]/page.tsx (nowy), src/app/[topic]/[miasto]/page.tsx, src/data/tresci-miejskie/index.ts (tylko import istniejących plików), src/app/sitemap.ts (WYŁĄCZNIE dopisanie 7 hubów tematów w segmencie 3), komponenty pomocnicze w nowym katalogu src/components/miasta/**.
1) Huby tematów /<temat> dla 7 tematów z src/data/topics.ts: treść z danych tematu (bez tekstów modelu), lista 15 miast z odnośnikami, powiązane porady i przepisy, okruszki + BreadcrumbList, canonical, metadane; 2) strona /<temat>/<miasto>: renderuje treść z src/data/tresci-miejskie/<temat>.ts (kształt typ.ts), gdy wpis istnieje; usuń z <main> wszystkie stałe akapity szablonu powtarzane między miastami (opisy kosztów „stałe dla całej Polski”, powtarzane FAQ, powtarzane listy korzyści) — wspólne mogą zostać wyłącznie: okruszki, CTA ≤ 30 słów, zastrzeżenie ≤ 25 słów; cytaty jako <blockquote> z <cite> i linkiem; okruszki widoczne = JSON-LD (Start › Temat › Miasto, rodzic = hub tematu); jeden typ Service + Article bez dublowania; „Ostatnia aktualizacja” z pola daty w danych, nie new Date(); 3) strony bez wpisu w danych renderują dotychczasową treść (przejściowo), żeby kompilacja przechodziła podczas pracy autorów. Na końcu wypisz w raporcie DOKŁADNIE stałe teksty, które zostały w <main> szablonu (dla bramki podobieństwa).` },
  { key: 'tresci-rodzina', prompt: AUTOR(['rozwod', 'alimenty']) },
  { key: 'tresci-dlugi', prompt: AUTOR(['nakaz-zaplaty', 'windykacja']) },
  { key: 'tresci-praca-spadki-pisma', prompt: AUTOR(['prawo-pracy', 'spadki', 'pisma-procesowe']) },
]

phase('Szablon i treści')
const wyniki = await parallel(ZADANIA.map(z => () =>
  agent(`${WSP}\n\n${z.prompt}\n\nNa końcu uruchom kontrolę typów i zwróć raport.`, { label: `wf2:${z.key}`, phase: 'Szablon i treści', schema: RAPORT })
    .then(r => r ? { ...r, zadanie: z.key } : null)))

phase('Weryfikacja')
const kontrola = await agent(`${WSP}

WERYFIKATOR stron miejskich. Wyniki wykonawców (JSON niżej). ZAKRES zapisu: poprawki w src/data/tresci-miejskie/*.ts (korekta faktów i cytatów, przepisywanie fragmentów przekraczających próg) oraz raport ${DOK}/dokonczenie/wf2-weryfikacja.md.
1) Złóż tekst każdej ze 105 stron tak, jak zrenderuje go szablon (treść z danych + stałe teksty szablonu z raportu programisty i z src/app/[topic]/[miasto]/page.tsx) i policz miarę podobieństwa w obrębie tematu; każda strona > 0,10 — przepisz, aż wszystkie ≤ 0,10. Zapisz tabelę 105 wyników.
2) Fakty: 20 losowych stron — każdy sąd, adres, wydział sprawdź w repozytorium instytucji; każdy cytat — dosłowność względem pełnego tekstu z bazy (orzeczenie_pelne), sygnatura w bazie; każda opłata/termin — przepis w bazie (artykul). Błędy popraw lub usuń i rozszerz próbę o kolejne 20 stron, jeśli w pierwszej znalazłeś > 2 błędy.
3) tsc. Zwróć raport z podobienstwo_max.

WYNIKI WYKONAWCÓW:
${JSON.stringify(wyniki.filter(Boolean))}`, { label: 'wf2:weryfikator', phase: 'Weryfikacja', schema: RAPORT, effort: 'high' })

return { wykonawcy: wyniki.filter(Boolean), kontrola }
