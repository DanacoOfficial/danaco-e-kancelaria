---
name: danaco-compas
user-invocable: false
description: >
  Silnik COVERAGE etapu akta: mierzy kompletność i spójność zbioru akt po OCR/ekstrakcji (M1). Liczy metryki pokrycia (dokumenty wczytane, z pinpointem, kluczowe, pinpointy faktyczne) wobec progów P2 i wykrywa trzy typy niespójności między dokumentami. Dostarcza twardych liczb egzekwowanych przez bramkę 2 (pokrycie dowodowe) oraz sygnalizuje integralność indeksu na bramce 7 — sam nie orzeka PASS/FAIL, to robi gate-audyt; COMPAS dostarcza pomiar, nie werdykt. Luki zasilają mapę dowodową.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-compas

> Plik referencyjny komponentu — konsumowany przez agenta etapu (`Read`), nie jest samodzielnym skillem. Kontrakt wywołania: [`contract.md`](contract.md).
> Moduł: [`../../../stages/akta/modules/danaco-mod-ocr.md`](../../../stages/akta/modules/danaco-mod-ocr.md).

---

## Identyfikator kanonalny

`danaco-compas`

## Rola

**Silnik COVERAGE** — mierzy, czy zbiór akt jest *kompletny* i *spójny*, zanim na
nim zbudujemy rekonstrukcję i hipotezy. Zwraca metryki pokrycia (liczby
egzekwowane progami P2) oraz listę niespójności między dokumentami. Jest
*przyrządem pomiarowym*, nie sędzią: decyzję PASS/FAIL względem progów podejmuje
bramka 2 (`danaco-tool-gate-audyt`); COMPAS dostarcza wyłącznie pomiar.

### Dlaczego pomiar kompletności poprzedza analizę (learning)

Każda sprawa, w której fakt kluczowy opiera się na dokumencie, którego nie ma w
aktach, jest sprawą **z luką ukrytą** — luka nie krzyczy, milczy. COMPAS zamienia
to milczenie w sygnał liczbowy: ile dokumentów wczytano, ilu brakuje w ciągłości
(przerwane numeracje, brakujące załączniki, dokumenty wzmiankowane lecz
nieobecne). Luka kompletności ma dwa możliwe źródła i oba są procesowo doniosłe:

1. **Akta są obiektywnie niepełne** → podstawa wniosku o zobowiązanie do
   przedłożenia dokumentu (art. 248 KPC) lub o zwrócenie się do organu (art. 250 KPC).
2. **Przeciwnik selektywnie przemilcza** → sygnał dla M4 (wymiar DOWODOWY i
   FAKTYCZNY dekompozycji): brak dokumentu, do którego strona sama się odwołuje,
   bywa amunicją silniejszą niż dokument obecny.

Pomiar przed analizą chroni przed najgroźniejszym błędem etapu: zbudowaniem
pewnej, dopracowanej linii na **niekompletnym** materiale, która rozsypie się,
gdy brakujący dokument wypłynie na rozprawie.

## Etap i moduł

Etap: `danaco-akta` | Moduł: `danaco-mod-ocr` (M1 — pomiar kompletności po
OCR/ekstrakcji). Wynik COVERAGE zasila również **test trójstanowy** powrotu do
akt w delegaturze delta (głębokość 2–3 weryfikacji pokrycia po zapalniku, R6).

## Warunek aktywacji

| Tor | Warunek |
|---|---|
| Nowa sprawa | ZAWSZE — po wczytaniu technicznym (M1), na pełnym zbiorze |
| Sprawa w toku | WARUNKOWY — pomiar na zbiorze rozszerzonym o nowe dokumenty (czy domknięto/otwarto lukę) oraz w teście twardego warunku powrotu do akt |

## Wywołanie

Silnik analityczny uruchamiany przez agenta `danaco-agent-akta` w M1 po
ekstrakcji. Nie jest standalone narzędziem MCP w sensie autora treści — to moduł
pomiarowy wywoływany przez `danaco-tool-compas`. Wynik (liczby + niespójności)
trafia do `gate-audyt` (bramka 2) i do `danaco-log`.

## Wejście / Wyjście

**Wejście:**
```
index_dokumentow[] z M1 (danaco-tools): [{id, hash, klasyfikacja, streszczenie?}]
progi (opcjonalne; domyślne = P2): {min_wczytanych:30, min_z_pinpointem:15,
                                     min_kluczowych:5, min_sprzecznosci:3}
```

**Wyjście:**
```json
{
  "coverage": {"wczytanych": int, "z_pinpointem": int, "kluczowych": int,
               "pinpointy_faktyczne": int},
  "niespojnosci": [{"dokument_a", "dokument_b", "opis",
                    "typ": "wewnatrzdokumentowa|chronologiczna|teza_vs_dowod"}],
  "luki": ["string — fakty bez dowodu / dowody bez faktu / dokument wzmiankowany nieobecny"],
  "werdykt_progow": "PASS|FAIL  — sygnał dla gate-audyt, NIE ostateczna bramka"
}
```

**Zależności:** wejście z `danaco-tools` (M1). Wyjście: `gate-audyt` (bramka 2),
M4 (`niespojnosci` → sygnał przemilczeń dla `danaco-diagnostic`), M6
(`luki` → mapa dowodowa `danaco-proof`).

### Progi ilościowe P2 (mierzone, egzekwowane bramką 2)

```
≥ 30 dokumentów wczytanych
≥ 15 przeanalizowanych z pinpointem per twierdzenie
≥  5 kluczowych (decydujące dla wyniku sprawy)
≥ 18 pinpointów faktycznych (DOK:strona:akapit)
≥  3 sprzeczności między dokumentami
```

## Zasady specyficzne

- **COVERAGE to pomiar, nie ocena merytoryczna.** COMPAS zwraca liczby i listę
  niespójności; PASS/FAIL względem progów rozstrzyga bramka 2. Brak luk
  ilościowych ≠ kompletność merytoryczna — tę ocenia M6 (mapa dowodowa).
- **Trzy typy niespójności** wykrywane krzyżowo: wewnątrzdokumentowa (dokument A
  vs. dokument B), chronologiczna (fakt vs. oś W1), teza_vs_dowod (twierdzenie vs.
  dowód z W2). Każda niespójność to **kandydat na sprzeczność** w silniku P1 (M4).
- **Hash obowiązkowy** — pomiar na dokumentach bez hasha jest odmawiany (brak
  integralności podważa wszystkie liczby).
- **Progi domyślne = P2**; operator/orchestrator może je zaostrzyć, nie poluzować
  poniżej P2 (poluzowanie = obejście bramki 2, niedozwolone).

## Reguły jakościowe (obowiązkowe)

- Mierz na pełnym, zahashowanym zbiorze; pomiar na zbiorze częściowym oznacz jako
  niepełny (nie raportuj jako kompletny).
- Każda luka kompletności → klasyfikacja źródła (akta niepełne / przemilczenie) +
  przekazanie do M4/M6.
- `werdykt_progow` traktuj jako sygnał, nie decyzję — finalny status nadaje bramka 2.

## Zakazy bezwzględne

- Symulowanie PASS przy niespełnionych progach P2 (bramka 2 KRYTYCZNA — nie
  podlega POMINIĘTA).
- Pomiar na dokumentach bez hasha.
- Ukrywanie luki kompletności (każda luka jawna — to ona rodzi wniosek dowodowy).

## Warunki techniczne i prawne

- **Techniczne:** silnik pomiarowy `danaco-tool-compas`; wejście = `index_dokumentow[]`
  z hashami; wyjście do `gate-audyt` i `danaco-log`.
- **Prawne:** luka kompletności jest podstawą **wniosku o zobowiązanie do
  przedłożenia** (art. 248 KPC) i sygnałem przemilczenia dla oceny wiarygodności
  (art. 233 § 1 KPC — swobodna ocena dowodów). Pomiar kompletności to wczesne
  zabezpieczenie przed prekluzją dowodową (art. 205³ KPC) — sprzężenie z M5.

## Metodyka (learning) — jak myśleć o kompletności przed analizą

> Pytanie nie brzmi „co mówią akta", lecz **„czego w nich brakuje, zanim zaczniemy
> wnioskować"**. Sprawa, w której fakt kluczowy opiera się na dokumencie, którego
> nie ma w aktach, jest sprawą **z luką ukrytą** — luka nie krzyczy, milczy.

Wzorzec rozumowania (krok po kroku):

```
KROK 1  Policz pokrycie      → wczytane/z pinpointem/kluczowe/pinpointy vs progi P2
KROK 2  Znajdź niespójności  → wewnątrzdokumentowa / chronologiczna / teza_vs_dowod
KROK 3  Zaklasyfikuj lukę    → akta obiektywnie niepełne (art. 248 KPC) CZY
                               przeciwnik selektywnie przemilcza (sygnał M4/P1)
KROK 4  Przekaż, nie osądzaj → liczby i luki do gate-audyt (bramka 2) — Ty nie orzekasz PASS/FAIL
```

Wzorzec myślenia: brak dokumentu, do którego strona SAMA się odwołuje, bywa
**amunicją silniejszą niż dokument obecny** — to nie jest tylko dziura do
załatania, to sygnał dla silnika obalania wiarygodności przeciwnika.

Kontrprzykład: zbudować pewną, dopracowaną linię argumentacyjną na materiale,
który COMPAS oznaczyłby jako niekompletny (poniżej progu P2), bez uprzedniego
zamknięcia luki wnioskiem o zobowiązanie do przedłożenia — linia rozsypie się,
gdy brakujący dokument wypłynie dopiero na rozprawie.

## Powiązania

- Kontrakt wywołania: [`contract.md`](contract.md)
- Dostawca materiału: [`../danaco-tools/SKILL.md`](../danaco-tools/SKILL.md)
- Konsument niespójności (silnik P1): [`../danaco-diagnostic/SKILL.md`](../danaco-diagnostic/SKILL.md)
- Konsument luk (mapa dowodowa): [`../danaco-proof/SKILL.md`](../danaco-proof/SKILL.md)
- Moduł: [`../../../stages/akta/modules/danaco-mod-ocr.md`](../../../stages/akta/modules/danaco-mod-ocr.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-akta.md`](../../../contracts/danaco-contract-akta.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
