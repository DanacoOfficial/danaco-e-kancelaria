---
name: ekancelaria-audyt-20260903
description: >-
  Szczegolowy przeglad e-kancelaria.app z 03.09.2026: strony, przyciski, akcje,
  formularze, zamowienia, UI/UX, jezyk, SEO, lejek sprzedazowy i asystent.
  Zawiera liste usterek naprawionych oraz spraw czekajacych na decyzje Operatora.
  Dokument obiegu wewnetrznego.
product: Danaco Core CRS
version: v1.0.0
date: 03.09.2026
mark: Danaco Core CRS
---

# Przeglad e-kancelaria.app — 03.09.2026

Przegladem objeto 242 adresy z pieciu segmentow mapy witryny, 6 tras API,
trzy formularze kontaktowe, pelny lejek zakupu oraz asystenta czatu.
Wszystko sprawdzane pomiarem na produkcji, nie z dokumentacji.

## 1. Usterki krytyczne — naprawione

### 1.1. Trzy formularze kontaktowe gubily wiadomosci

`/api/kontakt-b2b` nie probowal niczego wysylac: zapisywal zgloszenie do
dziennika serwera z komentarzem `TODO` i zwracal `{received: true}`.
`/api/kontakt-mediow` i `/api/lexarena-waitlist` wymagaly `RESEND_API_KEY`,
ktorego **nie ma w srodowisku produkcyjnym** — schodzily wiec na sciezke
„zapisz w dzienniku i udawaj sukces".

Nadawca widzial potwierdzenie wyslania. Nikt nie dostawal zgloszenia.
Dotyczylo `/dla-firm`, `/dla-kancelarii`, `/dla-mediow` i `/lexarena`,
czyli **calego kanalu B2B**.

Naprawa: `msmtp` na danaco-system, punkt `/poczta` w silniku, trasa w moscie,
wspolny modul `src/lib/poczta.ts`. Witryna tylko posredniczy — nadaje zaplecze.
Bieg kontrolny na produkcji: HTTP 200, wiadomosc dotarla.

### 1.2. Pakiet zapasowy wskazywany po pozycji w tablicy

`pricing.ts` brał `BASE_PLANS[1]` jako pakiet dla nieznanego `planId`.
Po przywroceniu szesciu pakietow 02.09 pozycja 1 przestala byc „Gotowe pismo"
(249 zl) i stala sie „Sprawdz sytuacje" (99 zl) — po cichu, bez sladu w kodzie.
Zmienione na wskazanie po identyfikatorze. Wybrano najtanszy platny pakiet,
zeby bledne zadanie nigdy nie zawyzylo rachunku klienta.

### 1.3. Zestaw testow byl czerwony od 02.09

Szesc oczekiwan (`plans`, `pricing`, `schema`) opisywalo stan sprzed decyzji
o szesciu pakietach. Zestaw nie chronil juz niczego — to on przepuscil usterke
1.2. Zaktualizowany do stanu faktycznego: **116/116 przechodzi**.

## 2. Rzetelnosc przekazu handlowego — naprawione

Witryna podawala liczby bez pokrycia:

| Twierdzenie | Gdzie | Stan faktyczny |
|---|---|---|
| „5 000+ przeanalizowanych spraw" / „5 tys.+ analiz" | strona glowna, stopka, `/o-nas`, `/dla-mediow`, asystent | w bazie 10 spraw, w tym 5 kontrolnych |
| „4.9★ srednia ocena" | strona glowna, `/o-nas` | nie istnieje zaden mechanizm zbierania ocen |
| „94% poleca znajomym" | strona glowna | nie przeprowadzono zadnej ankiety |
| „Wynik w 15 min **lub zwrot oplaty**" | ekran platnosci | regulamin nie zna zadnej gwarancji zwrotu |

Na witrynie prawniczej to ryzyko z art. 5 ustawy o przeciwdzialaniu nieuczciwym
praktykom rynkowym. Liczby zastapiono faktami sprawdzalnymi w systemie
(3,1 mln orzeczen, 870 tys. artykulow, 6 kodeksow, 24/7), a obietnice zwrotu
zdjeto, zostawiajac zmierzony fakt o czasie.

Dodano tez **zastrzezenie przed przyciskiem platnosci**: analize wykonuje
system AI, nie zastepuje adwokata, a przy sprawie pilnej (zatrzymanie, areszt,
termin w 48 godzin) nalezy skontaktowac sie z pelnomocnikiem. Wczesniej
formularz nie mowil o tym nic — mimo kategorii „Jestem podejrzany lub oskarzony".

## 3. Asystent — z atrapy w zywy model

`ChatWidget.tsx` (706 linii) nie mial **ani jednego** wywolania sieciowego:
44 sztywne odpowiedzi `if/else` dobierane po slowach kluczowych.

Zbudowany lancuch:

```
widget -> /api/asystent (witryna, danaco-web)
       -> most 127.0.0.1:3100
       -> silnik 10.66.0.1:8792 /asystent (danaco-system)
       -> Haiku 4.5, wlasny prompt, bez narzedzi
```

- **Limit dlugosci trzymany dwustronnie**: instrukcja w promptcie (3 zdania,
  60 slow) oraz twarde przyciecie po stronie serwera na granicy zdania —
  CLI 2.1.207 nie ma przelacznika `--max-tokens`.
- **Rotacja czterech kont** z przejeciem biegu przy limicie tygodniowym.
- **Zabezpieczenia sprawdzone na zywo**: 403 bez wlasnego `Origin`,
  429 po przekroczeniu 6 pytan na minute, limit dzienny 40 na adres.
- Sztywne odpowiedzi zostaly **jako sciezka zapasowa** przy awarii modelu.

Zachowanie na 11 pytaniach kontrolnych: 20-42 slowa, 7-12 s, poprawne ceny
i metody platnosci, eskalacja spraw pilnych do pelnomocnika, odmowa podania
sygnatury z pamieci, odpornosc na wstrzykniecie polecenia. Po pierwszej turze
testow uzupelniono prompt o odstapienie od umowy, faktury oraz **jawny zakaz
mowienia, ze sprawa zajmie sie „specjalista" albo „zespol"** — analize wykonuje
system, a nie czlowiek.

## 4. SEO

| Miara | Przed | Po |
|---|---|---|
| adresy odpowiadajace 200 | 242 / 242 | 242 / 242 |
| tytul ponad 65 znakow | 15 | **0** |
| strony bez `og:image` | 13 | **0** |
| brak H1 / canonical / opisu / danych strukturalnych | 0 | 0 |
| duplikaty tytulow i opisow | 0 | 0 |

Naprawiony realny blad: tytuly `/precedensy/*` byly ciete w polowie slowa
i zaczynaly sie od malej litery („linia orzecznicza TSUE · SN · 2019-2026 —
Kred…"), bo pole `signature` bywa opisem, nie numerem sprawy. Teraz numer stoi
z przodu, opis na koncu, a skrot idzie po granicy slowa.

Dane strukturalne: 8 typow (`LegalService`, `Service`, `Organization`,
`BreadcrumbList`, `HowTo`, `Article`, `FAQPage`, `WebSite`), **zero bledow**
na 80 sprawdzonych stronach. Strefy prywatne (`/wynik/`, `/panel`) poprawnie
wylaczone z indeksowania.

## 5. Odsylacze

217 linkow wewnetrznych — **zero martwych**. Z 33 zewnetrznych 12 nie odpowiada
z naszego serwera, ale 10 z nich to filtrowanie ruchu z centrum danych po
stronie sadow (DNS dziala, uzytkownik w Polsce wejdzie). **Dwa byly realnie
martwe** — `krakow-srodmiescie.sr.gov.pl` i `gdansk-srodmiescie.sr.gov.pl`
nie maja rekordu DNS. Podmienione na oficjalna wyszukiwarke sadow Ministerstwa;
zgadywanie adresu sadu na witrynie prawniczej byloby gorsze niz martwy link.

## 6. Dostepnosc

- **20 etykiet formularzy** stalo obok pol bez powiazania `htmlFor`/`id` —
  czytnik ekranu nie czytal nazwy pola (WCAG 1.3.1). Powiazane.
- **5 przyciskow karuzeli** bez zadnej nazwy (strzalki i kropki) — dodane
  `aria-label` i `aria-current`.
- Dodany `theme-color` (brakowalo na wszystkich stronach).
- Zweryfikowane jako falszywe trafienia skanera: pole wyboru otoczone `<label>`,
  odsylacz logo z `<img alt>`, ukryte pole pliku, honeypot.

## 7. Spojnosc cennika

Plakietke „Najpopularniejszy" nosily **dwa pakiety naraz**, a lista pakietow
istnieje w **trzech niezaleznych kopiach** (`src/data/plans.ts`,
`/cennik`, `/jakie-sprawy`), ktore wskazywaly rozne pozycje. Ujednolicone —
plakietka trafia teraz na „Gotowe pismo" (249 zl) we wszystkich trzech miejscach,
a test pilnuje, ze nosi ja dokladnie jeden pakiet.

## 8. Wydajnosc

TTFB okolo 55 ms, strony 8-42 kB, brak stron wolniejszych niz 0,08 s.
Ograniczenie 5 zadan na sekunde na `/przepisy` dziala (potwierdzone seria 429
przy szybkim odpytywaniu). Bez zastrzezen.

## 9. Czas realizacji zamowienia

| Pakiet | Czas | Zawartosc |
|---|---|---|
| basic | 137-257 s | 6 ustalen, 2-4 orzeczenia, 5 warstw |
| pro z pismem | **476 s (7,9 min)** | 6 ustalen, 5 orzeczen, 7 warstw, pismo 17,9 kB |

Obietnica „wynik do 15 minut" jest dotrzymana z zapasem, mimo pelnego zestawu
narzedzi i wtyczki silnikowej — a nawet szybciej niz 591 s zmierzone 02.09.

## 10. Czeka na decyzje Operatora

1. **Piec opinii klientow z inicjalami** (`src/data/social-proof.ts`: „M.K.,
   Katowice — Nakaz zaplaty 18 000 zl" itd.) wraz z blokiem „Zaufanie
   uzytkownikow" na stronie glownej. Nie da sie ich obronic: zadna platnosc
   produkcyjna nigdy nie przeszla, wiec nie moga pochodzic od klientow.
   Usuniecie glownego bloku zaufania to decyzja produktowa — nie ruszalem.
2. **MobilePay w liscie metod platnosci.** Odpytanie sesji Stripe pokazuje
   `card, blik, link, klarna, revolut_pay`. MobilePay to metoda dunsko-finska,
   dla PLN Stripe jej nie poda; Przelewy24 mimo wlaczenia w panelu tez nie
   trafia do sesji. Lista sygnowana rozjezdza sie z kasa.
3. **Gwarancja zwrotu przy przekroczeniu 15 minut** — jesli ma obowiazywac,
   jej miejsce jest w regulaminie, a to decyzja z prawnikiem.
4. **Trzy kopie listy pakietow** zamiast jednego zrodla prawdy. Rozjazd juz
   raz wyszedl (plakietka). Scalenie to osobna, wieksza zmiana.
5. **`RESEND_API_KEY`** — dzis formularze ida przez msmtp. Jesli Resend ma byc
   docelowa droga, brakuje klucza w srodowisku.

---

Danaco Core CRS v1.0.0 / © Danaco Holding Group
