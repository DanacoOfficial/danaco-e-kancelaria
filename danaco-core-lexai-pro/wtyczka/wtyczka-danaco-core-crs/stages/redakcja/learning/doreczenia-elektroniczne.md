---
name: doreczenia-elektroniczne
description: >-
  Dokument edukacyjny (learning 8) etapu redakcja: doręczenie jako zdarzenie procesowe wyznaczające bieg terminów, nie czynność techniczna. Omawia dobór kanału (e-Doręczenia dla podmiotów publicznych, Portal z UPO, EPU dla postępowania upominawczego, poczta tradycyjna) z mapą decyzyjną, checklistę pięciu warunków przed wysyłką i alert 14-dniowy przy braku UPO. Zawiera worked example przekładu metadanych doręczenia z vault na prozę komparycji i adnotację terminowości, wspiera moduł M6.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ⑧ — Doręczenia elektroniczne (e-Doręczenia, Portal, EPU)

> Dokument edukacyjny — M6. Moduł: [`../modules/danaco-mod-doreczenia.md`](../modules/danaco-mod-doreczenia.md)

## 1. Doręczenie jako zdarzenie procesowe

Doręczenie nie jest czynnością techniczną — jest **zdarzeniem procesowym**. Od daty doręczenia
biegną terminy (np. apelacja: 2 tygodnie od doręczenia uzasadnienia — art. 369 KPC). Zły kanał =
ryzyko bezskuteczności wniesienia. Dla podmiotów publicznych e-Doręczenia są **obowiązkowe** — pismo
wniesione kanałem niewłaściwym może być uznane za niewniesione.

## 2. Cztery kanały — kiedy który

```
e-Doręczenia (ustawa z 18.11.2020 o doręczeniach elektronicznych):
    OBOWIĄZKOWE dla podmiotów publicznych (sądy, organy administracji)
    skrzynka adresata weryfikowana w rejestrze (PURDE / BAE)
    skutek: data wpływu na skrzynkę = data doręczenia

Portal Informacyjny / Sąd Online (sądy powszechne):
    upload przez system e-filing
    potwierdzenie: urzędowe poświadczenie odbioru (UPO)

EPU (Elektroniczne Postępowanie Upominawcze):
    WYŁĄCZNIE elektroniczne postępowanie upominawcze (art. 505²⁸–505³⁷ KPC, Dział VIII)
    osobny system, e-pozew, e-nakaz

Tradycyjne (poczta polecona za potwierdzeniem odbioru):
    gdy brak kanału elektronicznego LUB adresat = osoba fizyczna bez skrzynki
    skutek: data odbioru (lub domniemanie po awizo)
```

## 3. Checklist przed wysyłką (obligatoryjna — 5 pozycji)

```
[ ] Pismo kompletne (A–G lub A–D) — wszystkie sekcje obecne
[ ] Podpis (kwalifikowany podpis elektroniczny lub odręczny)
[ ] Opłata sądowa uiszczona (dowód wpłaty / e-płatność — per bramka 1)
[ ] Liczba egzemplarzy: oryginał + odpisy dla każdej strony + sąd (art. 128 KPC)
[ ] Załączniki wymienione w sekcji G i fizycznie dołączone
```

## 4. Rejestracja i domniemanie doręczenia

```
danaco-tool-doreczenia-rejestr → data wysyłki + kanał + adresat + status
danaco-tool-terminy-rejestr    → termin potwierdzenia odbioru → harmonogram procesowy
ALERT operatora: brak UPO po 14 dniach → domniemanie doręczenia (kontrola obligatoryjna)
```

> **Dlaczego alert 14 dni.** Brak UPO nie oznacza, że doręczenie nie nastąpiło — po upływie terminu
> może wejść w grę domniemanie doręczenia (zależnie od kanału i przepisu). Operator musi wiedzieć,
> by nie przegapić biegu terminu liczonego od domniemanej daty doręczenia.

## 5. Mapa decyzyjna kanału

```
adresat publiczny (sąd/organ)?  ──TAK──▶ e-Doręczenia (obowiązkowe)
        │NIE
        ▼
sąd powszechny + Portal dostępny? ─TAK─▶ Portal Informacyjny (UPO)
        │NIE
        ▼
postępowanie upominawcze?        ──TAK──▶ EPU (art. 505²⁸⁺ KPC)
        │NIE
        ▼
osoba fizyczna bez skrzynki?     ──TAK──▶ poczta polecona za potwierdzeniem
```

## 6. Kontrprzykład

> Apelacja do podmiotu publicznego wysłana zwykłą pocztą, mimo dostępnego kanału e-Doręczeń, bez
> potwierdzenia odbioru. **Ryzyko:** uznanie za niewniesioną w terminie + brak dowodu daty wniesienia.
> Bramka 1 FAIL (kanał niezgodny z reżimem / termin niepewny).

## 7. WORKED EXAMPLE — metadane doręczenia z vault → proza redakcyjna pisma

Także doręczenia mają warstwę redakcyjną: kanał i adresy wchodzą do **komparycji (sekcja A)** oraz —
gdy reżim tego wymaga — do **adnotacji o sposobie wniesienia**, a po wysłaniu w **zapis rejestru
biegu terminu**. Tu również obowiązuje reguła przebudowy: vault podaje metadane telegraficznie,
redakcja przekłada je na zdania pisma i precyzyjny zapis procesowy. Błąd na tym poziomie nie jest
stylistyczny — przekłada się wprost na bieg terminu (sekcja 1).

**PRZED (metadane doręczenia z vault, postać robocza):**

```
adresat: Sąd Okręgowy w [miejscowość] — podmiot publiczny
kanal_wymagany: e-Doręczenia (obowiązkowe dla podmiotu publicznego)
nadawca_adres_eDoreczen: AE:PL-00000-00000-XXXXX-00
data_wysylki: 12.06.2026
typ_pisma: apelacja — termin 2 tyg. od doręczenia uzasadnienia (art. 369 KPC)
data_doreczenia_uzasadnienia: 30.05.2026 → termin upływa 13.06.2026
status_UPO: oczekuje
```

**PO — warstwa redakcyjna (komparycja + adnotacja + zapis terminu), poziom ELITARNY:**

> **[A — w komparycji, blok nadawcy:]** [IMIĘ I NAZWISKO STRONY] · zam. [ulica i numer], [kod pocztowy]
> [miejscowość] · PESEL [nr PESEL] · **Adres do e-Doręczeń: AE:PL-00000-00000-XXXXX-00** · Tel.: [numer telefonu].
>
> **[adnotacja o sposobie i terminowości wniesienia — gdy reżim wymaga wykazania zachowania terminu:]**
> Niniejsze pismo wnosi się drogą elektroniczną przez system e-Doręczeń, stosownie do obowiązku
> doręczeń elektronicznych wiążącego w relacji z sądem jako podmiotem publicznym. Apelację wnosi się
> z zachowaniem ustawowego terminu dwóch tygodni, liczonego od dnia doręczenia apelującemu wyroku wraz
> z uzasadnieniem, które nastąpiło w dniu 30 maja 2026 r. (art. 369 § 1 k.p.c.); termin upływa z dniem
> 13 czerwca 2026 r., a pismo zostaje wniesione w dniu 12 czerwca 2026 r., a zatem w terminie.
>
> **[zapis biegu terminu — wynik dla operatora i Hub, nie treść pisma:]** Zarejestrowano wniesienie:
> kanał e-Doręczenia · adresat: Sąd Okręgowy w [miejscowość] · data wysyłki: 12.06.2026 · status UPO:
> oczekuje. **ALERT operatora:** w razie braku urzędowego poświadczenia odbioru do dnia 26.06.2026
> (14 dni) — kontrola obligatoryjna pod kątem domniemania doręczenia i biegu dalszych terminów.

**Adnotacja dydaktyczna:**

- **Kanał to nie detal techniczny — to przesłanka skuteczności wniesienia.** Pole `kanal_wymagany`
  z vault (e-Doręczenia obowiązkowe dla podmiotu publicznego) zostało **odwzorowane w bloku nadawcy
  i w adnotacji**; wybór kanału niewłaściwego (np. zwykła poczta) groziłby uznaniem pisma za
  niewniesione (kontrprzykład, sekcja 6; bramka 1 FAIL).
- **Adnotacja o terminowości przekłada surowe daty na argument procesowy.** Vault podał trzy daty
  (doręczenie uzasadnienia, upływ terminu, wysyłka); proza składa je w jedno zdanie **wykazujące
  zachowanie terminu** — co czyni pismo odpornym na zarzut uchybienia terminowi.
- **Zapis biegu terminu jest wynikiem dla kanału 2 (Hub), nie treścią pisma.** Redakcja rozdziela
  to, co idzie do sądu (komparycja, adnotacja), od tego, co idzie do `danaco-vault`/`danaco-index`
  (rejestr + alert). To odzwierciedlenie reguły dwóch kanałów wyjścia.
- **Alert 14 dni nie jest przypomnieniem grzecznościowym** — brak UPO może uruchomić domniemanie
  doręczenia, od którego biegną dalsze terminy; przeoczenie = ryzyko utraty czynności.

## 8. Powiązania

[`../modules/danaco-mod-doreczenia.md`](../modules/danaco-mod-doreczenia.md) (M6) · [`../../../contracts/danaco-contract-redakcja.md`](../../../contracts/danaco-contract-redakcja.md) (M6, bramka 1)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
