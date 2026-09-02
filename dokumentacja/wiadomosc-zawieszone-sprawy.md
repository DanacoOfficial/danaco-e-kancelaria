---
name: ekancelaria-wiadomosc-zawieszone
description: >-
  Projekt wiadomości do dwóch klientów zewnętrznych, których zgłoszenia utknęły
  przed migracją. Do akceptacji Operatora przed wysłaniem. Nic nie zostało wysłane.
  Dokument obiegu wewnętrznego.
product: Danaco Core CRS
version: v0.1.0
date: 02.09.2026
mark: Danaco Core CRS
---

# Wiadomość do klientów z zawieszonymi zgłoszeniami

## Kontekst do decyzji

Dwie osoby złożyły zgłoszenie w pakiecie **Gotowe pismo (pro, 249 zł)** i **nigdy nie zapłaciły** — nie powstała sesja Stripe, bo most płatności był wtedy zerwany. Zgłoszenia utknęły w stanie `pending` od lipca. Silnik przeliczył je 02.09:

| Adres | Sprawa | Złożone | Wynik |
|---|---|---|---|
| t.markowski23@gmail.com | rozwód bez orzekania o winie | 07.07.2026 | 7 ustaleń, 2 orzeczenia SN, **pełny pozew o rozwód** (30 kB) |
| martajarzab92@gmail.com | sprawa ogólna | 16.07.2026 | pełna analiza (20 kB) |

**Rozstrzygnięcie do podjęcia przed wysłaniem:** pakiet pro jest płatny, a te osoby nie zapłaciły. Trzy drogi:
1. **Odzysk z dobrej woli** — dajemy gotowy wynik za darmo, bo czekali dwa miesiące z naszej winy (most płatności nie działał). Wiadomość poniżej zakłada ten wariant.
2. **Zaproszenie do dokończenia** — informujemy, że analiza jest gotowa, ale wynik odblokowuje opłata; wiadomość trzeba wtedy przeredagować.
3. **Nie odzywamy się** — mimo wcześniejszej decyzji, gdyby wariant 1 był zbyt kosztowny.

Konta obu osób są już założone, sprawy powiązane — po zalogowaniu odsyłaczem zobaczą wynik w panelu.

## Projekt wiadomości (wariant 1 — odzysk z dobrej woli)

> **Temat:** Twoja analiza prawna jest gotowa — przepraszamy za zwłokę
>
> Dzień dobry,
>
> kilka tygodni temu przesłał(a) Pan(i) do e-kancelaria.app zgłoszenie w sprawie {opis sprawy}. Z powodu awarii technicznej po naszej stronie zgłoszenie nie zostało wtedy obsłużone — i bardzo za to przepraszamy.
>
> Naprawiliśmy problem, a Pana(i) sprawę przeanalizowaliśmy w pełnym zakresie pakietu, który Pan(i) wybrał(a). W ramach przeprosin udostępniamy wynik **bez opłaty**.
>
> Aby go otworzyć, proszę zalogować się jednorazowym odsyłaczem:
> {odsyłacz logowania}
>
> W panelu znajdzie Pan(i) komplet: ustalenia prawne, podstawy, {dla t.markowski: gotowy pozew o rozwód do złożenia w sądzie}.
>
> Gdyby coś wymagało wyjaśnienia, proszę odpisać na tę wiadomość.
>
> Zespół e-kancelaria.app

## Jak wysłać po akceptacji

Odsyłacz logowania generuje Worker (`/auth/request-link` z `purpose: "login"`), wiadomość wychodzi przez Resend — ten sam kanał, którym platforma wysyła potwierdzenia. Po zatwierdzeniu treści i wariantu przygotuję wysyłkę.

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — Dariusz Naharnowicz*
