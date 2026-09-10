---
name: ekancelaria-stan-wykonania-20260902
description: >-
  Stan wykonania planu prac e-kancelaria.app na 02.09.2026 — co zamknięto, co
  czeka i na kogo. Zestawienie po nurtach A–G z planu. Dokument obiegu wewnętrznego.
product: Danaco Core CRS
version: v0.1.0
date: 02.09.2026
mark: Danaco Core CRS
---

# Stan wykonania planu — e-kancelaria.app, 02.09.2026

## Wykonane i zweryfikowane na produkcji

**Termin krytyczny zdjęty.** Token Cloudflare wymieniony na `70507bd3` (ważny do 01.11.2026), stary `fd622a53` unieważniony po sprawdzeniu dostępu następcy do D1, DNS i Workera.

**Nurt A — sprzedaż.**
- A2: przywrócone sześć pakietów (Standard 179, Enterprise 349 wróciły jako pełne), usunięte ciche przemapowanie, które naliczało klientowi wyższą cenę niż wyświetlona. Sesje Stripe dla Standard i Enterprise tworzą się po prawdziwych cenach.
- A4: ścieżka zapasowa analizy — parser bloków markdown, ponawianie przy ucięciu, wynik bez treści zapisywany jako `error`, nie `completed` (kod Workera).
- A5: pięć zawieszonych zgłoszeń przeliczonych silnikiem, wszystkie `completed` (dwie sprawy zewnętrzne z pełnym pismem i orzecznictwem). Projekt wiadomości do klientów: `wiadomosc-zawieszone-sprawy.md`.
- A6: uzgodniona drabina limitów załączników 15/10 → 30/25, teksty statyczne i twardy sufit doprowadzone do zgodności.

**Nurt B — silnik.**
- B1: baza prawa LEX wpięta w silnik (etap 3). Dedykowany most MCP `danaco-lex-most-ekancelaria` na 10.66.0.2:8013, biała lista sześciu narzędzi `lex_*`. Kontrola: analiza cytuje prawdziwe uchwały SN (III CZP 29/16, III CZP 60/16).
- B3: rozbieżność modelu wyjaśniona — `MODEL_PLANU` daje opusa wszystkim pakietom; bieg na sonnet-5 to zadziałanie modelu zapasowego po resecie limitu.
- **Ustalenie bezpieczeństwa:** `--tools ""` w Code CLI NIE blokuje narzędzi wbudowanych; blokuje dopiero biała lista `--allowed-tools`. Silnik miał wcześniej dostęp do powłoki wbrew opisowi — teraz ma wyłącznie sześć narzędzi LEX.

**Nurt C — strefa konta.**
- C-0: kolumna `cases.user_id` istnieje (migracja niepotrzebna).
- C-1: dostęp do wyniku sesją właściciela, limit na odsyłacze logowania, sesja skrócona do 7 dni.
- C-2: pięć kont założonych, wszystkie dziesięć spraw powiązanych po adresie e-mail.
- C-3: odsyłacz „Moje sprawy" w nawigacji (strefa była nieosiągalna z witryny), strona wyniku wysyła ciasteczko sesji.

**Nurt D — strefa Danaco LEX.** Etapy D-0, D-1, D-3 wykonane. Klucz B2B nadany, most `ekancelaria-most-przepisy` na 127.0.0.1:3200 z białą listą i semaforem 4, strony `/przepisy` (hub, sześć kodeksów, 73 artykuły z jawnej listy) na produkcji, mikrodane `Legislation`, segment mapy witryny 4, limity nginx 5 r/s, robots blokuje szukanie i orzeczenia. Każda strona artykułu prowadzi do zamówienia analizy. Etapy D-2/D-5/D-6/D-7 czekają na bramkę obserwacji D-4 (2–3 tygodnie).

**Nurt E — bezpieczeństwo.**
- E1: wgranie pliku wymaga istniejącej sprawy. E2: podtyp tylko jako slug. E3: § 14 polityki uzupełnione o Anthropic, OVH, Resend, Google z podstawą przekazania poza EOG. E7: rekordy DNS (AAAA, CAA, DMARC) potwierdzone. E8: ścieżka zapasowa na claude-sonnet-5.

**Nurt F — treść.**
- F5: uczciwa etykieta odsyłacza precedensu. F6: właściwość sądu bez fałszywej wyłączności. F7: zastrzeżenie YMYL na 15/15 poradnikach. F8: tytuły ponad 65 znaków 143 → 8. F9: etykieta pola newslettera (karuzeli w źródłach nie ma). F10: `lastmod` z daty stanu. F11: ważność oferty liczona od chwili żądania. F12: `/panel` poza mapą strony. F14: test odmiany miast — 0 błędów na 90 stronach. F15: dane strukturalne potwierdzone na produkcji. F16: waga strony zmierzona.
- F2 (częściowo): dodane zastrzeżenie o waloryzacji progów na stronie alimentów, bez wpisywania niesprawdzonej kwoty.

**Nurt G — proces.** G1/G2/F13: spisana `PROCEDURA-WDROZENIA.md` z pięcioma pułapkami. G3: README i ARCHITEKTURA uzgodnione. G4: nieaktualny test oznaczony. G5: usunięty duplikat w przekazaniu indeksacji.

## Czeka na decyzję albo działanie Operatora

- **A1 — pomiar lejka:** kod gotowy, polityka uzupełniona o Google Analytics, gniazdo w `.env.production` przygotowane. **Brakuje identyfikatora `G-XXXXXXXX`** z konta Google Analytics Operatora — po jego podaniu jedno wdrożenie uruchamia pomiar.
- **A3 — panel Stripe:** przegląd adresu zwrotnego i zdarzeń nieudanych. Most działa (200).
- **A5 — wiadomość do dwóch klientów zewnętrznych:** projekt gotowy, do akceptacji wariantu i treści przed wysłaniem. Nic nie wysłano.
- **A2 — Demo i premium:** czy Demo staje się widocznym pakietem w formularzu; czy premium (1000 zł) dostaje stronę `/konsultacja` (dziś 404), czy znika z oferty.
- **E4 — położenie danych:** ograniczyć jurysdykcję D1/R2/Vectorize albo skorygować deklarację „Serwery w UE".
- **E5 — limit żądań Workera:** plan Free daje jedną regułę, zajętą; decyzja o planie lub limicie w kodzie.
- **E6 — token Vercel:** unieważnić (przeszedł przez czat).
- **F1, F3, F4 i pełne F2 — kwoty i sygnatury prawne:** świadczenie 900/1000 zł, próg 1209/1665 zł, sygnatury III CZP 45/19 i V ACa 1043/21. **Nie zmieniono świadomie** — baza LEX nie potwierdziła jednoznacznie, a błędna liczba na stronie YMYL jest gorsza niż brak zmiany. Do weryfikacji prawnika.
- **F17 — pięć odsyłaczy prawnych w stopce:** pytanie do prawnika.
- **F23 — API Search Console, F24 — księga znaku:** dane od Operatora.

## Zaplanowane, po bramce obserwacji

Nurt D etapy 2–7 (wycinek lokalny, wyszukiwarka, powiązania, orzecznictwo) — po 2–3 tygodniach obserwacji segmentu 4 w Search Console. Nurt F skalowanie stron miejskich — po domknięciu wykazu wydziałów sądów (F6, część z danymi).

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — Dariusz Naharnowicz*

---

## Aneks — sesja ciągła (02.09, popołudnie/wieczór)

Domknięte dodatkowo: **A1 pomiar** zbudowany jako **pierwsza strona** (Worker `/track` → D1 `funnel_events`, wpięty w `trackFunnel` z bramką zgody, bez GA4 — Operator nie podaje identyfikatora); **A2** Demo widoczny kafelek z wymuszeniem raz-na-użytkownika (email+IP+odcisk, blokada 409) i premium → strona `/konsultacja`; **A3** Stripe zweryfikowany kluczem API (webhook poprawny, zero nieudanych, zero opłaconych do odzysku); **F1/F2** kwoty alimentacyjne poprawione ze źródła Operatora (świadczenie **500 zł**, kryterium **1665 zł** 2026); **przeciek modelu** zasłonięty (klient nie dostaje `_meta.model/konto/silnik`).

**Otwarte — generator dokumentu (opracowanie + pismo):** ma być **własny w e-kancelarii** (nie Danaco Core CRS), zbudowany od podstaw na wzorze e-kancelarii. Czeka na 4 rozstrzygnięcia Operatora: format (DOCX/PDF), miejsce działania, struktura A–G wg art. 126–128 KPC (wymaga komparycji w silniku), marka na piśmie. Do tego czasu pobierany plik bez zmian. **F3/F4** (sygnatury III CZP 45/19, V ACa 1043/21) — do decyzji Operatora: poprawić czy usunąć.
