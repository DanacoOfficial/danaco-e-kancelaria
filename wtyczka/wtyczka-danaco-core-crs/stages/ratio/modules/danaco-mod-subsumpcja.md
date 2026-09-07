---
name: danaco-mod-subsumpcja
description: >-
  Moduł wykonawczy M4 etapu ratio, oznaczony jako KEYSTONE, opisujący
  podciągnięcie ustalonego stanu faktycznego pod normę jako tezę prawną w
  postaci kotwicy pięcioelementowej (norma, próg, fakt, dowód, skutek) z
  wariantami A/B/C i kontrargumentami. Wyjaśnia sentinel temporalny R1 dla
  każdej kotwicy, progi ilościowe P2, rolę dowodu jako osobnego ogniwa oraz
  ogniwo najsłabsze jako wejście do formuły S. Zawiera przykład kotwicy,
  narzędzia, bramki 0, 2, 7, 8 i zasady delta.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Subsumpcja klasyczna (kotwice 5-elementowe) [KEYSTONE]

## Przynależność

Etap: `danaco-ratio` | Sekwencja: **M4 z 6** | Aktywacja: **ZAWSZE** | **KEYSTONE**

## Cel

Podciągnąć ustalony stan faktyczny pod normę **per każdą tezę prawną** w postaci
**kotwicy 5-elementowej** (norma / próg / fakt / dowód / skutek), z wariantami A/B/C i
kontrargumentami. To moduł zwornikowy — błąd tutaj propaguje się na całą warstwę prawną.

## Warunek aktywacji

ZAWSZE (po M1–M3; wymaga norm z M1, orzecznictwa z M2, ew. wzorca z M3).

## Metodyka prawnicza (learning)

**Kotwica = minimum logiczne pełnego rozumowania prawniczego.** Brak jednego elementu
tworzy lukę, którą strona przeciwna lub sąd wypełnią na swoją korzyść.

```
                    KOTWICA 5-ELEMENTOWA
   ┌─────────┬────────────────────────────────────────────────────────┐
   │ NORMA   │ przepis (art./§/pkt — pełna podstawa)                    │
   │         │ R1 SENTINEL-TEMPORALNY per kotwicę:                       │
   │         │   IF norma.data_wejscia > zdarzenie.data → TEMPORALNY FAIL│
   │         │   → kotwica NIE wchodzi do linii wiodącej                 │
   │ PRÓG    │ przesłanki hipotezy normy (komplet warunków zastosowania) │
   │ FAKT    │ konkretne fakty wypełniające próg (pinpoint z W2 akta)    │
   │ DOWÓD   │ środek dowodowy potwierdzający fakt (pinpoint mapy dow.)  │
   │ SKUTEK  │ dyspozycja normy → żądanie / zarzut / skutek prawny       │
   └─────────┴────────────────────────────────────────────────────────┘
       Brak któregokolwiek elementu → kotwica NIEKOMPLETNA → bramka 2 FAIL
       Siła kotwicy = siła NAJSŁABSZEGO ogniwa (model min → formuła S, P8)
```

**Dlaczego DOWÓD jest osobnym ogniwem.** Bez wskazania środka dowodowego teza jest
gołosłowna — art. 6 KC (ciężar dowodu) obciąża tego, kto z faktu wywodzi skutki prawne.
Kotwica z mocną normą, ale bez dowodu faktu, jest słaba i musi być tak oceniona.

**Przykład kotwicy (art. 471 KC — odpowiedzialność kontraktowa):**
```
NORMA:   art. 471 KC „Dłużnik obowiązany jest do naprawienia szkody…"
         (data wejścia: 1.01.1965; zdarzenie: 2024 → R1 OK)
PRÓG:    (a) istnienie zobowiązania; (b) niewykonanie/nienależyte wykonanie;
         (c) szkoda; (d) związek przyczynowy adekwatny (art. 361 § 1 KC)
FAKT:    (a) umowa z 15.01.2024 (D-1); (b) brak dostawy do 20.02.2024 (D-5);
         (c) utrata kontraktu z X = 47 800 zł (D-9); (d) chronologia D-5 → D-9
DOWÓD:   D-1:str.3:pkt.4 (termin); D-5:str.1 (WZ); D-9:str.2 (nota obciążeniowa)
SKUTEK:  zasądzenie 47 800 zł + odsetki ustawowe za opóźnienie od 21.02.2024
```

**Progi (P2 — bramka 2 KRYTYCZNA):**
```
≥ 3 kotwice 5-elementowe per teza wiodąca (poniżej = pokrycie subsumpcyjne niewystarcz.)
Per kotwica: ≥ 1 pinpoint dowodowy z W2 mapy dowodowej (brak = FAIL dowodowy)
```

**Warianty A/B/C — świadoma decyzja strategiczna, nie ozdoba:**
| Wariant | Charakter | Ryzyko | Pułap |
|---|---|---|---|
| A — ostrożny | najsilniejsze przesłanki, najwęższy zakres | niskie | niższy |
| B — zrównoważony | kompromis pewność/ambicja roszczenia | średnie | średni |
| C — ofensywny | korzystniejsza interpretacja | wyższe | wyższy |

**Kontrargumenty.** Per kotwica wiodąca: ≥3 kontrargumenty przeciwnika („co powie strona")
+ riposty — wejście dla strategii M1 (kontrargumentacja, macierz 6 wymiarów, P6).

## Skille (bieg bazowy)

1. Per teza prawna → zbuduj ≥3 kotwice 5-elementowe (komplet 5 ogniw).
2. Per kotwica → **R1 sentinel-temporalny** (powtórzony per kotwicę); TEMPORALNY FAIL →
   kotwica nie wchodzi do linii wiodącej.
3. Per kotwica → pinpoint faktu (W2) i dowodu (mapa dowodowa); ≥1 pinpoint dowodowy.
4. Per kotwica → oceń wagę każdego ogniwa, wyznacz `ogniwo_najslabsze` (→ formuła S).
5. Per teza → warianty A/B/C (różne ścieżki prawne, różne ryzyko).
6. Per kotwica wiodąca → ≥3 kontrargumenty + riposty.
7. `danaco-tool-sprawa-podgraf` → osadź węzły kotwic w grafie sprawy.
8. Cytaty normy/orzeczenia → `danaco-tool-lex-wiernosc` (bramki 3, 8).

## Skille (delta) — weryfikacja per moduł

- Czy kotwice 5-elementowe są aktualne wobec nowego materiału (fakty/dowody z akta-delta)?
- Ponowny R1 per kotwicę (norma znowelizowana/uchylona → przelicz).
- **Zapalnik = niekorzystne rozstrzygnięcie sądu (sąd jako adwersarz):** kotwica per
  **zarzut zaskarżenia** — NORMA: przepis o uchybieniu sądu; PRÓG: przesłanki uchybienia
  (np. nieważność — art. 379 KPC); FAKT: zachowanie/zaniechanie sądu; DOWÓD: protokół/
  uzasadnienie; SKUTEK: uchylenie/zmiana/stwierdzenie nieważności. Ranking uchybień wg
  wagi i szansy skuteczności.
- **Zapalnik = stagnacja (klasa E):** kotwica skargi na przewlekłość (ustawa z 17.06.2004,
  art. 2 § 1, art. 4) / KPA art. 37 (ponaglenie) / PPSA art. 55 (bezczynność).
- Brak utrzymywalnej kotwicy (warunki kumulatywne) → `WYCOFANIE` (R5).

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-lex-szukaj` | per teza | normy/przesłanki dla kotwic |
| `danaco-tool-lex-wiernosc` | per cytat | bramki 3, 8 |
| `danaco-tool-sprawa-podgraf` | węzły kotwic | osadzenie w grafie sprawy |
| `danaco-tool-gate-audyt` | `ktore=[0,2,7,8]` | bramki 0 (R1 per kotwicę), 2, 7, 8 |

## Dane wejściowe modułu

`vault.ratio.podstawy_prawne[]` (M1) · `orzecznictwo[]` (M2) · `zgodnosc_konst` (M3) ·
`vault.akta` (W2 — fakty + mapa dowodowa) · `vault.case` (`zdarzenie.data`).

## Dane wyjściowe modułu

`vault.ratio.subsumpcja[]`: per teza `{kotwice_5el[], warianty_ABC[], kontrargumenty[]}` —
KEYSTONE warstwy prawnej; zasila syntezę `kandydaci_linia`.

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **0 (temporalna)** | R1 per kotwicę OK | nie (twarda — STOP kotwicy) |
| 2 (progi P2) | ≥3 kotwice/teza; ≥1 pinpoint dowodowy/kotwicę | nie (KRYTYCZNA) |
| 7 (spójność) | spójność kotwic w grafie sprawy | nie |
| 8 (wierność) | cytaty norm/orzeczeń 1:1 | nie |

## Uwagi implementacyjne

- **KEYSTONE:** błąd temporalny w normie kotwicy = KEYSTONE FAIL → dlatego R1 MUSI być
  wykonany w M1 *i* powtórzony per kotwicę tutaj.
- Kotwica niekompletna (brak ogniwa) ≠ kotwica słaba — niekompletna jest blokadą bramki 2.
- `ogniwo_najslabsze` jest danymi wejściowymi do formuły S w strategii (P8) — nie pomijać.

## Powiązania

- Poprzedni: [`danaco-mod-zgodnosc.md`](danaco-mod-zgodnosc.md) · Następny: [`danaco-mod-argumentacja.md`](danaco-mod-argumentacja.md)
- Learning: [`../learning/kotwica-5-elementowa.md`](../learning/kotwica-5-elementowa.md) · [`../learning/metryki-temporalne.md`](../learning/metryki-temporalne.md)
- Kontrakt: [`../../../contracts/danaco-contract-ratio.md`](../../../contracts/danaco-contract-ratio.md) (M4 KEYSTONE)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
