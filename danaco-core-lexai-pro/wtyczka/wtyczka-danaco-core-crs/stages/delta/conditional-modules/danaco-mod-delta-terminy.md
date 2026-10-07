---
name: danaco-mod-delta-terminy
description: >-
  Warunkowy moduł delty prowadzący ciągły monitoring terminów procesowych i
  materialnych jako zabezpieczenie przed prekluzją i utratą uprawnień.
  Identyfikuje termin z nowego dokumentu, klasyfikuje go jako zawity albo
  instrukcyjny, oblicza datę upływu wedle art. 165 KPC i art. 115 KC,
  rejestruje go z alertem dla operatora przy zbliżającym się upływie oraz
  sygnalizuje potrzebę wniosku o przywrócenie terminu (art. 168–172 KPC) w
  razie uchybienia. Wspiera też test terminu skargi na przewlekłość.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — danaco-mod-delta-terminy

> Powiązania: [`README.md`](README.md) · [`../stagnacja-procesowa.md`](../stagnacja-procesowa.md) · [`../SKILL.md`](../SKILL.md)

## Przynależność
Etap: danaco-delta (moduł warunkowy) | Kategoria: OSOBNA (nie część re-runu) | Sekwencja: monitoring ciągły

## Cel
Monitoring terminów procesowych i materialnych — rejestracja terminu z nowego dokumentu i alert dla
operatora, gdy zbliża się upływ. Zabezpieczenie przed prekluzją i utratą uprawnień.

## Warunek aktywacji
```
IF termin_procesowy.aktywny = TRUE
   AND dni_do_uplywu <= [N]      (próg konfigurowalny — np. 7 dni przed upływem)
THEN run danaco-mod-delta-terminy
```
WARUNKOWY — wyzwala się sam przy skanie terminów; biegnie niezależnie od re-runu.

## Skille (bieg bazowy)
— (moduł delta-only; w biegu bazowym rejestracja terminów należy do etapu case)

## Skille (delta) — czynności punktowe
```
1. Identyfikacja terminu z nowego dokumentu (zarządzenie/postanowienie/pismo — data + długość).
2. Klasyfikacja: TERMIN procesowy (zawity / instrukcyjny) vs. MATERIALNY (przedawnienie, prekluzja).
   → zawity: uchybienie = utrata czynności (możliwe przywrócenie — art. 168 KPC).
   → instrukcyjny: uchybienie bez skutku prekluzyjnego, ale sygnalizowane.
3. Obliczenie daty upływu (art. 165 KPC — sposób liczenia; art. 115 KC — koniec terminu).
4. REJESTRACJA + ALERT operatora (danaco-tool-terminy-rejestr).
5. (Warunkowo) sygnał o potrzebie wniosku o PRZYWRÓCENIE terminu (art. 168–172 KPC), jeśli uchybiono.
```

## Narzędzia
| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| danaco-tool-terminy-rejestr | {termin, data_uplywu, typ} | rejestracja + alert |
| danaco-tool-terminy-skanuj | {sprawa_id} | wykrycie zbliżających się terminów |
| danaco-tool-lex-pakiet | {akt:"KPC", art:"165,168,169,172"} | brzmienie 1:1 (bramka 3) |

## Dane wejściowe modułu
```
nowy_dokument (data, treść terminu) · vault.case (terminy istniejące) · prog_N (konfiguracja)
```

## Dane wyjściowe modułu
```
danaco-agent-vault-delta: sekcja delta-mod-terminy
  { termin: {opis, data_uplywu, typ, dni_pozostalo}, alert_operatora: TRUE, przywrocenie?: {...} }
ALERT (KANAŁ 1/Hub): powiadomienie operatora
```

## Bramki per-modułowe
| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| 1 terminy | termin obliczony i zarejestrowany | nie do pominięcia (KRYTYCZNA) |

## Uwagi implementacyjne
- Termin zawity uchybiony = ryzyko nieodwracalne (prekluzja). Moduł jest „strażnikiem" — fałszywy alarm
  jest tańszy niż przeoczony termin.
- Liczenie terminów: art. 165 KPC (nadanie w placówce = zachowanie), art. 115 KC (sobota/niedziela/święto
  → następny dzień roboczy). Brzmienie z bazy LEX, nie z pamięci.
- Stagnacja (klasa E) korzysta z tego modułu do testu terminu wniesienia skargi na przewlekłość.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
