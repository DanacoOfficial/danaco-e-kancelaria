---
name: danaco-mod-wlasciwosc
description: >-
  Moduł wykonawczy M2 etapu case, weryfikujący dopuszczalność drogi sądowej
  oraz ustalający reżim procesowy i właściwość sądu — rzeczową (SR/SO wedle
  progu WPS 100 000 zł, art. 16–17 KPC) i miejscową (ogólna, przemienna,
  wyłączna, umowna). Ustala datę zdarzenia zgodnie z zasadą tempus regit actum
  (R1 sentinel-temporalny) oraz tryb postępowania i rodzaj pisma
  wszczynającego. Stanowi fundament pipeline pod rygorem bramki 0 — błąd
  tutaj skutkuje błędem kaskadowym w kolejnych etapach.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Moduł — Właściwość i dopuszczalność

## Przynależność

Etap: `danaco-case` | Sekwencja: **M2 z M4** | Bramka: **0 (reżim i dopuszczalność — KRYTYCZNA)**

## Cel

Weryfikacja drogi sądowej, ustalenie reżimu procesowego oraz właściwości sądu
(rzeczowej i miejscowej) z podstawą prawną. Ustalenie `zdarzenie.data` (R1
SENTINEL-TEMPORALNY). To moduł, który **stawia fundament całego pipeline** — błąd tu =
błąd kaskadowy.

## Warunek aktywacji

ZAWSZE (bieg bazowy). W delta: weryfikacja, czy zapalnik nie zmienia reżimu / właściwości
(środek zaskarżenia = inna instancja, inny sąd).

---

## Metodyka (learning) — anatomia właściwości

### A. Dopuszczalność drogi sądowej — pierwsze pytanie

Zanim zapytamy „który sąd", pytamy „czy w ogóle sąd". Droga sądowa (art. 2 KPC)
obejmuje sprawy cywilne. Niedopuszczalność = odrzucenie pozwu (art. 199 § 1 pkt 1 KPC).
Granica między kognicją sądu powszechnego, administracyjnego i szczególnego bywa subtelna:

```
  Spór ze stosunku cywilnoprawnego        → sąd powszechny (KPC)
  Decyzja administracyjna organu          → WSA → NSA (PPSA art. 3 §2)
  Sprawa karna                            → sąd karny (KPK)
  Pułapka: sprawa z elementem publicznym, ale o charakterze cywilnym
           (np. roszczenie odszkodowawcze od SP) → DROGA SĄDOWA cywilna
```

### B. Właściwość rzeczowa — który szczebel

```
  ZASADA:  Sąd Rejonowy (SR) — właściwość ogólna (art. 16 KPC)
  WYJĄTEK: Sąd Okręgowy (SO) — art. 17 KPC:
            • WPS > 100 000 zł (pkt 4)
            • prawa niemajątkowe i łącznie z nimi majątkowe (pkt 1)
            • ochrona praw autorskich, prawa prasowego (pkt 2–3)
            • inne wymienione w art. 17
  ADMIN:   organ I instancji → WSA → NSA (PPSA art. 13, art. 3 §2)
```

Reguła praktyczna: **WPS jest progiem właściwości rzeczowej** — dlatego M2 i M3
(koszty/WPS) są sprzężone; błędna WPS może oznaczać błędny sąd.

### C. Właściwość miejscowa — który okręg

```
  OGÓLNA (art. 27 KPC):    miejsce zamieszkania/siedziby POZWANEGO
  PRZEMIENNA (art. 31–37):  powód MOŻE wybrać — np. miejsce wykonania umowy (art. 34),
                            miejsce zdarzenia szkodzącego (art. 35)
  WYŁĄCZNA (art. 38–42):    bezwzględna — np. nieruchomość: sąd jej położenia (art. 38)
  UMOWNA (art. 46):         prorogatio fori — umowa stron, w granicach dopuszczalności
```

### D. Reżim intertemporalny — R1 SENTINEL-TEMPORALNY (krytyczne)

Prawo stosuje się wg stanu z **chwili zdarzenia**, nie orzekania (*tempus regit actum*;
art. XXVI–XXVII Przep. wprow. KC). Agent ustala `zdarzenie.data` i rejestruje ją w vault.
**Ratio waliduje per każdą normę**, czy obowiązywała w dacie zdarzenia. Przykład pułapki:
roszczenie ze zdarzenia z 2017 r. — nie stosujemy znowelizowanej w 2018 r. reguły
przedawnienia bez analizy przepisów przejściowych. Niezgodność = FAIL bramki 0.

### E. Tryb postępowania

```
  zwykły · nakazowy (art. 485 KPC — dokument urzędowy/zaakceptowany rachunek/weksel)
  upominawczy (art. 497¹ i n.) · EPU (e-sąd, roszczenia pieniężne)
  nieprocesowy (art. 506 i n.) · administracyjny
```

Tryb determinuje formę pisma wszczynającego: pozew / wniosek / skarga / odwołanie.

---

## Skille (bieg bazowy)

1. **Dopuszczalność drogi sądowej** per reżim (art. 2 KPC; art. 199 § 1 pkt 1).
2. **Właściwość rzeczowa:** SR/SO/WSA/NSA z podstawą (art. 16–17 KPC; art. 3 PPSA);
   reguła SR-zasada / SO przy WPS > 100 000 zł i sprawach art. 17.
3. **Właściwość miejscowa:** ogólna (art. 27) + wyjątki — przemienna (31–37),
   wyłączna (38–42), umowna (46).
4. **Postępowanie administracyjne:** organ I inst. → WSA → NSA (PPSA art. 13, 3 §2).
5. **Tryb postępowania:** zwykły / nakazowy / upominawczy / EPU / nieprocesowy / admin.
6. **Klasyfikacja pisma wszczynającego:** pozew / wniosek / skarga / odwołanie.
7. **Zdolność procesowa i sądowa** stron (art. 64–65 KPC; art. 33¹ KC — ułomne osoby
   prawne).
8. **R1 — ustalenie `zdarzenie.data`** i walidacja intertemporalna.
9. **Normy ukryte:** przepisy o właściwości szczególnej mogące zmienić sąd właściwy.
10. Weryfikacja skuteczności wcześniejszych doręczeń wstępnych.

## Skille (delta) — weryfikacja per moduł

- Czy zapalnik zmienia reżim? (środek zaskarżenia → inna instancja / inny sąd) → `KORYGUJ`.
- Czy nowe okoliczności uruchamiają właściwość szczególną / zmieniają tryb? → `KORYGUJ`.
- Klasa C: aktualizacja instancji i sądu (np. SR I inst. → SO II inst. apelacja).

---

## Narzędzia

| Narzędzie | Wywołanie | Cel w module |
|---|---|---|
| `danaco-tool-lex-szukaj` | READ | Normy o właściwości i dopuszczalności |
| `danaco-tool-lex-pakiet` | READ | Pakiet norm procesowych per reżim |
| `danaco-tool-lex-wiernosc` | READ | Weryfikacja cytatu 1:1 z bazy LEX (prowenancja) |
| `danaco-tool-gate-audyt` | weryfikacja | Bramka **0** (reżim i dopuszczalność) |

## Dane wejściowe modułu

```
vault.case.strony (z M1) · rodzaj sprawy + cel z promptu · akta wejściowe (przedmiot sporu)
```

## Dane wyjściowe modułu

```
vault.case.rezim_procesowy {wlasciwosc_rzeczowa, wlasciwosc_miejscowa, tryb,
                            droga_sadowa, podstawa_dopuszczalnosci, zdarzenie_data,
                            klasyfikacja_pisma, instancja}
```

## Bramki per-modułowe

| Bramka | Warunek | Zasada POMINIĘTA |
|---|---|---|
| **0** | Reżim ustalony · droga sądowa DOPUSZCZALNA · właściwość (rzecz.+miejsc.) z podstawą · `zdarzenie.data` zarejestrowana | NIE podlega pominięciu — KRYTYCZNA. FAIL = STOP etapu |

## Uwagi implementacyjne

- WPS (M3) sprzężona z właściwością rzeczową — jeśli M3 zmieni WPS przez próg 100 000 zł,
  M2 wymaga rewizji sądu (sprzężenie zwrotne M2↔M3).
- `zdarzenie.data` jest obligatoryjna PRZED przekazaniem do ratio — brak = blokada bramki 0.
- Pułapka kognicji: sprawy „administracyjno-cywilne" wymagają twardej decyzji o drodze;
  błąd = odrzucenie pozwu i utrata czasu/terminu.

---

## Powiązania

- Skill: [`../SKILL.md`](../SKILL.md) · Agent: [`../agent.md`](../agent.md)
- Poprzedni moduł: [`danaco-mod-inicjacja.md`](danaco-mod-inicjacja.md) · Następny: [`danaco-mod-terminy-koszty.md`](danaco-mod-terminy-koszty.md)
- Learning: [`../learning/forum-i-wlasciwosc.md`](../learning/forum-i-wlasciwosc.md)
- Komponent: `../../../components/case-group/danaco-forum/`

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
