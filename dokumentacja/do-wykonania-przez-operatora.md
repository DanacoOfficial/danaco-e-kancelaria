---
name: ekancelaria-do-wykonania-przez-operatora
description: >-
  Wykaz napraw e-kancelaria.app, ktorych nie da sie wykonac z serwerow Danaco —
  wymagaja poswiadczen Cloudflare albo zrodel aplikacji z komputera Operatora.
  Kazda pozycja ma gotowa tresc do wklejenia albo gotowe polecenie.
  Dokument obiegu wewnetrznego.
product: Danaco Core CRS
version: v0.1.0
date: 02.09.2026
mark: Danaco Core CRS
---

# Do wykonania po stronie Operatora

Na serwerach Danaco nie ma poswiadczen Cloudflare (`/srv/danaco/.sekrety` zawiera wylacznie token OVH), a zrodla aplikacji Next.js nie sa wersjonowane — na `danaco-web` lezy sam build. Ponizsze pozycje zostaly przygotowane do wykonania jednym poleceniem albo wklejeniem gotowej tresci.

## 1. K-1 — domkniecie mostu Stripe (pilne)

Sekret po stronie witryny zostal wymieniony 01.09.2026 na nowy, nigdzie wczesniej nieuzywany. Pozostaje ustawic te sama wartosc w Workerze:

```bash
wrangler secret put WORKER_SECRET
# wklej wartosc podana osobno przez kanal zaufany
```

Kontrola po ustawieniu — z `danaco-data`:

```bash
/srv/danaco/pakiet-ekancelaria-cli/sprawdz-most-stripe.sh
```

Skrypt odtwarza dokladnie ten podpis, ktory wysyla wdrozony build. Odpowiedz 401 oznacza dalszy rozjazd, odpowiedz 2xx — most dziala.

Po domknieciu mostu sprawdzic w panelu Stripe: adres zwrotny zdarzen (ma wskazywac `https://e-kancelaria.app/api/stripe/webhook`) oraz liste zdarzen nieudanych; sprawy oplacone, ktore zostaly w stanie `pending`, wznowic przez `POST /analyze/<id>` z naglowkiem `X-Worker-Secret`.

## 2. Rekordy DNS w strefie Cloudflare

| Typ | Nazwa | Wartosc | Powod |
|---|---|---|---|
| AAAA | `e-kancelaria.app` | `2001:41d0:305:2100::1:3f9f` | witryna jest dzis niedostepna po IPv6; nginx na danaco-web odpowiada po IPv6 kodem 200 — sprawdzone |
| AAAA | `www.e-kancelaria.app` | `2001:41d0:305:2100::1:3f9f` | rekordy A i AAAA maja isc parami |
| CAA | `e-kancelaria.app` | `0 issue "letsencrypt.org"` | ograniczenie wystawcow certyfikatu |
| TXT | `_dmarc` | `v=DMARC1; p=quarantine; rua=mailto:dnaharnowicz@naharnowicz.com.pl; pct=100; adkim=s; aspf=s` | dzis `p=none`, czyli brak egzekwowania |

## 3. Reguly limitu zadan w Cloudflare

Limiter w kodzie Workera trzymany jest w pamieci pojedynczej instancji i **nie dziala** — 40 rownoleglych zadan `POST /cases` przeszlo bez jednej odpowiedzi 429. Reguly do ustawienia w panelu (Security → Rate limiting rules):

| Sciezka | Prog | Okno | Akcja |
|---|---|---|---|
| `/cases` | 10 zadan na adres | 1 minuta | blokada 10 minut |
| `/files` | 20 zadan na adres | 1 minuta | blokada 10 minut |
| `/abandonment/register` | 5 zadan na adres | 1 minuta | blokada 30 minut |
| `/auth/request-link` | 5 zadan na adres | 10 minut | blokada 30 minut |

## 4. Zmiany w kodzie Workera

1. **Wgrywanie plikow bez uwierzytelnienia** — `handleUploadFile` przyjmuje 20 MB dla dowolnego identyfikatora sprawy o poprawnym formacie. Wymagac tokenu dostepu sprawy (`access_token`) i sprawdzac istnienie sprawy przed zapisem do R2.
2. **Podtyp bez listy dozwolonych wartosci** — dodac liste analogiczna do `VALID_CATEGORIES`; dzis przechodzi dowolny ciag do 100 znakow i trafia wprost do polecenia dla modelu.
3. **Modele poprzedniej generacji** — `MODEL_MAP` w `src/lib/claude.ts` wskazuje `claude-haiku-4-5` i `claude-sonnet-4-5`; dostepna jest rodzina Claude 5.
4. **Lokalizacja danych** — `wrangler.toml` nie ogranicza polozenia D1, R2 ani Vectorize, a witryna deklaruje serwery w Unii. Ustawic ograniczenie polozenia albo skorygowac deklaracje.
5. **Wpiecie silnika CLI** — pliki gotowe: `worker/silnik-cli.ts`, `worker/zmiana-analyze.md`, `worker/analizy-cli.sql`.

## 5. Zmiany w zrodlach aplikacji Next.js

### 5.1. Polityka prywatnosci — § 14

Obecna tresc wymienia wylacznie operatora platnosci i Cloudflare. Tresc do podmiany:

> Administrator korzysta w szczegolnosci z nastepujacych narzedzi i podmiotow przetwarzajacych:
> a) **Stripe Payments Europe, Ltd.** — obsluga platnosci;
> b) **Cloudflare, Inc.** — ochrona ruchu, sieć dostarczania tresci, warstwa API oraz przechowywanie zgloszen i zalacznikow;
> c) **OVH SAS** — hosting serwerow platformy na terenie Unii Europejskiej;
> d) **Anthropic PBC (Stany Zjednoczone)** — wykonanie analizy prawnej na podstawie tresci zgloszenia i zalaczonych dokumentow; przekazanie danych poza Europejski Obszar Gospodarczy odbywa sie na podstawie standardowych klauzul umownych;
> e) **Resend (Plus Five Five, Inc.)** — wysylka wiadomosci transakcyjnych.
>
> Tresc zgloszenia oraz zalaczone dokumenty sa przekazywane podmiotowi wskazanemu w lit. d) wylacznie w celu wykonania zamowionej analizy. Dane nie sluza uczeniu modeli.

Ten sam wykaz uzupelnic w rejestrze czynnosci przetwarzania i w umowach powierzenia.

### 5.2. Tytuly stron

143 tytuly przekraczaja 65 znakow. Na `/porady/rozwod-krok-po-kroku` nazwa marki wystepuje dwukrotnie — pelny tytul konczy sie marka, a szablon dokleja ja po raz drugi (100 znakow). Gotowa lista z propozycjami: `dokumentacja/tytuly-do-skrocenia.csv` (kolumny: adres, tytul obecny, dlugosc, tytul proponowany, dlugosc po zmianie). Po zmianie wszystkie 143 miesza sie w 65 znakach.

Dla stron miejskich wystarczy skrocic szablon do postaci „Pozew o alimenty w <miasto> <rok>", bez wyliczenia po myslniku.

### 5.3. Dostepnosc — dwie poprawki na wszystkich stronach

Pole zapisu na newsletter w stopce nie ma etykiety (jest wylacznie `placeholder`):

```tsx
<label htmlFor="newsletter-email" className="sr-only">Adres e-mail do newslettera</label>
<input id="newsletter-email" type="email" placeholder="Twój e-mail" ... />
```

Piec przyciskow karuzeli na stronie glownej nie ma dostepnej nazwy (dwie strzalki i trzy kropki) — dodac `aria-label`, na przyklad „Poprzednia opinia", „Nastepna opinia", „Przejdz do opinii 1".

### 5.4. Znacznik czasu map witryny

`lastmod` jest generowany z czasu zadania, wiec przy kazdym pobraniu wszystkie adresy wygladaja na zmienione. Ustawic date faktycznej zmiany tresci.

### 5.5. Analityka

Polityka CSP dopuszcza Google Tag Manager i Google Analytics, ale zaden skrypt sie nie laduje. W zachowanych dziennikach 690 wejsc na `/zgloszenie` i zero prob zaplaty — bez analityki nie da sie ustalic, w ktorym kroku odpadaja klienci. Wlaczyc pomiar albo usunac martwe wpisy z CSP.

### 5.6. Deklarowany limit zalacznikow

Interfejs mowi „do 15 str. / 10 MB", API przyjmuje 20 MB. Uzgodnic jedna wartosc.

## 6. Zasoby serwowane z pominieciem aplikacji

`apple-icon.png`, `hero-bg.jpg`, `hero-bg.webp`, `subpage-bg.jpg`, `subpage-bg.webp` sa serwowane przez nginx z `/var/www/e-kancelaria-statyczne`, poza aplikacja. Przy nastepnym wdrozeniu witryny sprawdzic, czy oryginaly w `public/` nie ulegly zmianie; jesli tak — odswiezyc kopie albo usunac nadpisania z vhosta po naprawieniu trasy `/apple-icon` i formatow obrazow w zrodlach.

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE), Dariusz Naharnowicz*

---

## Uzupełnienie F3/F4 — sygnatury na stronie precedensów (02.09.2026)

Ustalenie po sprawdzeniu w bazie LEX i wobec audytu — do decyzji prawnika:

- **III CZP 45/19** (`src/data/precedensy.ts`, wpis „Wniosek o klauzulę wykonalności BTE a bieg przedawnienia wobec cesjonariusza", data 29.10.2019): teza odpowiada realnej **uchwale SN III CZP 29/16 z 29.06.2016**; dokument pod 45/19 na sn.pl zwraca 404. Prawdopodobnie sygnatura błędna — właściwa to **III CZP 29/16**. Decyzja: poprawić sygnaturę i datę, czy usunąć wpis.
- **V ACa 1043/21** (wpis „Niewystarczalność wniosku bankowego…", SA Warszawa, 14.09.2023): niepotwierdzona w dostępnych źródłach. Strona opiera na niej praktyczną radę („powołaj się łącznie na 45/19 i 1043/21"). Decyzja: potwierdzić i zostawić, czy usunąć wpis i radę.

Powiązane: `sourceUrl` obu wpisów wskazuje korzeń bazy (etykieta już poprawiona na „Wyszukaj orzeczenie w bazie zewnętrznej" — F5). Po rozstrzygnięciu sygnatur można wskazać właściwy dokument.

Zmian w treści prawnej nie wprowadzam bez decyzji — błędna sygnatura na stronie YMYL to ekspozycja.
