---
name: danaco-tool-prognoza
description: >-
  Narzędzie MCP — liczy prognozę i scenariusze sporu: wartość oczekiwaną (EV), rozkład trzech
  wyników oraz BATNA, z profilem ryzyka ogona (scenariusz P95). Na wejściu przyjmuje katalog
  sprawy, opcjonalnie portfolio historyczne, WPS oraz koszty własne i przeciwnika, na wyjściu
  zwraca rozkład wygrana/częściowa/oddalenie, wartość oczekiwaną, BATNA i najgorszy scenariusz
  kosztowy. Zapisuje wynik w vault strategii jako wejście do analizy ugodowej.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-prognoza — specyfikacja narzędzia

> Kalkulacja **prognozy i scenariuszy** — wartość oczekiwana sporu (EV), 3 scenariusze,
> BATNA, z **profilem ryzyka ogona (R4 — RYZYKO-OGONA)**.

---

## 1. Tożsamość narzędzia

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-prognoza` |
| **Alias rozpoznawczy** | `tool` |
| **Alias engine (underscore)** | `prognoza_ilosciowa` *(rodzina `prognoza_`)* |
| **Rodzina** | SPECJALISTYCZNE (silnik etapu **strategia**, M4) |
| **Tryb** | **RW** (zapisuje sekcję `prognoza_ilosciowa` + ślad w logu) |
| **Powiązany etap / komponent** | **strategia** · `danaco-mod-prognoza` (M4) · komponent `danaco-prognoza` |
| **Bramki** | **7** · **9** |

---

## 2. Cel i rola (metodyka)

Prognoza składa **wartość oczekiwaną sporu** z trzech składników:

1. **siła grafu** (armata główna — `S = 0.4·min(ogniwa) + 0.6·geom-EV`, P8);
2. **historyczny rozkład wyników** (pętla wyników — zawężony do reżimu/profilu sprawy);
3. **WPS + koszty** (własne i przeciwnika).

Wynik to rozkład `{wygrana pełna / częściowa / oddalenie}`, wartość oczekiwana i BATNA
(*Best Alternative To a Negotiated Agreement*) — wejście do analizy ugodowej.

### Profil ryzyka ogona (R4)

Wartość oczekiwana nie wystarcza — sprawa o korzystnym EV może mieć **katastrofalny
ogon** (np. niska szansa, lecz ruina kosztowa przy przegranej). R4 wymusza ujawnienie
**najgorszego scenariusza** (P5/P95), nie tylko średniej. Decyzja procesowa zależy od
ogona, nie od mediany.

### Podstawa metodyczna

- **WPS (wartość przedmiotu sporu)** — art. 19–26 KPC; baza opłat i ryzyka kosztowego.
- **Koszty procesu** — art. 98 i n. KPC (zasada odpowiedzialności za wynik); ryzyko
  zwrotu kosztów przeciwnikowi przy przegranej = istota ogona.

---

## 3. Parametry wejściowe

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `katalog_sprawy` | `string (path)` | **TAK** | Ścieżka repo sprawy. |
| `sygnatura` | `string` | **TAK** | Sygnatura sprawy. |
| `katalog_portfela` | `string (path)` | nie | Portfolio dla historycznego rozkładu (pętla wyników). |
| `wps` | `number` | nie | Wartość przedmiotu sporu (override; domyślnie z metryki). |
| `koszt_wlasny` | `number` | nie | Koszt własny prowadzenia. |
| `koszt_przeciwnika` | `number` | nie | Koszt przeciwnika (ryzyko zwrotu). |

**Format wejścia:** JSON.

---

## 4. Format wyjścia (koperta)

```json
{ "ok": true, "wersja": "1.0", "ostrzezenia": [], "dane": {
  "rozklad": {"wygrana_pelna": 0.45, "wygrana_czesciowa": 0.30, "oddalenie": 0.25},
  "wartosc_oczekiwana": 128000.0,
  "batna": 128000.0,
  "ryzyko_ogona": {"scenariusz_p95_strata": -86000.0,
                   "opis": "Oddalenie + zwrot kosztów przeciwnika"},
  "skladniki": {"sila_grafu_S": 0.71, "historia_n": 14, "wps": 250000.0}
}}
```

Brak grafu i historii → `{"_brak": true}` w `dane` (prognoza niemożliwa — uzupełnij
armatę / portfolio).

---

## 5. Kody błędów

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `E_PROGNOZA_001` | Brak armaty głównej (siła grafu niepoliczona) | wymuszenie strategia M2 (armata). |
| `E_PROGNOZA_002` | Brak WPS (parametr i metryka puste) | wymuszenie ustalenia WPS (case M3). |
| `E_PROGNOZA_003` | Brak historii portfela | prognoza na samej sile grafu — ostrzeżenie (niższa pewność). |
| `BRAK_UPRAWNIEN_ZAPISU` | Token RO próbuje zapisu | odmowa (RW). |

---

## 6. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| idempotentność | TAK (dla tych samych wejść; zapis nadpisuje sekcję `prognoza_ilosciowa`) |
| timeout | 20 000 ms |
| retry | NIE |
| efekty uboczne | zapis `vault.strategia.prognoza` + ślad w `danaco-log` |

---

## 7. Zależności

- **Repo:** wejście `vault.strategia.armata` (siła S) + metryka WPS; wyjście
  `vault.strategia.prognoza`.
- **Pętla wyników:** `wynik_zapisz` / kalibracja — historyczny rozkład per reżim/profil.
- **Narzędzia:** karmi `danaco-tool-ugoda` (BATNA = EV sporu).
- **Hub:** brak bezpośredniej (dane lokalne).

---

## 8. Reguły brzegowe i uwagi metodyczne (learning)

- **EV bez ogona kłamie.** Zawsze raportuj scenariusz P95 (R4) — to on decyduje, czy
  ryzyko jest do udźwignięcia.
- **Historia zawężona, nie globalna.** Rozkład liczony per reżim/profil sprawy; globalny
  uśredniłby niewspółmierne sprawy.
- **BATNA = wejście do ugody.** Prognoza dostarcza BATNĘ; widełki ugodowe liczy
  `danaco-tool-ugoda`.

> **Jak myśleć jak prawnik:** klient pyta „wygramy?". Odpowiedź to nie „tak/nie", lecz
> rozkład: ile szans na ile, ile kosztuje przegrana w najgorszym wariancie. Prognoza
> zamienia intuicję w liczbę — z jawnym ogonem.

**Powiązania:** `../../stages/strategia/modules/danaco-mod-prognoza.md` ·
`../../stages/strategia/learning/prognoza-ilosciowa.md` ·
`../../stages/strategia/learning/model-sily-linii.md` · `danaco-tool-ugoda.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
