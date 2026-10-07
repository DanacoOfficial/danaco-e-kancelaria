---
name: danaco-doreczenia
user-invocable: false
description: >-
  Komponent zamykający etap redakcji (M6 z 6) w pipeline Danaco Core CRS. Wybiera kanał doręczenia w zależności od reżimu i adresata (e-Doręczenia / Portal Informacyjny / EPU / poczta tradycyjna), wykonuje obligatoryjny pięciopozycyjny checklist formalny przed wysyłką (kompletność pisma, podpis, opłata, odpisy art. 128 KPC, załączniki) i rejestruje termin potwierdzenia odbioru, ustawiając alert braku UPO po 14 dniach. Działa po finale DanacoGate 0–9; bramka 1 (termin doręczenia) KRYTYCZNA.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# SKILL.md komponentu: danaco-doreczenia

> Etap: [`danaco-redakcja`](../../../stages/redakcja/SKILL.md) · Moduł: [`danaco-mod-doreczenia` (M6)](../../../stages/redakcja/modules/danaco-mod-doreczenia.md) · Kontrakt wywołania: [`contract.md`](./contract.md)
> Kanał per reżim (e-Doręczenia / Portal / EPU / tradycyjne) · rejestracja terminu · bramka **1** (KRYTYCZNA).

---

## Identyfikator kanonalny

`danaco-doreczenia`

Alias kanonu: `skill`. Komponent zamykający etap redakcji — wybór kanału doręczenia, checklist
formalny, rejestracja terminu potwierdzenia.

---

## Rola

`danaco-doreczenia` wybiera **kanał doręczenia** per reżim i adresat, wykonuje **checklist formalny**
przed wysyłką oraz **rejestruje termin** potwierdzenia odbioru w harmonogramie procesowym.

### Rozwinięcie roli i celu (metodyka)

Doręczenie nie jest czynnością techniczną — jest **zdarzeniem procesowym**. Od daty doręczenia biegną
terminy (np. apelacja — 2 tygodnie od doręczenia uzasadnienia, art. 369 KPC). Zły kanał = **ryzyko
bezskuteczności wniesienia**. Dla podmiotów publicznych e-Doręczenia są **obowiązkowe** (ustawa z
18.11.2020 o doręczeniach elektronicznych); pismo wniesione kanałem innym niż wymagany może być
uznane za niewniesione.

`danaco-doreczenia` dobiera kanał **zgodny z reżimem**, weryfikuje kompletność pisma (checklist
obligatoryjny) i **rejestruje termin** potwierdzenia, ustawiając alert na wypadek braku UPO po 14
dniach (domniemanie doręczenia). To ostatnie ogniwo łańcucha redakcji — bez skutecznego doręczenia
nawet najlepsze pismo nie wywołuje skutku procesowego.

> **Pozycja w pipeline.** M6 działa **po finale DanacoGate 0–9** dla samego pisma — pismo musi być
> gotowe i dopuszczone, zanim zostanie doręczone. Bramka 1 (termin doręczenia) jest jednak też
> częścią finału; zgodność musi być zachowana w obu miejscach.

---

## Etap i moduł

Etap: `danaco-redakcja` | Moduł: `danaco-mod-doreczenia` (**M6 z 6**) | Bramka modułowa: **1**
(termin doręczenia — KRYTYCZNA).

---

## Warunek aktywacji

**ZAWSZE** (ostatni moduł — pismo musi zostać doręczone).

| Ścieżka | Aktywacja |
|---|---|
| **BIEG BAZOWY** | ZAWSZE — gotowe pismo doręczane właściwym kanałem |
| **DELTA** | doręczenie nowego pisma delta właściwym kanałem; jeśli **UTRZYMAJ** (brak pisma) — M6 pomijany; termin potwierdzenia rejestrowany jak w biegu bazowym, gdy pismo powstało |

---

## Wywołanie

```
# Sekwencja bazowa (M6 — doręczenia):
1. USTAL kanał per reżim (vault.case.reżim_procesowy + typ adresata)
2. danaco-tool-doreczenia-pakiet(READ) → przygotuj pakiet e-doręczeń (per kanał)
3. WYKONAJ checklist przed wysyłką (5 pozycji — wszystkie TAK)
4. danaco-tool-doreczenia-rejestr(WRITE) → data + kanał + adresat + status
5. danaco-tool-terminy-rejestr(WRITE)    → termin potwierdzenia → harmonogram + alert 14 dni
6. danaco-tool-gate-audyt(bramka 1)      → termin doręczenia w biegu (nieprzekroczony)
```

```
# Sekwencja delta (delta-M6):
- doręczenie nowego pisma delta per właściwy kanał
- UTRZYMAJ (brak pisma) → M6 pomijany
- termin potwierdzenia rejestrowany jak w biegu bazowym
```

---

## Wejście / Wyjście

### Wejście

| Źródło | Zawartość |
|---|---|
| `vault.redakcja.pismo` | gotowy artefakt (po finale 0–9) |
| `vault.case.reżim_procesowy` | wybór kanału |
| `vault.case.strony` | adresat |
| `vault.case.terminy` | deadline (bramka 1) |

### Wyjście

```
vault.redakcja.doreczenia = {
  kanal: "e-Doręczenia | Portal | EPU | tradycyjne",
  data_wysylki: "ISO-8601",
  adresat: "...",
  termin_potwierdzenia: "ISO-8601",
  zarejestrowane: true,
  alert_brak_upo_14dni: true
}
```

### Zależności

- **Wejściowe:** `vault.redakcja.pismo` (po finale), `vault.case` (reżim, strony, terminy).
- **Wyjściowe:** harmonogram procesowy (`terminy-rejestr`), KANAŁ 2 (log doręczenia), alert operatora.
- **Narzędzia:** `danaco-tool-doreczenia-pakiet`, `danaco-tool-doreczenia-rejestr`,
  `danaco-tool-terminy-rejestr`, `danaco-tool-gate-audyt`.

---

## Dobór kanału per reżim i typ adresata

```
e-Doręczenia (ustawa z 18.11.2020 o doręczeniach elektronicznych):
    obowiązkowe dla podmiotów publicznych (sądy, organy adm.)
    skrzynka adresata weryfikowana w rejestrze (PURDE/BAE)
Portal Informacyjny / Sąd Online (sądy powszechne):
    upload przez system e-filing; potwierdzenie: urzędowe poświadczenie odbioru (UPO)
EPU (Elektroniczne Postępowanie Upominawcze):
    wyłącznie elektroniczne postępowanie upominawcze (art. 505²⁸–505³⁷ KPC, Dział VIII)
Tradycyjne (poczta polecona za potwierdzeniem):
    gdy brak kanału elektronicznego lub adresat to osoba fizyczna bez skrzynki
```

## Checklist przed wysyłką (obligatoryjna)

```
[ ] Pismo kompletne (A–G lub A–D) — wszystkie sekcje obecne
[ ] Podpis (kwalifikowany podpis elektroniczny lub odręczny)
[ ] Opłata sądowa uiszczona (dowód wpłaty / e-płatność — per bramka 1)
[ ] Liczba egzemplarzy: oryginał + odpisy dla każdej strony + sąd (art. 128 KPC)
[ ] Załączniki wymienione w G i fizycznie dołączone
```

## Rejestracja doręczenia

```
→ danaco-tool-doreczenia-rejestr: data wysyłki + kanał + adresat + status
→ termin potwierdzenia odbioru + wpis do harmonogramu procesowego (terminy-rejestr)
→ alert operatora gdy brak UPO po 14 dniach (domniemanie doręczenia)
```

---

## Metodyka (learning) — jak myśleć jak dyspozytor doręczeń

### Wzorzec rozumowania (kanał → checklist → termin)

```
sytuacja:  apelacja, adresat = Sąd Okręgowy (podmiot publiczny), reżim KPC
           ↓
1. KANAŁ:     podmiot publiczny → e-Doręczenia / Portal Informacyjny (obowiązkowy elektroniczny)
2. CHECKLIST: pismo A–G kompletne · podpis kwalifikowany · opłata uiszczona ·
              odpisy (art. 128 KPC) · załączniki dołączone — wszystkie TAK
3. REJESTRACJA: data wysyłki + UPO oczekiwane; termin apelacji liczony od doręczenia uzasadnienia
4. ALERT:     brak UPO po 14 dniach → domniemanie doręczenia → powiadom operatora
```

### Kontrprzykład (czego NIE robić)

> Apelacja do sądu (podmiot publiczny) wysłana **pocztą tradycyjną**, gdy obowiązuje kanał
> elektroniczny. — **ryzyko bezskuteczności**: pismo może być uznane za niewniesione. Kanał musi być
> zgodny z reżimem i statusem adresata, nie wybrany dowolnie.

### Pułapki

- **Zły kanał** = ryzyko bezskuteczności — e-Doręczenia obowiązkowe dla podmiotów publicznych.
- **Brak odpisów** (art. 128 KPC) = wezwanie do uzupełnienia braku — opóźnia bieg sprawy.
- **Brak UPO po 14 dniach** — domniemanie doręczenia; alert operatora obligatoryjny.

---

## Zasady specyficzne

1. **Kanał zgodny z reżimem** — e-Doręczenia obowiązkowe dla podmiotów publicznych; zły kanał =
   ryzyko bezskuteczności.
2. **Checklist 5-pozycyjny obligatoryjny** — wszystkie pozycje TAK przed wysyłką.
3. **Domniemanie doręczenia po 14 dniach bez UPO** — alert operatora obowiązkowy.
4. **Art. 128 KPC** — liczba odpisów = każda strona + sąd; brak = wezwanie do uzupełnienia.
5. **M6 po finale 0–9** — pismo musi być dopuszczone przed doręczeniem; bramka 1 zgodna w M6 i finale.
6. **Doręczenie jako zdarzenie procesowe** — od daty doręczenia biegną terminy (rejestracja w
   harmonogramie obowiązkowa).

---

## Powiązania

- Moduł: [`../../../stages/redakcja/modules/danaco-mod-doreczenia.md`](../../../stages/redakcja/modules/danaco-mod-doreczenia.md)
- Etap: [`../../../stages/redakcja/SKILL.md`](../../../stages/redakcja/SKILL.md)
- Kontrakt etapu: [`../../../contracts/danaco-contract-redakcja.md`](../../../contracts/danaco-contract-redakcja.md) (M6)
- Pismo (wejście): [`../danaco-studio/SKILL.md`](../danaco-studio/SKILL.md) (M5 — gotowy artefakt)
- Terminy (infra/specjalistyczne): `danaco-tool-terminy-rejestr` (harmonogram procesowy)
- Kontrakt wywołania: [`contract.md`](./contract.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
