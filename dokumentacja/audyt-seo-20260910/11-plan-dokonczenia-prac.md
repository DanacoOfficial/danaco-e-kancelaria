---
name: ekancelaria-plan-dokonczenia-prac-20260910
description: >-
  Plan dokończenia prac rozpoczętych i niedokończonych na e-kancelaria.app, wykrytych w audycie
  z 10.09.2026. Zasada Operatora: dokończyć rozpoczętą robotę, nie przenosić i nie zdejmować objawu.
  Zastępuje wariant „zdjęcie 66 artykułów z mapy” w zadaniu R-1.08.
date: 10.09.2026
status: realizacja w toku (orkiestracja agentów, gałąź robocza), wydanie produkcyjne po uzgodnieniu z Operatorem
---

# Plan dokończenia niedokończonych prac — 10.09.2026

## Zasada

Decyzja Operatora z 10.09.2026: strona, która jest opublikowana, a nie jest zbudowana, ma zostać
zbudowana. Nie zdejmujemy adresów z mapy i nie przenosimy prac w inne miejsce. Wariant A zadania
R-1.08 (`noindex` dla 66 artykułów) **zostaje wycofany**.

## Prace niedokończone wykryte w audycie

| # | Praca | Stan zastany | Dowód | Dokończenie |
|---|---|---|---|---|
| N-1 | **Strefa Danaco LEX `/przepisy` (nurt D)** | wykonane D-0, D-1, D-3 (strony z samym tekstem przepisu, mapa); **D-2, D-5, D-6, D-7 (wycinek lokalny, powiązania, orzecznictwo) wstrzymane** do bramki D-4 „2–3 tygodnie obserwacji w GSC” — bramka nie może się otworzyć, bo Google nie pobiera pustych stron | `stan-wykonania-20260902.md:35, :61`; `PROWADZENIE-ekancelaria.md:41` | znieść bramkę D-4; zbudować na każdej stronie artykułu: orzecznictwo i linię orzeczniczą z bazy (czynności mostu `orzecznictwo`, `komentarz`, `orzeczenie_pelne` już istnieją), powiązane porady i usługi, przepisy sąsiednie, stan prawny, okruszki `BreadcrumbList`, pełne `Legislation`; odporność na awarię bazy (pamięć ISR, 503 zamiast 404) |
| N-2 | Strony kodeksów i hub `/przepisy` | hub linkuje tylko 6 kodeksów, kodeks nie pokazuje pełnej listy artykułów | `strony.json` — 45/73 adresów z 1 linkiem | pełna lista artykułów z tytułami, grupowanie, odsyłacze do porad |
| N-3 | **Huby tematów** `/rozwod`, `/spadki`, `/windykacja`, `/prawo-pracy`, `/nakaz-zaplaty`, `/alimenty`, `/pisma-procesowe` | 404 — brakuje jednego pliku trasy, dane tematów i 15 miast istnieją | `src/app/[topic]/` zawiera tylko `[miasto]/`; `00-SPIS.md` (04.09) | trasa `src/app/[topic]/page.tsx`, wpis w mapie, spójne okruszki na 105 stronach miasto×temat |
| N-4 | Powiązania porad i usług z przepisami | poradniki → przepisy 0/15; blok „Przepisy w tej sprawie” linkuje uchylony art. 480 KPC | `przepisy-tematu.ts:32` | odsyłacze z porad do właściwych artykułów; usunięcie odsyłaczy do przepisów uchylonych (dobór następcy — radca) |
| N-5 | Łatka progu Funduszu Alimentacyjnego | napisana 04.09, niewdrożona; dwa sprzeczne zapisy w dokumentacji | `_propozycje-20260904/20260904-prog-alimentacyjny.patch` | **Operator 10.09.2026 wskazał wersję z `PROWADZENIE-ekancelaria.md`: 1209 zł do 30.09.2026, 1665 zł od 01.10.2026** — strona dziś zawyża kryterium o 456 zł. Zastosować łatkę (podaje obie kwoty z datami, więc pozostaje poprawna także po 01.10) i wydać jak najszybciej; kontrolnie potwierdzić brzmienie przepisu w bazie LEX |
| N-6 | Artykuły uchylone (art. 480, 491 KPC) | strona z samym słowem „Uchylony” w indeksie | `crawl/html/…art-480.html` | obsługa ogólna statusu z bazy: oznaczenie „przepis uchylony”, `noindex, follow`, bez CTA; wskazanie następcy po potwierdzeniu radcy |
| N-7 | `/dla-mediow`: press kit, fact sheet, white papers | obiecane, nie istnieją | agent 4, L-06 | press kit i fact sheet z danych rzeczywistych — **wymaga materiałów Operatora** (logo jest, zdjęcia i osoby — nie) |
| N-8 | Legal Atlas — dane rzeczywiste | „beta: realistic placeholder” | `legal-atlas.ts:5` | przeliczenie z bazy orzeczeń i danych MS/GUS — osobny etap (Etap 3 roadmapy); do tego czasu bez oferty cytowania |
| N-9 | Nurt F — skalowanie stron miejskich | czeka na wykaz wydziałów sądów (F6) | `stan-wykonania-20260902.md:61` | po N-3 i nowym szablonie miasto×temat (R-3.01) |
| N-11 | **105 stron miasto×temat — pełne przepisanie treści** (decyzja Operatora 10.09: natychmiast, nie pilotaż na 5 stronach) | szablon: 53–58% ciągów 5-wyrazowych wspólnych w obrębie tematu, treść własna 26–33%; 5 z 7 stron „zeskanowana – niezindeksowana” | agent 3, O-06; QA P-06 | każda strona z treścią własną opartą na faktach lokalnych: właściwy sąd i wydziały (repozytorium instytucji), orzeczenia sądów z tego miasta i okręgu z bazy LEX, dojazd/kontakt do sądu z danych, lokalne uwarunkowania wynikające z danych; wspólne bloki szablonu przepisane albo usunięte z treści głównej. **Twarda reguła: w treści `<main>` żadna para stron tego samego tematu nie dzieli więcej niż 10% ciągów 5-wyrazowych** (bramka maszynowa `narzedzia/podobienstwo-tresci`); bez faktów wymyślonych — każda liczba i nazwa z bazy albo z danych w repozytorium |
| N-10 | Propozycje z 04.09 dla innych hostów (poczta, strażnik, pamięć danaco-data, fail2ban) | niewdrożone | `00-SPIS.md` | poza witryną — do decyzji Operatora, wymagają dostępu do danaco-system/danaco-data |

## Zasada budowy treści prawnych (decyzja Operatora 10.09.2026)

Treść merytoryczna stron (artykuły przepisów, strony miasto×temat, opisy, poradniki) to **przede
wszystkim materiał źródłowy od sędziów i prawodawcy**, a nie tekst pisany przez model. Materiał
źródłowy przeważa; nasz tekst go wybiera, porządkuje, łączy z przepisem i wskazuje źródło.

| Kolejność | Źródło | Przykłady | Jak wolno użyć |
|---|---|---|---|
| 1 | Sądy — orzecznictwo | uchwały i wyroki SN z uzasadnieniami, zagadnienia prawne SN, orzeczenia TK, NSA, sądów powszechnych (baza Danaco LEX, sn.pl, orzeczenia.ms.gov.pl, CBOSA, trybunal.gov.pl) | dosłownie, obszernie, w całości — nie są chronione (art. 4 pr. aut.) |
| 2 | Prawodawca | uzasadnienia projektów ustaw, ocena skutków regulacji, opinie Biura Legislacyjnego i BAS, stenogramy (sejm.gov.pl, senat.gov.pl, legislacja.gov.pl) | dosłownie, obszernie — dokumenty urzędowe |
| 3 | Sędziowie jako autorzy publikacji | artykuły w czasopismach prawniczych, glosy | wyłącznie fragment w ramach prawa cytatu (art. 29), autor, tytuł, link |
| — | Kancelarie i prawnicy — publikacje komercyjne | blogi, omówienia | nie jest źródłem treści; przedruk wyłącznie za pisemną zgodą |

Reguły wykonawcze:

1. Każdy fragment źródłowy jest oznaczony jako cytat i ma pod sobą: organ lub autora, sygnaturę albo
   tytuł dokumentu, datę i odnośnik.
2. Wartością własną strony jest dobór i zestawienie: przy artykule — najważniejsze orzeczenia do tego
   przepisu, uzasadnienie prawodawcy i historia zmian w jednym miejscu, uporządkowane i powiązane
   z poradami i usługami. Zestawienie kilku źródeł na jednej stronie jest unikalne, nawet gdy
   poszczególne fragmenty występują gdzie indziej.
3. Bramka maszynowa przed publikacją: źródło istnieje i odpowiada, cytat jest dosłowny
   (porównanie z tekstem źródła), sygnatura jest w bazie Danaco LEX, podpis kompletny.
   Twierdzenie bez źródła nie wchodzi na stronę.
4. Recenzja człowieka nie jest warunkiem publikacji — rolę kontroli pełni jawne źródło i bramka
   (zastępuje wymóg recenzenta w R-1.11 i R-2.08; recenzent zewnętrzny pozostaje opcją).

## Kopia historii (R-0.02) — wstrzymana

Decyzja Operatora 10.09.2026: kopii ani repliki repozytorium nie wykonywać do czasu ukończenia
wszystkich prac z planu; po ich ukończeniu zgłosić się do Operatora z tą sprawą.

## Stan realizacji (gałąź `zmiana/dokonczenie-prac-20260910`, na produkcji bez zmian)

| Pozycja wykazu | Stan | Commit |
|---|---|---|
| 1. Scalenie 4 repozytoriów, pełna historia, bez kopii | wykonane: 201 commitów, drzewa zgodne z R2, R3, R4, tagi `zrodlo/*`; R3 i R4 na miejscu do zgody na usunięcie | `b4cc9f6` i wcześniejsze |
| 3. Próg Funduszu Alimentacyjnego (N-5) | wykonane na gałęzi | `fd5a8d2` |
| 2. Fikcyjne opinie, `/dla-mediow`, `/o-nas`, `/pro-bono` | wykonane | `83dd182` |
| 8. Canonical z layoutu, `robots.txt`, `X-Powered-By`, CSP Google Ads | wykonane | `83dd182` |
| 8. `LegalService` tylko na stronie głównej, bez `SearchAction`; fonty bez preload | wykonane | `af8b130` |
| 8. Prawdziwe daty zmian (generator `prebuild`) | generator gotowy; podpięcie w `sitemap.ts` po WF-2 | `b109d53` |
| 9. Host w dzienniku, retencja 120 dni, licznik Googlebota | przygotowane w `infrastruktura/`, instalacja przy wydaniu | `36e0f7b`, `b109d53` |
| Etap 0: `infrastruktura/` zgodna z produkcją, procedura i skrypt wydania z `WYDANIE` | wykonane | `36e0f7b`, `9393fc9` |
| 3–7. Strefa przepisów (N-1, N-2, N-4, N-6) | w toku — orkiestracja WF-1 | — |
| 5–6. Huby tematów i 105 stron miasto×temat (N-3, N-11) | w toku — orkiestracja WF-2 | — |

## Realizacja

- **Teraz (orkiestracja agentów w tle):** N-1, N-2, N-3, N-4, N-5, N-6 — kod na gałęzi
  `zmiana/dokonczenie-prac-20260910` w repozytorium źródeł, testy, budowa, instancja próbna na porcie 4001,
  weryfikacja, raport `dokonczenie/raport-realizacji.md`.
- **Po uzgodnieniu z Operatorem:** wydanie produkcyjne (procedura z plikiem `WYDANIE`), wpis do
  `10-dziennik-wdrozen-seo.md`.
- **Wymaga materiałów lub decyzji:** N-7 (materiały prasowe), N-8 (źródła danych), N-9 (wykaz wydziałów),
  N-10 (dostęp do hostów), następcy przepisów uchylonych i objaśnienia przepisów (radca prawny).

Treści prawne tworzone przez model (objaśnienia przepisów) **nie są publikowane** bez recenzji radcy —
w tej realizacji strony artykułów dostają wyłącznie dane z bazy Danaco LEX i powiązania wewnętrzne.
