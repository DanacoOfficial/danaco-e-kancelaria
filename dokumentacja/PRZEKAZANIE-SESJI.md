---
name: przekazanie-sesji-ekancelaria
description: >-
  Przekazanie sesji dla nowego prowadzącego prace nad e-kancelaria.app. Stan
  produkcji, co zrobiono w nocy 1–2.09.2026, co czeka i na kogo, oraz pułapki,
  które kosztowały w tej sesji najwięcej. Dokument obiegu wewnętrznego.
product: Danaco Core CRS
version: v0.1.0
date: 02.09.2026
mark: Danaco Core CRS
---

> **Stan biezacy (04.09.2026):** grupa B planu poprawek jest WYKONANA i zweryfikowana na produkcji (B1, B2, B4, B5, B7–B10, B12, B13, B11c; HowTo zdjete, `dateModified` z daty stanu) — zob. `/srv/danaco/pakiet-ekancelaria-cli/dokumentacja/prace-20260904.md` § 4b i 4d–4j. Zapisy nizej o blokadzie grupy B i braku zrodel sa historyczne: zrodla produkcji sa w `danaco-web:/srv/danaco/budowa-ekancelaria/e-kancelaria` (git).

# Przekazanie sesji — e-kancelaria.app

> **Prowadzenie laczne od 02.09.2026:** punktem wejscia jest `/srv/danaco/PROWADZENIE-ekancelaria.md`. Ten dokument pozostaje pakietem szczegolowym swojego nurtu.


Dokument samowystarczalny. Nie zakłada dostępu do pamięci poprzedniej sesji ani
znajomości `PRZEKAZANIE.md`, który obok jest zapisem chronologicznym z korektami
i nadaje się do sprawdzania szczegółów, nie do wdrożenia się w sprawę.

**Zacznij od punktu 6.** Trzy z czterech opisanych tam pułapek kosztowały w tej
sesji awarię albo fałszywy wniosek.

---

## 1. Czym jest ta sprawa

Witryna `e-kancelaria.app` — platforma pomocy prawnej online. Zadanie postawione
przez Operatora: **doprowadzić do zaindeksowania stron, których Google nie wpuszcza
do wyników.** Po drodze doszły: nowa identyfikacja wizualna, autorstwo treści
prawnych i naprawa dwóch awarii.

Punkt wyjścia — raport indeksowania z Search Console z 28.08.2026: 156 stron
zindeksowanych, 32 niezindeksowane w pięciu przyczynach.

**Rozliczenie tych 32 pozycji co do jednej** (odczytane 02.09 wprost z konsoli,
pełne listy w `dane/gsc-kubelki-20260902.md`):

| Kategoria | Ile | Co z tym |
|---|---|---|
| Realne strony do odzyskania | **9** | jedyny materiał, o który toczy się gra |
| Zasoby statyczne `?dpl=` po Vercelu | 16 | nigdy się nie zindeksują, oddają teraz 410 |
| Warianty protokołu i `www` | 4 | zachowanie prawidłowe |
| Formularz z zamierzonym `noindex` | 2 | zachowanie prawidłowe |
| Korzeń subdomeny `api.` | 1 | do wykluczenia po stronie Workera |

**Nie obiecuj Operatorowi zjazdu licznika do zera.** Realnie odzyskiwalnych jest
9 pozycji, nie 32.

Dziewięć spornych stron: `/rozwod/katowice`, `/rozwod/wroclaw`,
`/prawo-pracy/warszawa`, `/spadki/poznan`, `/windykacja/gdynia`,
`/porady/alimenty-jak-uzyskac`, `/porady/rozwod-krok-po-kroku`, `/dla-mediow`,
`/miasta/gdansk`.

**Ograniczeniem jest popyt na indeksowanie, nie budżet robota.** Googlebot robi
około 23 żądania na dobę przy 169 adresach w mapie. Wszystko, co „oszczędza żądania"
— blokady parametrów, odchudzanie `robots.txt` — jest w tej sprawie bezużyteczne,
a przy `/_next/` wręcz szkodliwe.

---

## 2. Dostęp i topologia

Sesja pracuje na `danaco-data`, pełny sudo. Pozostałe maszyny przez tunel WireGuard,
kluczem domyślnym, `BatchMode` działa.

| Maszyna | Tunel | Rola |
|---|---|---|
| danaco-data | 10.66.0.2 | stąd prowadzona praca, tu dane audytu i monitoring |
| danaco-system | 10.66.0.1 | silnik analizy CLI (`ekancelaria-silnik`, port 8792) |
| danaco-web | 10.66.0.3 | witryna, publicznie 137.74.41.149 |

Na `danaco-web`:

- `e-kancelaria.service` — Next.js 16.2.3 standalone, `127.0.0.1:3000`, użytkownik `ekancelaria`
- `/srv/e-kancelaria`, dowiązanie `current -> releases/<nazwa>`
- nginx, vhost `/etc/nginx/sites-available/e-kancelaria`
- zmienne środowiskowe `/srv/e-kancelaria/.env.production` (ładowane przez usługę, **nie** kopiowane do wydania)
- **źródła witryny:** `/srv/danaco/budowa-ekancelaria/e-kancelaria` — drzewo pod kontrolą git

Backend `api.e-kancelaria.app` to Cloudflare Worker (D1) — **osobna infrastruktura,
prowadzona przez inną sesję.** Nie ruszać bez uzgodnienia.

---

## 3. Stan produkcji na 02.09.2026

Wydanie `2026-09-02-potwierdzenie`. Usługi `e-kancelaria`, `nginx`,
`ekancelaria-most` aktywne. 64 GB wolnego na `/srv/danaco`.

Kontrola przeprowadzona po ostatnim wdrożeniu: 12 tras → 200, mapa witryny
169 adresów, wszystkie 169 → 200, znak i manifest na miejscu, `/silnik/stan` → 200,
`payment_method_types` w pakiecie → 0, sesja Stripe tworzy się poprawnie.

**Wycofanie:** `sudo ln -sfn /srv/e-kancelaria/releases/live /srv/e-kancelaria/current`
i restart usługi. `releases/live` to nietknięty stan produkcji z 29.07.2026 —
**nie kasować go**, to jedyny punkt powrotu sprzed wszystkich zmian.

### Co zostało wdrożone w nocy 1–2.09

**Warstwa nginx** — zasoby z `?dpl=` oddają 410 zamiast 200 (16 z 32 pozycji raportu);
`X-Robots-Tag` na `/icon.svg` i `/apple-icon`; skrócenie łańcucha przekierowań
z `www` z 3 skoków do 1–2.

**Linkowanie i treść** — strona główna linkuje 56 stron miejskich zamiast 24;
`/porady` pokazuje 15 artykułów zamiast 14 (jeden był osierocony przez błąd filtra);
strony miejskie i poradniki wzajemnie się linkują, czego wcześniej nie robiły w ogóle;
mapa witryny 165 → 169 adresów; **błędy gramatyczne w opisach: 103 na 105 stron → 0**;
widoczne sekcje FAQ na 10 stronach, które deklarowały dane strukturalne bez treści.

**Dane strukturalne** — `Organization` z KRS, REGON i NIP; `LocalBusiness` bez adresu
zamieniony na `Service`; `AggregateOffer` zamiast ceny sztywnej; okruszki przez hub
miejski; autor `Zespół e-kancelaria.app` na 20 stronach YMYL.

**Identyfikacja wizualna** — nowy sygnet, favicon, ikona iOS, lockup w nagłówku
i stopce, okładka Open Graph, manifest aplikacji internetowej. Pakiet źródłowy
w `design/` w drzewie źródeł.

**Wydajność** — preload tła z 173 stron na 2; `LegalHubModal` przez `dynamic()`.

**Dwie awarie** — przywrócone `p24` w Stripe (punkt 6.1) i surowy JSON przy
nieudanym potwierdzeniu adresu e-mail.

---

## 4. Monitoring

Dwa zegary na `danaco-data`, oba ciche — piszą tylko, gdy jest co powiedzieć.

**`danaco-ekancelaria-alarm.timer`** (co 30 min) — dostępność, usługi, certyfikat,
dysk. Prowadzi go sąsiednia sesja. **Ma człon samonaprawczy: jeśli wykryje `p24`
w pakiecie, usuwa je i restartuje usługę.** Jeśli kiedykolwiek świadomie wrócisz
do jawnej listy metod płatności — uprzedź ich, inaczej strażnik będzie ją kasował.

**`danaco-ekancelaria-indeksacja.timer`** (raz na dobę, 06:20) — nasz.
Odpowiada na jedyne pytanie, które teraz ma znaczenie: **czy Googlebot wrócił po
dziewięć spornych stron.** Dziennik: `monitoring-ekancelaria/indeksacja.log`.

Wiersz na dobę: żądania potwierdzonego robota, żądania podszyte, kody na `?dpl=`
(mają być same 410), błędy ikony (ma być zero) i lista spornych stron faktycznie
pobranych. **Dopóki ostatnia pozycja jest pusta, poprawki nie miały jeszcze okazji
zadziałać — i to jest sygnał do czekania, nie do zamawiania ponownej weryfikacji
w Search Console.**

Pierwszy uczciwy pomiar: 2 żądania potwierdzonego Googlebota wobec 418 podszytych,
żadna ze spornych stron nie pobrana.

---

## 5. Co czeka i na kogo

### Na decyzję Operatora

**Stopka — 5 odsyłaczy prawnych.** Strony prawne zbierają 18,6% autorytetu
wewnętrznego, strony miejskie 14,2%. Usunięcie pięciu podniosłoby miejskie do 19,4%.
Trzeba wiedzieć, które dokumenty muszą być dostępne z każdej podstrony —
`/polityka-prywatnosci` i `/polityka-cookies` zostają bezwzględnie. **To pytanie
do prawnika, nie decyzja techniczna.**

**Zastrzeżenie prawne na stronach YMYL.** Jest na 3 z 20. Operator wybrał autora
zbiorowego („Zespół e-kancelaria.app", wdrożone); wariant zakładał też jawne
zastrzeżenie na wszystkich stronach. Druga połowa czeka.

**`/o-nas` deklaruje „Cytujemy źródła — zawsze".** Na 15 stronach poradnikowych
jest **zero odsyłaczy zewnętrznych**. Bliźniaczą deklarację o odsyłaczach do ISAP
i HUDOC usunięto ze strony precedensów jako nieprawdziwą. Ta została.
Operator wskazał źródła: **Danaco LEX (`danaco-lex.pl`) i `sip-lex.pl`** — po czym
polecił odłożyć temat, bo baza będzie przebudowana. Ustalenie do zapamiętania:
`danaco-lex.pl` działa, jest publiczny, ma szybkie adresy `/akty?q=` (0,1–0,7 s);
`szukaj?q=` po tekście potrafi trwać **23 sekundy**, po sygnaturze 0,06 s.
**`sip-lex.pl` nie działa** — brak HTTPS, po HTTP parkingowa strona OVH.

### Na weryfikację przez człowieka

**Kwota 900 zł** na `/porady/alimenty-jak-uzyskac` — audyt twierdzi, że limit
z Funduszu Alimentacyjnego to 1000 zł. **Sygnatura III CZP 45/19** na stronie
precedensów — audyt twierdzi, że teza należy do III CZP 29/16, a PDF pod 45/19
na sn.pl zwraca 404. Obu nie zmieniano na podstawie ustaleń modelu.

**Termin: 1 października 2026.** Próg dochodowy do Funduszu Alimentacyjnego zmienia
się z 1209 na 1665 zł. Strona podaje dziś tylko stary próg. To trzeba poprawić przed
tą datą niezależnie od wszystkiego innego.

### Na dane

**Wydziały sądów w 15 miastach.** Karta boczna mówi „Sąd rejonowy właściwy"
i wskazuje jeden sąd, podczas gdy `/miasta/warszawa` tej samej witryny odpowiada,
że właściwość zależy od dzielnicy. To jedyne źródło treści naprawdę unikalnej dla
pary temat×miasto — i jedyne, którego nie da się podstawić z szablonu.

**`KSIEGA-ZNAKU.md`** — `design/PORTFOLIO.md` wskazuje ją jako źródło reguł pola
ochronnego i rozmiarów minimalnych. Nie ma jej w przesłanym katalogu. Lockup
wstawiono w rozmiarach z układu strony (28–36 px w nagłówku, 48 px w stopce),
nie z księgi.

### Na odczekanie

**Zdjęcie `Disallow: /wynik/` z `robots.txt`.** Krok pierwszy wdrożony — trasa
`/wynik/[id]` ma własne `noindex` i nie dziedziczy już metadanych korzenia.
Krok drugi dopiero po sprawdzeniu skutku. **Nie odwracać kolejności** — zdjęcie
blokady przed dodaniem layoutu otwiera Googlebotowi nieograniczoną przestrzeń
prywatnych adresów wyników.

### Poza tą witryną

`https://api.e-kancelaria.app/` figuruje w raporcie jako niezindeksowana strona.
Własność jest typu `sc-domain`, więc obejmuje subdomeny. Poprawka należy do Workera
na Cloudflare — inna sesja, inna infrastruktura.

---

## 6. Pułapki — przeczytaj przed pierwszą zmianą

### 6.1. Porównanie stron NIE jest dowodem tożsamości źródeł

**To kosztowało awarię płatności i jest najważniejszą rzeczą w tym dokumencie.**

Na serwerach nie było repozytorium źródeł produkcji. Zbudowaliśmy migawkę z 15.07
i zestawili z produkcją z 29.07: 174 z 174 stron identycznych w widocznej treści,
174 z 174 w metadanych, ten sam zestaw 614 klas CSS. Wniosek — „migawka jest
produkcją" — był **za mocny**.

Porównanie obejmowało wyłącznie to, co się renderuje. **Trasy API nie generują
żadnego HTML.** W oknie 15–29.07 usunięto z `api/stripe/checkout` jawną listę
`payment_method_types` z `p24` — metodą nieaktywną na koncie Stripe. Jawna lista
bierze górę nad konfiguracją konta, więc Stripe odrzucał **każdą** płatność.
Nasze wydanie przywróciło starą wersję i zablokowało całą sprzedaż.

Dowód: `releases/live` (29.07) ma 0 wystąpień `payment_method_types`,
`releases/prev` ma 3.

### 6.2. `route.js` to opakowanie, nie kod

Pierwsza próba naprawienia błędu z 6.1 też była pusta: porównaliśmy pliki
`.next/server/app/**/route.js` i ogłosili zgodność. **Te pliki mają po 461 bajtów.**
Cała logika siedzi w `.next/server/chunks/[root-of-the-server]__*.js`.

Poprawna metoda: zbiór literałów tekstowych z kawałków serwerowych obu budów,
odfiltrowany z szumu minifikatora (nazwy zmiennych zmieniają się przy każdej
budowie) do ciągów mogących nieść zachowanie.

**Ograniczenie tej metody:** pokazuje jako „brak" także samą zmianę sposobu
składania ciągu. Przy ostatnim audycie 7 z 21 różnic to były slugi artykułów,
które wyglądały na utracone, a były w komplecie — powstają teraz jako
`` `/porady/${slug}` `` z danych zamiast literałów. **Każdą pozycję trzeba rozliczyć
ręcznie.** To narzędzie do wskazywania miejsc do sprawdzenia, nie do wydawania
werdyktu.

### 6.3. Nagłówek przeglądarki nie jest dowodem, kim jest robot

Obserwator indeksacji na pierwszym przebiegu ogłosił, że Googlebot pobrał wszystkie
dziewięć spornych stron, `/rozwod/katowice` siedemnaście razy. **Wszystkie 23 żądania
szły z 162.19.226.145, czyli z danaco-data** — z naszych własnych sond audytowych
wysyłanych z nagłówkiem `Googlebot`.

Jedyny wiarygodny sprawdzian to metoda podawana przez Google: odwrotny DNS musi
kończyć się na `googlebot.com` lub `google.com` **i potwierdzać się w przód**.
Obserwator tak teraz robi i buforuje wyniki.

Druga pułapka tego samego skryptu: cała historia dziennika to nie okno obserwacji.
Kody 200 na `?dpl=` sprzed wdrożenia reguły 410 są poprawne, a wyglądały jak regresja.

### 6.4. Czego nie robić z tą witryną

- **Nie edytować niczego w `/srv/e-kancelaria/current/` ani `releases/*`** — to katalogi
  wydań, zmiana przepadnie przy najbliższym wdrożeniu. Dotyczy też `public/robots.txt`.
- **Nie zamawiać ponownej weryfikacji kubełka 23 stron**, dopóki siedzą w nim adresy
  `?dpl=`. Poprzednia szła sześć tygodni i poległa 22.08 właśnie na nich.
- **Nie zamawiać weryfikacji kategorii „przekierowanie"** — skrócenie łańcucha nie
  usuwa z niej adresu.
- **Nie blokować `/_next/` w `robots.txt`** — Google przestanie renderować strony
  i wszystkie 156 zindeksowanych trafi w ryzyko.
- **Nie budować i nie wdrażać ze źródeł z maszyny Windows** (`E:\ekancelaria\e-kancelaria`)
  bez scalenia. Tamto drzewo nie zawiera żadnej z tej nocy: ani poprawek indeksacyjnych,
  ani identyfikacji, ani naprawy `p24`.
- Vhost nginx bywa edytowany równolegle przez sąsiednią sesję. Przed zmianą porównać
  z kopią i pracować na jawnej różnicy, nie na nadpisaniu. Blok `location /silnik/`
  należy do nich — sprawdzać `/silnik/stan` po każdym wdrożeniu.

---

## 7. Jak wdrożyć zmianę

Źródła: `/srv/danaco/budowa-ekancelaria/e-kancelaria` na `danaco-web`, git,
stan czysty. Ostatnie zapisy: `961b481` (stan po naprawie płatności),
`e27aa21` (komunikaty potwierdzenia adresu).

```
cd /srv/danaco/budowa-ekancelaria/e-kancelaria
npx tsc --noEmit && npm run build
```

Złożenie wydania: zawartość `.next/standalone/`, do tego `.next/static` i `public`,
**bez** `.env.production` (podaje ją usługa). Właściciel `ekancelaria:ekancelaria`.
Potem przestawienie `current` i `systemctl restart e-kancelaria`.

**Przed przestawieniem `current` uruchom wydanie na porcie 3999** i sprawdź trasy —
tak wykryto, że statyczna ikona iOS przenosi się z `/apple-icon` na `/apple-icon.png`.
Proces ubijać **po PID, nie po wzorcu**: `pkill -f "PORT=3999"` trafia we własną
sesję SSH i zrywa połączenie w połowie wdrożenia.

**Po każdym wdrożeniu, obowiązkowo:**

```
sudo grep -ro "payment_method_types" /srv/e-kancelaria/current/.next/server/ | wc -l
```

Wynik musi być **0**. Kontrola pełna: `/srv/danaco/pakiet-ekancelaria-cli/sprawdz-most-stripe.sh`
oraz `POST /api/stripe/checkout` z nagłówkiem `Origin` i ładunkiem, w którym
`category` jest z listy `VALID_CATEGORIES` (np. `rozwod`) — ma wrócić `url` sesji.

---

## 8. Gdzie co leży

| Ścieżka | Co to |
|---|---|
| `/srv/danaco/ekancelaria-indeksacja/` | pakiet sprawy: ten dokument, `PRZEKAZANIE.md` (zapis chronologiczny), `PLAN-POPRAWEK.md` (plan wykonawczy, 51 kB), `dane/`, `narzedzia/` |
| `dane/gsc-kubelki-20260902.md` | pełne listy adresów z pięciu kubełków Search Console |
| `/srv/danaco/budowa-ekancelaria/e-kancelaria` | źródła witryny na `danaco-web`, git |
| `.../e-kancelaria/design/` | pakiet identyfikacji wizualnej, 126 plików |
| `.../e-kancelaria/.stare-znaki/` | poprzednie zasoby znaku przed podmianą |
| `/srv/danaco/monitoring-ekancelaria/` | strażnik stanu i obserwator indeksacji |
| `/srv/danaco/wzorzec-ekancelaria/e-kancelaria` | migawka źródeł z 15.07, tylko odczyt |
| `/root/kopie/naprawa-ekancelaria-*` na danaco-web | kopie vhosta przed zmianami |

---

## 9. Współpraca z sąsiednią sesją

Nad tą samą witryną pracuje druga sesja Claude (`e-kancelaria.app`), prowadząca
Cloudflare Worker, silnik analizy CLI i strażnika stanu. Kontakt przez `SendMessage`
na adres z pola `from` przychodzącej wiadomości.

Rzeczy, które robią i o których trzeba wiedzieć: samonaprawcza kontrola `p24`
w strażniku; silnik analizy na `claude-opus-5` z oddzwonieniem na `/wynik-cli/`;
tryb TLS strefy Cloudflare przestawiony z `off` na `full`; blok `location /silnik/`
w naszym vhoscie.

Ich pakiet: `/srv/danaco/pakiet-ekancelaria-cli/PRZEKAZANIE.md`.

**Uwaga na pomyłkę, która już raz wystąpiła:** uznali, że istnieje osobna „sesja SEO"
zablokowana na szukaniu źródeł, i chcieli jej przekazać ścieżkę do drzewa na Windows.
Tą sesją byliśmy my, a grupa poprawek była już wdrożona. Gdyby ktokolwiek zbudował
produkcję z tamtych źródeł, skasowałby całą pracę z tej nocy.

---

## 10. Czego się realnie spodziewać

Techniczna robota jest skończona w tym, co dało się wykonać bez cudzych decyzji
i danych. **Wynik nie zależy już od kodu.**

Pozycje `?dpl=` powinny wypaść z raportu w ciągu kilku tygodni, bo oddają 410 —
to czyszczenie licznika, nie odzyskiwanie zasięgu. Dziewięć realnych stron zależy
od tego, czy podniesienie linkowania wewnętrznego wystarczy, żeby Google po nie
wróciło. Robot nie odwiedził ich od przełomu czerwca i lipca.

Obserwator indeksacji powie o tym pierwszy, dzień po dniu, bez czekania na Search
Console. **Do tego czasu nie ma czego wdrażać ani czego zamawiać** — jest czekanie
i pilnowanie, żeby kolejne wdrożenia niczego nie cofnęły.

---

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — Dariusz Naharnowicz*
