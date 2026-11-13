# data/tresci — rejestr poradników, wzorów pism i źródeł prawnych

## Cel
Jedno źródło treści „sprawa → pismo” (architektura z 12.10.2026): wzory pism z instrukcją krok po kroku, poradniki zapisane jako dane i rejestr źródeł prawnych odczytanych w bazie danaco-lex (decyzja właściciela § 3 pkt 4: każdy przepis, termin i opłata ze źródłem w bazie danaco-lex).

## Kto korzysta
Strony `/wzory` i `/wzory/[pismo]`, poradnik `/porady/spadek-krok-po-kroku`, bloki „jak przygotować pismo samodzielnie” i „przykładowy wzór” w poradnikach (`components/wzory/PismoWPoradniku.tsx`), mapa witryny (segment 1), bloki „Poradnik i wzór” na stronach miejskich, test źródeł.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `README.md` | ten opis | admin, agenci | tak |
| `zrodla.ts` | rejestr źródeł: akt, numer jednostki, identyfikator bazy danaco-lex, początek obowiązywania, data odczytu | agent po odczycie w bazie | tak |
| `typy.ts` | typy wzoru pisma, kroków, pól i sprawy | agenci | tak |
| `wzory-nakaz.ts` | wzory: sprzeciw i zarzuty od nakazu zapłaty, przywrócenie terminu, odpowiedź na wezwanie do zapłaty | agenci | tak |
| `wzory-rodzina.ts` | wzory: pozew o alimenty i o rozwód, odrzucenie spadku, stwierdzenie nabycia spadku | agenci | tak |
| `wzory-praca.ts` | wzór: odwołanie od wypowiedzenia umowy o pracę | agenci | tak |
| `poradniki.ts` | poradniki sprawy zapisane jako dane (część opisująca problem) | agenci | tak |
| `index.ts` | lista wzorów, powiązania poradnik → pisma, kategorie stron miejskich | agenci | tak |
| `rejestr-zrodel.test.ts` | pilnuje, że każdy przepis, termin i opłata w treści ma źródło w rejestrze | agenci | tak |

## Zasady
- Nowy przepis, termin lub opłata w treści: najpierw odczyt w bazie danaco-lex (most przepisów, trasa `artykul`), potem wpis w `zrodla.ts` z identyfikatorem i datą, dopiero potem treść. Czego nie da się potwierdzić, nie publikujemy.
- Wzory są ogólne: fikcyjne albo puste dane, pola `{n|etykieta}`, brak argumentacji dobranej do konkretnej sprawy, brak pliku do pobrania (decyzja K2).
- Ceny wyłącznie ze stałych katalogu (`plans.ts`, `landing-pomoc.ts`), czas wyłącznie z `czas-realizacji.ts`.

## Sprzątanie
Nic nie przyrasta samoczynnie. Zmiana stanu prawnego: ponowny odczyt w bazie i aktualizacja `zrodla.ts` oraz treści.
