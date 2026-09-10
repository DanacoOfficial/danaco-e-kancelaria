export const meta = {
  name: 'wf1-strefa-przepisow',
  description: 'Dokończenie strefy Danaco LEX /przepisy (nurt D): strony artykułów ze źródłami, kodeksy, powiązania, weryfikacja cytatów',
  phases: [
    { title: 'Budowa i źródła', detail: '2 programistów + 2 zbieraczy źródeł' },
    { title: 'Weryfikacja', detail: 'bramka cytatów i kompilacji' },
  ],
}

const APP = '/srv/danaco/e-kancelaria/aplikacja'
const DOK = '/srv/danaco/e-kancelaria/dokumentacja/audyt-seo-20260910'
const WSP = `Pracujesz w repozytorium ${APP} (Next.js 16 App Router — przeczytaj AGENTS.md; dokumentacja wersji w node_modules/next/dist/docs/), gałąź robocza zmiana/dokonczenie-prac-20260910 jest już wybrana.
Kontekst: ${DOK}/11-plan-dokonczenia-prac.md (N-1, N-2, N-4, N-6 i sekcja „Zasada budowy treści prawnych” — wiążąca), ${DOK}/09-raport-koncowy-audyt-seo.md.
ZASADY TWARDE:
- Nie commitujesz (commity robi orkiestrator). Nie uruchamiasz \`npm run build\` ani serwera (robi to orkiestrator). Kontrola typów wyłącznie \`npx tsc --noEmit --incremental false\` (bez zapisu tsbuildinfo).
- Nie dotykasz produkcji: serwis/, /etc, nginx, systemd, usługi. Nie tworzysz kopii plików (*.bak, *.przed-*) — zakaz Operatora.
- Edytujesz WYŁĄCZNIE pliki ze swojego zakresu (niżej). Pliki kontraktów (src/data/przepisy-zrodla/typ.ts, src/data/przepisy-powiazania.ts) mają ustalony kształt — nie zmieniaj typów; wolno dopisywać dane w swoich plikach.
- Baza Danaco LEX: wyłącznie przez most POST http://127.0.0.1:3200/<czynnosc> z JSON (czynności: artykul, metryka, komentarz, orzeczenie, orzeczenie_pelne, orzecznictwo, szukaj, linia_orzecznicza, cytowane_przez; kształt ładunków — src/lib/przepisy.ts i src/lib/repozytorium-lex.ts). Most ma semafor 4 współdzielony z produkcją: jedno żądanie naraz, ≥1 s przerwy między żądaniami, przy 503 odczekaj 10 s.
- TREŚĆ PRAWNA: nie piszesz własnych interpretacji prawa. Treść merytoryczna = dosłowne fragmenty źródeł (orzeczenia z uzasadnieniami, uchwały SN, dokumenty prawodawcy) z pełnym podpisem (organ, rodzaj, sygnatura, data, URL). Wolno dodać wyłącznie neutralne zdania łączące i nagłówki. Twierdzenie bez źródła nie wchodzi. Publikacje kancelarii nie są źródłem.
- Zwięzły kod w stylu otoczenia, polskie nazwy jak w repozytorium, komentarze krótkie.`

const RAPORT = { type: 'object', properties: {
  zmienione_pliki: { type: 'array', items: { type: 'string' } },
  wykonane: { type: 'string' }, niewykonane: { type: 'string' }, tsc: { type: 'string' } },
  required: ['zmienione_pliki', 'wykonane', 'niewykonane', 'tsc'] }

const ZADANIA = [
  { key: 'strona-artykulu', prompt: `ZAKRES: src/app/przepisy/[akt]/[artykul]/** , nowe src/components/przepisy/** , dopisywanie funkcji w src/lib/przepisy.ts (bez zmiany istniejących sygnatur).
Zbuduj stronę artykułu jako pełną stronę źródłową (etapy D-5/D-6 nurtu D):
1) tekst przepisu i stan prawny (metryka); 2) sekcja „Orzecznictwo” — dane z src/data/przepisy-zrodla (pole orzecznictwo: cytaty z podpisem) jako blok cytatów <blockquote> z <cite> i linkiem; gdy dane puste — pobranie na żywo z mostu (orzecznictwo dla frazy „art. N <skrót aktu>”, maks. 5, najpierw SN) z sygnaturą i odnośnikiem do /orzeczenia/<id> jeśli istnieje trasa; 3) sekcja „Uzasadnienie prawodawcy i historia zmian” z pól prawodawca i historiaZmian; 4) „Powiązane porady i usługi” z src/data/przepisy-powiazania.ts; 5) „Przepisy sąsiednie” (poprzedni/następny z jawnej listy AKTY_PRZEPISOW i sąsiedzi numeryczni istniejący w bazie); 6) okruszki widoczne = JSON-LD BreadcrumbList; Legislation poprawne (legislationDate = data aktu, nie wejścia w życie, jeśli metryka ją ma; isPartOf; legislationLegalForce); 7) PRZEPIS UCHYLONY: gdy baza zwraca tekst/tytuł „uchylony” — baner „Przepis uchylony”, robots noindex,follow, bez CTA zamówienia, wskazanie następcy wyłącznie z pola nastepca (źródło); 8) ODPORNOŚĆ: usuń force-dynamic, ISR (revalidate 86400) z generateStaticParams dla listy jawnej; awaria mostu/timeout → odpowiedź 503 (nie notFound()) — sprawdź w dokumentacji Next 16 właściwy mechanizm (np. rzucenie błędu do error.tsx z nagłówkiem Retry-After w middleware lub route handler) i uzasadnij wybór w raporcie; notFound() tylko gdy baza jednoznacznie zwraca „brak artykułu”. 9) title: „Art. N <Kodeksu> — <tytuł artykułu z bazy>” w 60 znakach; description z tytułu artykułu. Nie dodawaj tekstów pisanych przez model.` },
  { key: 'kodeksy-i-powiazania', prompt: `ZAKRES: src/app/przepisy/page.tsx, src/app/przepisy/[akt]/page.tsx, src/data/przepisy-powiazania.ts (wypełnienie danych), src/data/przepisy-tematu.ts, src/app/porady/**/page.tsx (tylko bloki odsyłaczy do przepisów), src/data/porady.ts (tylko pola powiązań, jeśli są).
1) Hub /przepisy: pełna lista 6 kodeksów i wszystkich artykułów z listy jawnej (tytuł artykułu z bazy przez most, z pamięcią ISR), pogrupowanych; 2) strona kodeksu: pełna lista jego artykułów z listy jawnej z tytułami i odnośnikami, okruszki + BreadcrumbList; 3) przepisy-powiazania.ts: dla każdego artykułu z AKTY_PRZEPISOW lista porad (/porady/<slug>) i usług (/<temat> lub /<temat>/<miasto>) tematycznie związanych — dobór na podstawie treści porad i tematów (src/data/porady.ts, topics.ts, przepisy-tematu.ts), nie zgadywanie: artykuł trafia do porady tylko wtedy, gdy porada go przywołuje albo omawia instytucję, której dotyczy (w raporcie tabela uzasadnień); 4) poradniki → przepisy: w każdym z 15 poradników blok „Przepisy omawiane w tym poradniku” z odnośnikami do stron artykułów (tylko artykuły z listy jawnej, które porada faktycznie przywołuje); 5) przepisy-tematu.ts: usuń odsyłacze do art. 480 i 491 KPC (uchylone); dla „sprzeciw od nakazu zapłaty” ustal przepis wyłącznie z bazy LEX (tekst art. 502–505 KPC przez czynność artykul) i wpisz ten, którego treść dotyczy sprzeciwu — w raporcie zacytuj brzmienie, na którym się oparłeś; jeśli nie da się rozstrzygnąć — odsyłacz usuń.` },
  { key: 'zrodla-kc-kro-kpa', prompt: `ZAKRES: WYŁĄCZNIE pliki danych src/data/przepisy-zrodla/kodeks-cywilny.ts, kodeks-rodzinny-i-opiekunczy.ts, kodeks-postepowania-administracyjnego.ts (kształt: src/data/przepisy-zrodla/typ.ts).
Dla każdego artykułu z listy jawnej tych kodeksów (src/data/przepisy.ts) zbierz materiał źródłowy według „Zasady budowy treści prawnych”: (a) orzecznictwo — 3 do 6 najważniejszych orzeczeń do tego przepisu, pierwszeństwo: uchwały SN (także składu 7 sędziów i zasady prawne), wyroki SN, NSA/TK (dla KPA — NSA), potem sądy apelacyjne; z każdego DOSŁOWNY fragment uzasadnienia lub tezy (1–8 zdań) pobrany z bazy przez orzeczenie_pelne / orzecznictwo, z sygnaturą, datą, organem, URL (orzeczenia.ms.gov.pl, sn.pl, orzeczenia.nsa.gov.pl, trybunal.gov.pl lub /orzeczenia/<id> z bazy) i idLex; (b) prawodawca — jeśli istnieje dostępny dokument (uzasadnienie projektu nowelizacji, druk sejmowy, opinia BL/BAS dotycząca tego przepisu) — dosłowny fragment z URL (sejm.gov.pl, legislacja.gov.pl, isap.sejm.gov.pl — WebFetch załaduj przez ToolSearch); dla przepisów w brzmieniu z 1964 r. bez nowelizacji pole może pozostać puste — nie wymyślaj; (c) historiaZmian — z metryki/ISAP: data i publikator nowelizacji dotyczących tego artykułu (tylko zweryfikowane). Nie parafrazuj. Zapisuj tekst dokładnie jak w źródle (także pisownię). Zwróć w raporcie liczby: ile artykułów ma ≥3 orzeczenia, ile ma materiał prawodawcy.` },
  { key: 'zrodla-kpc-kk-kp', prompt: `ZAKRES: WYŁĄCZNIE pliki danych src/data/przepisy-zrodla/kodeks-postepowania-cywilnego.ts, kodeks-karny.ts, kodeks-pracy.ts (kształt: src/data/przepisy-zrodla/typ.ts).
Dla każdego artykułu z listy jawnej tych kodeksów (src/data/przepisy.ts) zbierz materiał źródłowy według „Zasady budowy treści prawnych”: (a) orzecznictwo — 3 do 6 najważniejszych orzeczeń do tego przepisu, pierwszeństwo: uchwały SN (składu 7, zasady prawne), wyroki i postanowienia SN, TK, potem sądy apelacyjne; z każdego DOSŁOWNY fragment uzasadnienia lub tezy (1–8 zdań) z bazy przez orzeczenie_pelne / orzecznictwo, z sygnaturą, datą, organem, URL i idLex; (b) prawodawca — dosłowny fragment uzasadnienia projektu nowelizacji / druku sejmowego / opinii BL-BAS dotyczącego przepisu, z URL (sejm.gov.pl, legislacja.gov.pl, isap.sejm.gov.pl — WebFetch przez ToolSearch), tylko jeśli istnieje; (c) historiaZmian — zweryfikowane nowelizacje artykułu. Art. 480 i 491 KPC są uchylone: dla nich wypełnij tylko pole nastepca, jeżeli przepis zastępujący wynika z ustawy uchylającej (podaj ją z URL); w przeciwnym razie zostaw puste. Art. 183a KP to art. 18³ᵃ — sprawdź oznaczenie w bazie. Nie parafrazuj, tekst dokładnie jak w źródle. W raporcie liczby: ile artykułów ma ≥3 orzeczenia, ile materiał prawodawcy.` },
]

phase('Budowa i źródła')
const wyniki = await parallel(ZADANIA.map(z => () =>
  agent(`${WSP}\n\n${z.prompt}\n\nNa końcu uruchom kontrolę typów i zwróć raport.`, { label: `wf1:${z.key}`, phase: 'Budowa i źródła', schema: RAPORT })
    .then(r => r ? { ...r, zadanie: z.key } : null)))

phase('Weryfikacja')
const kontrola = await agent(`${WSP}

WERYFIKATOR strefy przepisów. Wyniki czterech wykonawców (JSON niżej). ZAKRES zapisu: nowy skrypt /srv/danaco/e-kancelaria/skrypty/kontrola-cytatow.py oraz poprawki w src/data/przepisy-zrodla/*.ts (wyłącznie usuwanie lub korekta cytatów, które nie przechodzą bramki) i raport ${DOK}/dokonczenie/wf1-weryfikacja.md.
1) Napisz kontrola-cytatow.py: wczytuje dane z src/data/przepisy-zrodla (np. przez \`npx tsx\` eksport do JSON albo parsowanie), dla KAŻDEGO cytatu sprawdza: podpis kompletny (organ, sygnatura lub tytuł, data, URL), sygnatura istnieje w bazie LEX (most, 1 żądanie/s), tekst cytatu występuje dosłownie w pełnym tekście źródła (normalizacja białych znaków i cudzysłowów); dla źródeł prawodawcy — dosłowność względem pobranej strony URL. Kod wyjścia 0/2.
2) Uruchom na całości; każdy cytat, który nie przechodzi — usuń lub popraw do dosłownego brzmienia; powtarzaj do zera przekroczeń.
3) Przejrzyj kod stron (tsc, logika uchylonych, 503 zamiast 404, BreadcrumbList, brak tekstów modelu) i opisz usterki, które wymagają poprawki przez orkiestratora (plik:linia).
Zwróć raport.

WYNIKI WYKONAWCÓW:
${JSON.stringify(wyniki.filter(Boolean))}`, { label: 'wf1:weryfikator', phase: 'Weryfikacja', schema: RAPORT, effort: 'high' })

return { wykonawcy: wyniki.filter(Boolean), kontrola }
