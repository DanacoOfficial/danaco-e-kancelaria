---
name: danaco-forum
user-invocable: false
description: >
  Komponent etapu case (M2): ustala drogę sądową i jej dopuszczalność, reżim procesowy, właściwość rzeczową i miejscową z podstawą prawną, tryb postępowania, klasyfikację pisma wszczynającego oraz zdarzenie.data (R1 SENTINEL-TEMPORALNY). Stawia fundament proceduralny całego pipeline'u i strzeże bramki 0 (reżim i dopuszczalność — KRYTYCZNA). Sprzężony zwrotnie z kosztami (M3): WPS jest progiem właściwości rzeczowej (art. 17 pkt 4 KPC), więc forum i koszty oddziałują na siebie.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-forum

## Identyfikator kanonalny

```
danaco-forum
```

Alias: `skill` · Etap macierzysty: `danaco-case` · Moduł: `danaco-mod-wlasciwosc`
Kontrakt wywołania: [`contract.md`](contract.md)

---

## Rola

Komponent **forum sprawy**: ustala drogę sądową (dopuszczalność), reżim procesowy,
właściwość sądu (rzeczową i miejscową) z podstawą prawną, tryb postępowania, klasyfikację
pisma wszczynającego oraz `zdarzenie.data` (R1 SENTINEL-TEMPORALNY) — stawia fundament
proceduralny całego pipeline. Strzeże **bramki 0** (reżim i dopuszczalność — KRYTYCZNA).

---

## Etap i moduł

Etap: `danaco-case` | Moduł: `danaco-mod-wlasciwosc` (M2 z M4)

Forum jest sercem ramowania procesowego: błąd właściwości lub dopuszczalności jest błędem
kaskadowym (pismo do niewłaściwego sądu = odrzucenie, art. 199 KPC). Sprzężony z M3
(koszty/WPS): WPS jest progiem właściwości rzeczowej (art. 17 pkt 4 KPC), więc forum i
koszty oddziałują zwrotnie (M2↔M3).

---

## Warunek aktywacji

| Wywołanie | Aktywacja | Zakres |
|---|---|---|
| **BAZOWE** (nowa sprawa) | ZAWSZE | Pełne ustalenie reżimu, właściwości, trybu, `zdarzenie.data` |
| **DELTA** | ZAWSZE | Weryfikacja: czy zapalnik zmienia reżim/instancję/sąd (środek zaskarżenia → inna instancja → inny sąd) |

---

## Wywołanie

Wywoływany przez `danaco-agent-case` po `danaco-wszczecie` (M1), na bazie delegatury
kontraktu agenta.

```
BIEG BAZOWY:
  danaco-agent-case → [danaco-forum / M2]
    1. dopuszczalność drogi sądowej (art. 2 KPC; art. 199 §1 pkt 1)
    2. właściwość rzeczowa  (art. 16–17 KPC; art. 3 PPSA)  ← READ vault.case.strony
    3. właściwość miejscowa (art. 27; wyjątki 31–46 KPC)
    4. tryb + klasyfikacja pisma + R1 zdarzenie.data
    5. danaco-tool-lex-szukaj/pakiet + danaco-tool-lex-wiernosc (prowenancja cytatu)
    6. danaco-tool-gate-audyt → BRAMKA 0

DELTA:
  danaco-agent-case → [danaco-forum / M2 weryfikacja]
    1. READ vault.case.rezim_procesowy
    2. czy zapalnik zmienia reżim/instancję/sąd/tryb? → KORYGUJ; inaczej UTRZYMAJ
```

---

## Wejście / Wyjście

### Wejście
```
vault.case.strony        (z M1 — miejsce zam./siedziba pozwanego → właściwość miejscowa)
prompt.rodzaj_sprawy     (reżim wstępny)
akta.przedmiot_sporu     (charakter roszczenia → droga sądowa, WPS wstępna)
vault.case.rezim_procesowy (delta — READ poprzedniego wyniku)
```

### Wyjście
```
vault.case.rezim_procesowy {
  droga_sadowa            : DOPUSZCZALNA|NIEDOPUSZCZALNA + podstawa
  wlasciwosc_rzeczowa     : {sad: SR|SO|WSA|NSA, podstawa}
  wlasciwosc_miejscowa    : {okreg, typ: ogolna|przemienna|wylaczna|umowna, podstawa}
  tryb                    : zwykly|nakazowy|upominawczy|EPU|nieprocesowy|admin
  klasyfikacja_pisma      : pozew|wniosek|skarga|odwolanie
  instancja               : I|II|kasacyjna|WSA|NSA
  zdarzenie_data          : YYYY-MM-DD              (R1 — obowiązkowe)
  podstawa_dopuszczalnosci: cytat z pinpointem
}
```

### Zależności
| Kierunek | Element | Relacja |
|---|---|---|
| Konsumuje | `vault.case.strony` (M1) | adres pozwanego → właściwość miejscowa |
| Sprzężenie zwrotne | `danaco-koszty` (M3) | WPS przez próg 100 000 zł → rewizja właściwości rzeczowej |
| Produkuje dla | `danaco-korelacje` (M4) | przedmiot/podstawa → test trójelementowy res iudicata |
| Produkuje dla | etap `ratio` | `zdarzenie_data` → walidacja intertemporalna każdej normy (R1) |
| Narzędzia | `danaco-tool-lex-szukaj/-pakiet/-wiernosc`, `danaco-tool-gate-audyt` | READ + bramka 0 |

---

## Zasady specyficzne

1. **Najpierw „czy sąd", potem „który sąd".** Dopuszczalność drogi sądowej (art. 2 KPC)
   poprzedza pytanie o właściwość. Niedopuszczalność = odrzucenie pozwu (art. 199 § 1 pkt 1).

2. **WPS = próg właściwości rzeczowej.** SR to zasada (art. 16); SO to wyjątek (art. 17:
   WPS > 100 000 zł, prawa niemajątkowe, prawa autorskie/prasowe). Dlatego M2 i M3 są
   sprzężone — zmiana WPS może zmienić sąd. Forum NIE zamyka właściwości rzeczowej, dopóki
   M3 nie potwierdzi WPS.

3. **R1 SENTINEL-TEMPORALNY — `zdarzenie.data` obligatoryjna.** Prawo stosuje się wg stanu
   z chwili zdarzenia (*tempus regit actum*; art. XXVI–XXVII Przep. wprow. KC), nie
   orzekania. `zdarzenie.data` musi być zarejestrowana PRZED przekazaniem do ratio — brak =
   blokada bramki 0. Ratio waliduje per każdą normę, czy obowiązywała w tej dacie.

4. **Prowenancja cytatu.** Każda podstawa właściwości/dopuszczalności = wywołanie bazy LEX
   (`danaco-tool-lex-szukaj`) + weryfikacja wierności 1:1 (`danaco-tool-lex-wiernosc`).
   Cytat „z pamięci" jest niedopuszczalny.

5. **Pułapka kognicji „administracyjno-cywilnej".** Sprawy z elementem publicznym, ale o
   charakterze cywilnym (np. roszczenie odszkodowawcze od Skarbu Państwa) → droga sądowa
   cywilna. Błąd = odrzucenie pozwu i utrata terminu. Wymaga twardej decyzji, nie
   uznaniowej.

6. **Bramka 0 NIE podlega pominięciu.** FAIL bramki 0 = STOP etapu (nie eksportujemy
   sprawy z nieustaloną właściwością). Retry ×3, potem 3-strike → takeover.

---

## Metodyka (learning) — anatomia forum

```
KROK 1  DROGA SĄDOWA   czy w ogóle sąd (powszechny/admin/karny)?  art. 2 KPC
KROK 2  WŁAŚCIWOŚĆ RZECZ.  który szczebel?  SR-zasada (16) / SO-wyjątek (17)
KROK 3  WŁAŚCIWOŚĆ MIEJSC.  który okręg?  ogólna (27) / przemienna (31–37) /
                            wyłączna (38–42) / umowna (46)
KROK 4  TRYB           zwykły/nakazowy/upominawczy/EPU/nieprocesowy/admin
KROK 5  PISMO          pozew/wniosek/skarga/odwołanie (zależne od trybu)
KROK 6  R1             zdarzenie.data → vault (walidacja intertemporalna w ratio)
```

Wzorzec myślenia: właściwość miejscowa **przemienna** jest narzędziem strategicznym —
powód MOŻE wybrać sąd korzystniejszy (miejsce wykonania umowy, art. 34; miejsce zdarzenia
szkodzącego, art. 35). Forum nie tylko ustala właściwość — wskazuje pole wyboru.

Kontrprzykład: ustalić „sąd właściwy: SR w X" tylko na podstawie adresu pozwanego, gdy
spór dotyczy nieruchomości — wówczas właściwość jest **wyłączna** (art. 38: sąd położenia
nieruchomości), wybór ogólny jest błędem skutkującym przekazaniem sprawy.

---

## Powiązania

- Moduł źródłowy: [`../../../stages/case/modules/danaco-mod-wlasciwosc.md`](../../../stages/case/modules/danaco-mod-wlasciwosc.md)
- Skill etapu: [`../../../stages/case/SKILL.md`](../../../stages/case/SKILL.md) · Agent: [`../../../stages/case/agent.md`](../../../stages/case/agent.md)
- Learning: [`../../../stages/case/learning/forum-i-wlasciwosc.md`](../../../stages/case/learning/forum-i-wlasciwosc.md)
- Sąsiednie: [`../danaco-wszczecie/SKILL.md`](../danaco-wszczecie/SKILL.md) · [`../danaco-koszty/SKILL.md`](../danaco-koszty/SKILL.md) (sprzężenie WPS)
- Kontrakt wywołania: [`contract.md`](contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
