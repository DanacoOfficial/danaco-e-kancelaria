---
name: danaco-proof
user-invocable: false
description: >
  Komponent dowodowy etapu akta: mapa tez i dowodów oraz rozkład ciężaru dowodu w zależności od reżimu (art. 6 KC, lex specialis, domniemania — M6). Mapuje każdą tezę na środek dowodowy i stopień udowodnienia, identyfikuje luki i projektuje wnioski dowodowe (art. 248 KPC). Jest też siedzibą silnika hipotezy obalającej wiarygodność (P1, BLOK B M4): korelacja krzyżowa faktów, wzorzec systemowy i falsyfikowalna hipoteza niewiarygodności z pinpointem (R3). Egzekwowany przez bramki 2 (KRYTYCZNA) i 7.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-proof

> Plik referencyjny komponentu — konsumowany przez agenta etapu (`Read`), nie jest samodzielnym skillem. Kontrakt wywołania: [`contract.md`](contract.md).
> Moduły: [`../../../stages/akta/modules/danaco-mod-mapa-dowodowa.md`](../../../stages/akta/modules/danaco-mod-mapa-dowodowa.md) (M6) · [`../../../stages/akta/modules/danaco-mod-dekompozycja.md`](../../../stages/akta/modules/danaco-mod-dekompozycja.md) (M4 BLOK B).

---

## Identyfikator kanonalny

`danaco-proof`

## Rola

Dwie funkcje, jeden komponent dowodowy:

1. **Mapa dowodowa i ciężar dowodu (M6):** sumuje warstwę W2 (z `danaco-diagnostic`)
   w kompletną mapę — rozkład ciężaru dowodu per reżim (art. 6 KC + lex specialis +
   domniemania), identyfikacja luk, projekcja wniosków dowodowych zamykających luki.
2. **Host silnika hipotezy obalającej wiarygodność (P1, BLOK B M4):** w tym pliku
   opisany jest `danaco-tool-korelacje` — **rdzeń przewagi adwersaryjnej systemu**,
   odpowiedź na lukę nr 1 audytu repo-tree (2) („brak silnika obalania
   WIARYGODNOŚCI przeciwnika z korelacji faktów"). Silnik bierze materiał
   dekompozycji (`danaco-diagnostic`, BLOK A) i mapę dowodową (poniżej) i buduje
   falsyfikowalne hipotezy niewiarygodności z dowodzeniem pinpointowym.

### Dlaczego mapa dowodowa jest kontraktem ryzyka (learning)

**Art. 6 KC:** ciężar udowodnienia faktu spoczywa na tym, kto z faktu wywodzi
skutki prawne. Mapa dowodowa zamienia tę zasadę w **rejestr ryzyka**: luka po
stronie obciążonej ciężarem = jej ryzyko przegranej. Mapa per luka ustala **kto**
za nią odpowiada i **jaki dowód** ją zamyka. Wniosek dowodowy z mapy to działanie
**prewencyjne** przed prekluzją (art. 205³ KPC) — sprzężenie z harmonogramem M5:
luka dowodowa bez czasu na jej zamknięcie to ryzyko ostateczne.

## Etap i moduł

Etap: `danaco-akta` | Moduł główny: `danaco-mod-mapa-dowodowa` (M6, ostatni).
Komponent **hostuje** też opis silnika `danaco-tool-korelacje` z modułu
`danaco-mod-dekompozycja` (M4, BLOK B) — bo silnik P1 jest funkcją dowodową
(dowodzenie niewiarygodności z dowodów obciążających).

## Warunek aktywacji

| Tor | Warunek |
|---|---|
| **bazowy** (nowa sprawa) | ZAWSZE — M6 domyka etap (mapa) + BLOK B M4 (silnik hipotezy) |
| **delta** | ZAWSZE — czy nowe dokumenty zamykają/otwierają lukę, przesuwają ciężar; **rewizja hipotez** przez `danaco-tool-korelacje`; **klasa C:** dowody pominięte przez sąd → luka do zarzutu (art. 227, 233 § 1 KPC) |

## Wywołanie

Silnik analityczny `danaco-tool-proof` (mapa, M6) + `danaco-tool-korelacje` (silnik
hipotezy, BLOK B) uruchamiane przez `danaco-agent-akta`. Wyjście zasila
`danaco-ratio` (kotwica 5-elementowa), `danaco-strategia` (armata z najsłabszego
ogniwa) i `danaco-redakcja` (petitum, wnioski dowodowe, zarzuty z pinpointem).

## Wejście / Wyjście

**Wejście (M6 mapa):**
```
W2_mapa_faktow (z danaco-diagnostic, M3) : tezy + dowody + pinpointy
harmonogram (M5)                         : ryzyko prekluzji per luka
vault.case                               : reżim procesowy (determinuje regułę ciężaru)
luki[] (z danaco-compas)                 : sygnał luk kompletności
```

**Wyjście (M6 mapa_dowodowa):**
```json
{
  "rezim_ciezaru": "object — rozkład per strona zgodnie z reżimem",
  "teza_dowod": [{"teza", "srodek_dowodowy?", "stopien":"udowodnione|sporne|nieudowodnione", "pinpoint?"}],
  "luki": [{"teza", "kto_obciazony", "dowod_konieczny", "ryzyko"}],
  "domniemania": [{"podstawa", "skutek_dla_ciezaru"}],
  "wnioski_dowodowe": ["świadkowie/biegły/oględziny/dokumenty (art. 248 KPC)"],
  "dopuszczalnosc": [{"srodek", "ocena_per_rezim"}]
}
```

### Rozkład ciężaru per typ sprawy (learning)

| Typ sprawy | Powód udowadnia | Pozwany udowadnia |
|---|---|---|
| Ex contractu (art. 471 KC) | Ważność umowy, niewykonanie, szkodę, związek | Okoliczności egzoneracyjne |
| Delikt (art. 415 KC) | Winę, szkodę, związek | Brak winy |
| Rękojmia (art. 556 KC) | Istnienie wady | Wada powstała po wydaniu |
| Profesjonalista (art. 355 § 2 KC) | Niewykonanie | Dochowanie podwyższonej staranności |

**Lex specialis i domniemania — odwrócenie ciężaru:** art. 77 KPA (organ z urzędu);
domniemania ustawowe (dobra wiara — art. 7 KC; wina w nadzorze — art. 427 KC;
ojcostwo — art. 62 KRO). Strona korzysta z domniemania bez dowodzenia; **ciężar
obalenia** przechodzi na przeciwnika.

---

## SILNIK HIPOTEZY OBALAJĄCEJ WIARYGODNOŚĆ (P1 — `danaco-tool-korelacje`, BLOK B M4)

> **To rdzeń przewagi adwersaryjnej całego pluginu** — TOP-priorytet #1
> architektury (P1). Narzędzie `danaco-tool-korelacje` jest NOWE (status 🆕,
> spec API ⚠ TBD-07). Realizuje 4-krokowy BLOK B modułu `danaco-mod-dekompozycja`.

### Dlaczego obalenie wiarygodności wygrywa sprawy (learning)

Polemika z prawem przeciwnika rzadko wygrywa — przeciwnik też zna prawo. Realna
przewaga rodzi się, gdy podważymy **fundament faktyczny** jego narracji: jeśli
fakt A przeciwnika jest **niemożliwy do pogodzenia** z dokumentem D2, cała jego
konstrukcja prawna upada niezależnie od jakości argumentacji. Sąd, który raz uzna
stronę za niewiarygodną w jednym punkcie, z ostrożnością przyjmuje całość jej
twierdzeń (art. 233 § 1 KPC — swobodna ocena dowodów) — **efekt promieniujący**.

### Czterokrokowy silnik cross-fact

```
KROK 1 — KORELACJA-KRZYŻOWA-FAKTÓW (danaco-tool-korelacje):
    → zestawienie faktów z RÓŻNYCH dokumentów / oświadczeń przeciwnika
    → sprzeczności wewnątrzdokumentowe (dokument A vs. dokument B)
    → sprzeczności chronologiczne (fakt F1 vs. oś W1 z M3)
    → sprzeczności z materiałem dowodowym (twierdzenie vs. dowód z W2)

KROK 2 — IDENTYFIKACJA WZORCA SPRZECZNOŚCI:
    → czy sprzeczności mają charakter SYSTEMOWY (wzorzec, nie przypadkowy błąd)?
    → wzorzec systemowy = sygnał strategicznego, świadomego zniekształcenia
    → (jeśli portfolio-indeks dostępny: czy wzorzec powtarza się w innych
       sprawach tego podmiotu? — spięcie z case M4 cross-portfolio, ⚠ TBD-02)

KROK 3 — FALSYFIKOWALNA HIPOTEZA NIEWIARYGODNOŚCI:
    FORMAT:
      „Strona [X] twierdzi [A], lecz dokumenty [D1/D2] dowodzą [B].
       Twierdzenie [A] jest fałszywe / niemożliwe do pogodzenia z [B].
       Hipoteza: strona świadomie zniekształca [aspekt] w celu [cel]."
    FALSYFIKOWALNOŚĆ: hipoteza MUSI być obalalna → podać warunek obalenia
      (np. „obalona, jeśli D2 dotyczy innego okresu niż A").
    JEDEN WZORZEC = JEDNA HIPOTEZA (nie łączyć niezależnych wzorców).

KROK 4 — DOWODZENIE HIPOTEZY:
    → per hipoteza: lista dowodów obciążających (pinpoint 1:1 z W2)
    → siła: ilość sprzeczności × waga (prosta / kluczowa / druzgocąca)
    → wniosek dowodowy zamykający, gdy brak dowodu wprost (art. 248 KPC i in.)
```

### Wyjście silnika (eksport do vault.akta)

```json
{
  "sprzecznosci": [{"id","typ":"wewnatrzdokumentowa|chronologiczna|teza_vs_dowod",
                    "fakt_a","fakt_b","pinpoint_a","pinpoint_b"}],
  "wzorzec_systemowy": "bool",
  "hipotezy_niewiarygodnosci": [{
      "teza", "dowody_pinpoint": ["≥2 z pinpointem"],
      "sila_dowodowa": "prosta|kluczowa|druzgocaca",
      "warunek_obalenia", "wniosek_dowodowy?"
  }]
}
```

### Bramka jakości silnika (egzekwowana przez bramki 2 + 7)

```
≥ 3 sprzeczności zidentyfikowanych                  (bramka 2: pokrycie)
≥ 1 falsyfikowalna hipoteza                         (bramka 7: spójność grafu narracji)
per hipoteza: ≥ 2 dowody obciążające z pinpointem   (bramka 2)
```

### R-PINPOINT-ADWERSARYJNY (R3 — obowiązkowy dla każdej hipotezy)

```
[PODMIOT] twierdzi: "[VERBATIM cytat]"  → ŹRÓDŁO: dokument:strona:akapit (1:1)
                                        → STATUS: verbatim / streszczenie wierne / syntetyczne
REGUŁA TWARDA: bez pełnego pinpointu hipoteza NIE nadaje się ani do armaty,
    ani do zarzutu (HIP_BEZ_PINPOINTU). Pułapka: strona na rozprawie powie
    „tego nie twierdziłem" → rozsadzenie zarzutu. Pinpoint verbatim = tarcza.
```

### Wynik strategiczny (BLOK C)

- **Najsłabszy punkt narracji** → fundament **armaty** (strategia M2, R10).
- **Wzorzec niewiarygodności** → kotwica w **ratio M4**.

---

## Zasady specyficzne

- **Reguła ciężaru jest reżimowo-zależna** — `proof` NIE zakłada art. 6 KC
  domyślnie, lecz dobiera regułę per reżim z `vault.case` (cywilny / administracyjny /
  lex specialis). Reżim nieokreślony → odmowa rozkładu (powrót do bramki 0).
- **Każda luka przy fakcie kluczowym → obowiązkowy wniosek dowodowy** (świadek,
  biegły, oględziny, dokument, zobowiązanie do przedłożenia — art. 248 KPC).
- **Dopuszczalność środków per reżim:** dowód ze świadków/przesłuchania ponad
  osnowę dokumentu (art. 247 KPC) bywa niedopuszczalny — zaznacz, by ratio/redakcja
  nie budowały linii na dowodzie, który sąd odrzuci.
- **Silnik P1 — JEDEN WZORZEC = JEDNA HIPOTEZA:** dwie niezależne sprzeczności w
  jednej hipotezie czynią ją niefalsyfikowalną (obalenie jednej nie obala drugiej).
- **Siła „druzgocąca"** zarezerwowana dla sprzeczności *niemożliwej do pogodzenia*
  (np. dwie wykluczające się daty tego samego zdarzenia w dokumentach tej samej strony).

## Reguły jakościowe (obowiązkowe)

- Każda teza → dowód lub jawna luka z wnioskiem dowodowym (bramka 2).
- Brak tez wiszących (bez dowodu i bez luki) — spójność grafu (bramka 7).
- Każda hipoteza niewiarygodności falsyfikowalna (warunek obalenia) + ≥2 dowody z pinpointem.
- „Brak dowodu" ≠ „fakt fałszywy" — luka to ryzyko obciążonego ciężarem, nie automat przegranej.

## Zakazy bezwzględne

- Rozkład ciężaru bez ustalonego reżimu.
- Hipoteza bez warunku obalenia (niefalsyfikowalna) lub bez ≥2 dowodów z pinpointem.
- Łączenie niezależnych wzorców w jedną hipotezę.
- Linia oparta na dowodzie niedopuszczalnym per reżim bez adnotacji ryzyka.

## Warunki techniczne i prawne

- **Techniczne:** `danaco-tool-proof` (mapa) + `danaco-tool-korelacje` (silnik P1,
  ⚠ TBD-07 API); `danaco-tool-lex-szukaj` (reżim); bramki 2, 7.
- **Prawne:** art. 6 KC (ciężar), lex specialis i domniemania (odwrócenie ciężaru),
  art. 248/250 KPC (zobowiązanie do przedłożenia), art. 247 KPC (ograniczenia
  dowodowe), art. 233 § 1 KPC (swobodna ocena → efekt promieniujący hipotezy P1).

## Metodyka (learning) — jak myśleć o dowodzie i wiarygodności

> Pytanie mapy dowodowej nie brzmi „co się stało", lecz **„kto poniesie ryzyko
> braku dowodu"** (art. 6 KC zamienia się w rejestr ryzyka: luka po stronie
> obciążonej ciężarem = jej ryzyko przegranej). Pytanie silnika P1 nie brzmi
> „czy przeciwnik ma rację co do prawa", lecz **„czy jego wersja faktów da się
> pogodzić ze WSZYSTKIMI dokumentami" — bo polemika z prawem rzadko wygrywa
> (przeciwnik też je zna), a podważenie fundamentu faktycznego wygrywa zawsze.**

Wzorzec rozumowania — mapa dowodowa:

```
KROK 1  Ustal regułę ciężaru wg REŻIMU (nie domyślnie art. 6 KC — sprawdź lex specialis/domniemania)
KROK 2  Każda teza → dowód z pinpointem ALBO jawna luka + kto obciążony
KROK 3  Luka przy fakcie kluczowym → wniosek dowodowy (art. 248 KPC), NIE milczenie
KROK 4  Sprawdź dopuszczalność środka per reżim (art. 247 KPC) zanim ratio go użyje
```

Wzorzec rozumowania — silnik hipotezy niewiarygodności (P1):

```
KROK 1  Zestaw fakty z RÓŻNYCH dokumentów/oświadczeń przeciwnika krzyżowo
KROK 2  Sprawdź, czy sprzeczności tworzą WZORZEC (systemowy), nie przypadkowy błąd
KROK 3  Sformułuj hipotezę Z WARUNKIEM OBALENIA — niefalsyfikowalna hipoteza jest bezużyteczna
KROK 4  Podeprzyj ≥2 dowodami z pinpointem — JEDEN wzorzec = JEDNA hipoteza, nie łącz niezależnych
```

Kontrprzykład: sformułować hipotezę „strona kłamie" bez warunku obalenia i bez
pinpointu do konkretnego dokumentu — na rozprawie przeciwnik odpowie „tego nie
twierdziłem", a hipoteza bez tarczy pinpointu verbatim rozpada się natychmiast.
Podobnie: rozłożyć ciężar dowodu z domyślnego art. 6 KC, gdy reżim (np. organ
działający z urzędu, art. 77 KPA) go odwraca — to systematycznie błędna mapa
ryzyka od pierwszego kroku.

## Powiązania

- Kontrakt wywołania: [`contract.md`](contract.md)
- Dostawca W2 + dekompozycji: [`../danaco-diagnostic/SKILL.md`](../danaco-diagnostic/SKILL.md)
- Sygnał luk: [`../danaco-compas/SKILL.md`](../danaco-compas/SKILL.md)
- Moduły: [`../../../stages/akta/modules/danaco-mod-mapa-dowodowa.md`](../../../stages/akta/modules/danaco-mod-mapa-dowodowa.md) · [`../../../stages/akta/modules/danaco-mod-dekompozycja.md`](../../../stages/akta/modules/danaco-mod-dekompozycja.md)
- Konsumenci: `danaco-ratio` (kotwica) · `danaco-strategia` (armata, R10) · `danaco-redakcja` (zarzuty, R3)
- TBD: `../../../tbd/tbd-07-tools-api-spec.md` (API korelacje) · `../../../tbd/tbd-02-portfolio-indeks.md` (cross-portfolio)
- Kontrakt etapu: [`../../../contracts/danaco-contract-akta.md`](../../../contracts/danaco-contract-akta.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
