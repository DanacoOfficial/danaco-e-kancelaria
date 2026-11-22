---
name: ekancelaria-prowadzenie-laczne
description: >-
  Punkt wejscia do lacznego prowadzenia e-kancelaria.app po przejeciu dwoch sesji:
  platformy z engine analizy oraz indeksacji w Google. Stan sprawdzony, co czeka
  i na kogo, terminy, zasady wspolne i odsylacze do obu pakietow szczegolowych.
  Dokument obiegu wewnetrznego.
product: Danaco Core CRS
version: v0.1.0
date: 02.09.2026
mark: Danaco Core CRS
---
<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->

> **Stan 07.10.2026:** dokument historyczny z okresu danaco-web/danaco-system; ścieżki `/srv/danaco/...`,
> obserwator indeksacji i kopie zapasowe nie istnieją. Aktualny układ: `/srv/projects/danaco-e-kancelaria/README.md`,
> wdrożenie: `PROCEDURA-WDROZENIA.md`, ruch Googlebota: `/danaco-server/danaco-services/logs/danaco-e-kancelaria/production/googlebot/`.


# Prowadzenie laczne — e-kancelaria.app

## Uklad repozytorium i wydania (stan 19.10.2026)

Jedno monorepo `danaco-e-kancelaria`:

| Katalog | Zawartosc |
|---|---|
| `apps/e-kancelaria/aplikacja` | witryna Next.js 16 (strony, trasy `/api`, Stripe, dokumenty PDF) |
| `apps/e-kancelaria/worker` | Worker Cloudflare (D1, R2): sprawy, platnosci, konta, produkty |
| `apps/e-kancelaria/statyczne` | zasoby serwowane przez Caddy |
| `services/e-kancelaria/*` | proxy, generator PDF, engine analiz, LexArena (Python) |
| `deploy/<program>` | przepisy wydan (`release.conf`, `steps/build`, `activate`, `check`); opis w `deploy/README.md` |
| `tools/e-kancelaria` | monitoring, retencja, skrypty SEO i Search Console |

Wydania: `danaco-managed-deploy` (patrz `deploy/README.md` i `PROCEDURA-WDROZENIA.md`). Kontrole jakosci biegna dwa razy
z tych samych polecen: w `deploy/website/steps/build` i w `.github/workflows/kontrole.yml`. Limit ostrzezen eslint ma jedno zrodlo:
`ESLINT_MAX_WARNINGS` w `deploy/website/release.conf`.

**Stan kontroli (19.10.2026):** `npm run kontrola:tokeny` i `npm run kontrola:dostepnosc` przechodza lokalnie, wiec sa
w `deploy/website/steps/build` i w jobie `aplikacja` CI. `npm audit` w CI jest informacyjny (`continue-on-error`).
Testy engine analiz (`engine/` i `engine/testy`) oraz engine LexArena biegna w jobie `python`.

Od 02.09.2026 obie linie prac nad witryna prowadzi jedna sesja. Wczesniej byly dwie i kazda zostawila wlasne przekazanie; oba **zostaja w mocy jako pakiety szczegolowe**, ten dokument jest nad nimi.

**Jak czytac.** Tu jest stan, terminy i lista tego, co czeka na czlowieka. Po szczegoly techniczne siega sie do jednego z dwoch pakietow:

| Nurt | Pakiet | Co obejmuje |
|---|---|---|
| Platforma | `/srv/danaco/pakiet-ekancelaria-cli/PRZEKAZANIE.md` | lancuch zgloszenie → wynik, Cloudflare Worker, engine analizy CLI, platnosci, infrastruktura, kopie i monitor stanu |
| Indeksacja | `/srv/danaco/ekancelaria-indeksacja/PRZEKAZANIE-SESJI.md` | Search Console, dziewiec spornych stron, linkowanie wewnetrzne, dane strukturalne, identyfikacja wizualna, obserwator robota |

Pakiet indeksacji ma tez zapis chronologiczny (`PRZEKAZANIE.md`, 45 kB) i plan wykonawczy (`PLAN-POPRAWEK.md`, 51 kB) — do sprawdzania szczegolow, nie do wdrazania sie w sprawe.

## 0. Stan wykonania planu (aktualizacja 02.09.2026, tryb ciaglej pracy)

Wiekszosc planu zostala wykonana i zweryfikowana na produkcji. Pelne zestawienie po nurtach A-G:
`pakiet-ekancelaria-cli/dokumentacja/stan-wykonania-20260902.md`.

W skrocie zamkniete: token CF (do 01.11), szesc pakietow bez cichego przemapowania,
piec zawieszonych spraw przeliczonych + konta, baza LEX w engine, strefa `/przepisy`
(6 kodeksow, 73 art.), strefa konta osiagalna, polityka prywatnosci, zastrzezenia YMYL
na poradnikach, tytuly 143->8, wlasciwosc sadu, limity zalacznikow, procedura wdrozenia.

Czeka na Operatora: identyfikator GA4 (A1), panel Stripe (A3), decyzja Demo/premium (A2),
tresc wiadomosci do 2 klientow (A5), polozenie danych (E4), limit Workera (E5), token
hostingu (E6), kwoty i sygnatury prawne F1/F3/F4 i pelne F2 (weryfikacja prawnika).

Po punkcie kontrolnym obserwacji D-4: reszta nurtu D i skalowanie stron miejskich.

---

## 1. Stan sprawdzony 02.09.2026, 12:05 UTC

Sprawdzone teraz, nie przepisane z dokumentow poprzednikow.

| Element | Stan |
|---|---|
| Wydanie witryny | `2026-09-02-potwierdzenie`; w `releases/` zostaly `live` (29.07, punkt powrotu) i `prev` |
| Uslugi na danaco-web | `e-kancelaria`, `ekancelaria-analysis-proxy`, `nginx`, `fail2ban` — wszystkie czynne |
| Kontrola calosci | `sprawdz.sh` 12/12, `sprawdz-proxy-stripe.sh` odpowiedz 200 |
| Zegary na danaco-data | monitor stanu (30 min), kopia zapasowa (03:10), obserwator indeksacji (06:20) — wszystkie czynne |
| Token Cloudflare | `fd622a53` czynny, **wygasa 04.09.2026 00:00 UTC** |
| Tla stron | pliki w wydaniu bajtowo zgodne z tymi, ktore serwuje nginx — nadpisania nie sa przeterminowane |
| Obserwator robota | ostatni wpis z 08:28 podaje `robot_potwierdzony=0`, `dpl=[ 1 410]`, `bledy_ikony=0` — **potwierdzony Googlebot nie przyszedl** |
| Samonaprawa `p24` | jeden wpis w historii, 03:15:40, wydanie `2026-09-02-autor` |

## 2. Terminy

| Kiedy | Co |
|---|---|
| ~~04.09.2026, 00:00 UTC~~ (nieaktualne — token wymieniony 02.09, wazny do **01.11.2026**) | wygasa roboczy token Cloudflare. Nowy tworzy sie tokenem zarzadcy — przepis i identyfikatory grup uprawnien w pakiecie platformy, § 1. Bez tego znika dostep do Workera, D1 i strefy DNS. |
| **01.10.2026** | prog dochodowy do Funduszu Alimentacyjnego zmienia sie z 1209 na 1665 zl. `/porady/alimenty-jak-uzyskac` podaje dzis wylacznie stary prog. Poprawka niezalezna od wszystkiego innego. |

## 3. Na decyzje Operatora

1. **Piec zawieszonych zgloszen** w bazie, w tym dwa od klientow zewnetrznych z pakietem `pro` (`t.markowski23@gmail.com` z 07.07, `martajarzab92@gmail.com` z 16.07). Wszystkie sprzed migracji, wszystkie bez sesji Stripe. Czy wznawiamy analizy i czy odzywamy sie do tych osob. Sesja niczego z nimi nie robila.
2. **Zdanie „Cytujemy zrodla — zawsze" na `/o-nas`.** Na stronach poradnikowych nie ma ani jednego odsylacza zewnetrznego. Blizniacza deklaracja o odsylaczach do ISAP i HUDOC zostala usunieta ze strony precedensow jako nieprawdziwa; ta zostala. Wskazane zrodla to Danaco LEX i `sip-lex.pl`, przy czym **`sip-lex.pl` nie dziala** (brak HTTPS, po HTTP strona parkingowa OVH), a Danaco LEX dziala i ma szybkie adresy `/akty?q=`. Temat byl odlozony do przebudowy bazy — do rozstrzygniecia: usunac zdanie, oslabic je, czy wdrozyc cytowanie.
3. **Obciazenie abonamentu.** Analiza kazdego klienta liczy sie na koncie `support@danaco-core.pl`, ktore ma limity sesyjne. Przy wiekszym ruchu: wiecej analiz rownoleglych niz dzisiejsze dwie, czy dokupienie przepustowosci. Sygnal do obserwowania — wpisy `limit_konta` w tabeli `analizy_cli`.
4. **Reguly limitu zadan w Cloudflare.** Plan Free dopuszcza jedna regule, a zajmuje ja `Leaked credential check`. Warianty: wyzszy plan, oddanie tego miejsca regule dla API, limitowanie w kodzie Workera, albo nic. Dzis licznik w kodzie siedzi w pamieci jednej instancji i nie dziala.
5. **Piec odsylaczy prawnych w stopce.** Strony prawne zbieraja 18,6% autorytetu wewnetrznego, miejskie 14,2%; usuniecie pieciu podnioslo by miejskie do 19,4%. Ktore dokumenty musza byc dostepne z kazdej podstrony — **to pytanie do prawnika, nie decyzja techniczna**. `/polityka-prywatnosci` i `/polityka-cookies` zostaja bezwzglednie.
6. **Zastrzezenie prawne na stronach YMYL.** Jest na trzech z dwudziestu. Autor zbiorowy zostal wdrozony, jawne zastrzezenie na pozostalych — czeka.

## 4. Na weryfikacje przez czlowieka i na dane

- **Kwota 900 zl** na `/porady/alimenty-jak-uzyskac` — ustalenie modelu mowi, ze limit z Funduszu Alimentacyjnego to 1000 zl. Nie zmieniano.
- **Sygnatura III CZP 45/19** na stronie precedensow — ustalenie modelu przypisuje teze do III CZP 29/16, a dokument pod 45/19 na `sn.pl` zwraca 404. Nie zmieniano.
- **Wydzialy sadow w pietnastu miastach.** Karta boczna wskazuje jeden sad wlasciwy, podczas gdy `/miasta/warszawa` tej samej witryny mowi, ze wlasciwosc zalezy od dzielnicy. To jedyna tresc naprawde unikalna dla pary temat-miasto i jedyna, ktorej nie da sie podstawic z szablonu.
- **`KSIEGA-ZNAKU.md`** — `design/PORTFOLIO.md` wskazuje ja jako zrodlo regul pola ochronnego i rozmiarow minimalnych; nie ma jej w przeslanym katalogu. Znak wstawiono w rozmiarach z ukladu strony.

## 5. Do zrobienia z serwerow

Kolejnosc wynika z wagi handlowej, nie z trudnosci.

1. **Pomiar lejka.** W dwa tygodnie kilkaset wejsc na `/zgloszenie` i **ani jednego wyslania formularza**; rejestr porzucen ma jeden wpis za caly okres. Aplikacja emituje juz zdarzenia `checkout_initiated`, `checkout_redirect`, `wizard_step_back`, ale **nie ma ich kto odebrac** — w budowie ani w srodowisku nie ma zadnego identyfikatora pomiaru. Dopoki tego nie ma, nie wiadomo, gdzie klienci odpadaja, i kazda inna poprawka jest zgadywaniem.
2. **Polityka prywatnosci § 14** — bez Anthropic, Resend i OVH; gotowa tresc w `pakiet-ekancelaria-cli/dokumentacja/do-wykonania-przez-operatora.md` § 5.1.
3. **Worker:** wgrywanie plikow bez uwierzytelnienia, brak listy dozwolonych podtypow, `MODEL_MAP` sciezki zapasowej na poprzedniej generacji modeli, brak ograniczenia polozenia danych przy deklaracji „Serwery w UE".
4. **Witryna:** 143 tytuly dluzsze niz 65 znakow (gotowa lista propozycji w `dokumentacja/tytuly-do-skrocenia.csv`), etykieta pola newslettera i nazwy pieciu przyciskow karuzeli, `lastmod` map z czasu zadania, rozjazd limitu zalacznikow 10 MB w interfejsie kontra 20 MB w API, realna naprawa trasy `/apple-icon` (dzis maskuje ja alias w nginx).
5. **Drugi krok zdjecia `Disallow: /wynik/`** — dopiero po sprawdzeniu skutku pierwszego. Nie odwracac kolejnosci.

## 6. Zasady wspolne — z czego wzielo sie kazde dzisiejsze zalamanie

1. **Wdrozenie witryny uzgadnia sie przed budowa.** 02.09 poszlo siedem wydan w kilka godzin i dwa razy zablokowaly cala sprzedaz. Tryb: zmiana w drzewie `aplikacja/`, osobny zapis w gicie, dolaczenie do najblizszego wdrozenia.
2. **Zgodnosc wyrenderowanych stron nie dowodzi zgodnosci zrodel.** Porownanie 174 stron nie wykazalo ani jednej roznicy i mimo to przepuscilo jedna linijke w trasie API, ktora zatrzymala sprzedaz. Trasy API nie generuja HTML. Sprawdzac wprost miejsca, gdzie kod wola cos platnego albo zewnetrznego.
3. **Po kazdym wdrozeniu:** `sudo grep -ro "payment_method_types" /srv/danaco/e-kancelaria/serwis/current/.next/server/ | wc -l` musi dac **0**; `npm test` (wszystkie testy przechodza); `npm run kontrola:tokeny`; `npm run kontrola:dostepnosc`; `https://e-kancelaria.app/engine/stan` odpowiada 200; tla i ikona w `public/` zgodne z tymi w `/srv/danaco/e-kancelaria/infrastruktura/statyczne`. Raz na kilka wydan warto przejsc cala mape witryny (`tools/e-kancelaria/skrypty/kontrola-witryny.py`) — tak wyszla awaria bazy prawa 04.09, ktorej nie widzial zaden monitor. **`sprawdz.sh` z wczesniejszych zapisow nie istnieje na zadnym serwerze** — sprawdzone 04.09; nie szukac go i nie powolywac sie na niego.
4. **Vhost nginx nalezy do obu nurtow.** Pracowac na jawnej roznicy wobec kopii w `danaco-web:/root/kopie/`, nigdy przez nadpisanie calosci.
5. **Zrodlem produkcji jest wylacznie `danaco-web:/srv/danaco/e-kancelaria/aplikacja`.** Migawka `wzorzec-ekancelaria` (15.07) jest trujaca dla witryny i wierna dla Workera. Drzewo z komputera Operatora nie zawiera prac z nocy 1–2.09 — jesli kiedys potrzebne, to przez scalenie, nigdy podmiane.
6. **Naglowek przegladarki nie dowodzi, kim jest robot.** Jedyny wiarygodny sprawdzian to odwrotny DNS z potwierdzeniem w przod. Obserwator indeksacji tak robi; kazda nowa sonda tez musi.
7. **Sekretow nie wypisywac na ekran** ani nie przekazywac argumentem polecenia. Po kazdej zmianie sekretu sprawdzac **liste nazw** — jeden bledny `wrangler secret put` wpisal wartosc do nazwy i kosztowal miesiace niedzialajacej sciezki platnosci.

## 7. Czego sie realnie spodziewac

Po stronie kodu praca jest zrobiona w tym, co nie wymaga cudzych decyzji i danych. Dziewiec spornych stron zalezy teraz od tego, czy podniesione linkowanie wewnetrzne wystarczy, zeby Google po nie wrocilo; robot nie odwiedzil ich od przelomu czerwca i lipca, a dzis robi okolo 23 zadania na dobe przy 169 adresach w mapie. Pozycje `?dpl=` wypadna z raportu same, bo oddaja 410 — to czyszczenie licznika, nie odzyskiwanie zasiegu. **Realnie odzyskiwalnych jest dziewiec pozycji, nie trzydziesci dwie.**

Po stronie handlowej rozstrzygniecie nie zapadnie w kodzie, tylko w pomiarze: dopoki nie wiadomo, na ktorym kroku odpada komplet odwiedzajacych, nie ma czego naprawiac w lejku.

---

## 8. Stan na 03.09.2026 — sprostowania i wdrozenia

**Zapisy wyzej, ktore sa juz nieaktualne.** Sprawdzone tego dnia, nie przepisane.

| Zapis w tym dokumencie | Stan faktyczny 03.09 |
|---|---|
| § 2 — token Cloudflare wygasa 04.09 | wymieniony, wazny do **01.11.2026**, status czynny |
| § 5.1 — zdarzen lejka nie ma kto odebrac | odbiera je wlasny punkt `/track` na Workerze, zapis do `funnel_events`; identyfikator GA4 przestal byc warunkiem pomiaru |
| § 0 — `/konsultacja` zwraca 404 | zwraca 200, strona kompletna, w mapie witryny |
| § 1 — `robot_potwierdzony=0` | **96** potwierdzonych wizyt Googlebota na dobe; sporne strony nadal nietkniete |
| § 5.4 — `lastmod` z czasu zadania | naprawione, data stanu w `src/data/data-stanu.ts` |

**Wdrozone 03.09 — komplet.** Dzien zamknal sie okolo dwudziestoma wydaniami witryny
i Workera. Ponizej po obszarach; pelna lista pozycji z uwagami: `~/plan prac.html`
(na danaco-data i danaco-web).

*Engine i modele*
- Worker `d99b362e` — analizy na `claude-opus-5` z wysilkiem medium takze na sciezce zapasowej, usuniety `temperature` (Opus 5 i Sonnet 5 odrzucaja go bledem 400), limit czasu 30 minut, limit odpowiedzi 50 tys. tokenow, przeliczone stawki.
- danaco-system — `ENGINE_LIMIT_CZASU` 900 → 1800 s; `ENGINE_ROWNOLEGLE` 2 → 4 (engine ma cztery konta w rotacji, pracowaly dwa).
- Rejestr `analizy_cli` zbiera **takze udane biegi**, z czasem, modelem i kontem — dotad wylacznie awarie, wiec nie dalo sie zmierzyc ani czasu analizy, ani zuzycia abonamentu.

*Pieniadze i naduzycia*
- **Kwota platnosci liczona z cennika po stronie serwera**, sprawdzana dwukrotnie: w trasie platnosci i w webhooku przed uruchomieniem analizy. Do 03.09 pakiet za 449 zl mozna bylo kupic za zlotowke.
- **Ochrona przed zalewem zadan dziala** — klucz ze wzorca trasy zamiast pelnej sciezki plus licznik trwaly w D1 dla tras kosztownych. Sprawdzone: 5 przechodzi, 6. daje 429.
- **Promocje lojalnosciowe usuniete** w calosci (strona, pasek, panel, trasy Workera, rabat w platnosci).
- **Kopia bazy D1** wpieta w zegar kopii, ze sprawdzeniem, czy zrzut wczytuje sie do pustej bazy.

*Danaco LEX*
- Pelne nazwy aktow zamiast skrotow w widokach; dodane pole `nazwaDopelniacz`, bo mianownik dawal „art. 56 Kodeks rodzinny".
- Zakladka nazwana **Danaco LEX**; wyszukiwarka przeniesiona z 4. na 2. miejsce strony glownej.
- **Omowienie wynikow na Haiku przez API Workera: 2,8 s.** Wczesniej szlo przez engine CLI i **zawsze** przekraczalo limit 45 s — funkcja nie dzialala nigdy od powstania.
- **Wyszukiwarka wymaga konta** (kontrola po stronie serwera, 401). Strony przepisow zostaja publiczne — 73 adresy w mapie nietkniete. Powrot po zalogowaniu do miejsca, z ktorego klient przyszedl; adresy zewnetrzne odrzucane.

*Pan Paragraf*
- Asystent na Haiku przez Workera: **2,3 s zamiast 16,6**. Prompt z jawnym opisem, czym platforma jest i czego NIE robi, oraz **zakazem podawania jakichkolwiek liczb** — terminow, kwot, sygnatur. Po pierwszym wdrozeniu twierdzil, ze analize robi „jeden z naszych adwokatow"; po drugim podal 7 dni na sprzeciw zamiast 14.

*Zaplecze administracyjne*
- Osobna sekcja `/administracja` z czterema raportami: przeglad, lejek i zdarzenia, sprawy (filtr po statusie, ponowienie analizy), platnosci.
- **Rola w bazie** (`users.rola`) zamiast wykazu adresow w zmiennej srodowiskowej; wykaz zostaje jako rozruch, bo 2 z 3 kont administracyjnych nie ma jeszcze wpisu w bazie.
- **Wykaz zdarzen uzgodniony z kodem witryny** — piec zdarzen wysylanych przez kreator i strone glowna bylo po cichu odrzucanych przez Workera. Kreator zglasza tez `form_error`.

*Wyglad i tresc*
- Znacznik 24/7 usuniety z paska; **Strefa Uzytkownika** obok Strefy Kancelarii.
- Stopka: wszystkie kolumny po szesc pozycji, nadmiar za „Pokaz wiecej". Sekcja miast zwijana elementem `details`, wiec 56 odsylaczy i 15 kafli **zostaje w kodzie strony** — linkowanie wewnetrzne nietkniete.
- **Tabela porownania pakietow czytelna dla czytnika ekranu**: 84 komorki (42+42) dostaly tekst. Pomiar ksiegi potwierdzony co do sztuki.
- **Jedna drabina warstw nakladania**; powiadomienie podniesione z 60 na 80, bo trafialo pod panel czatu (63).
- **Warstwa apli** — cztery stopnie bieli zamiast jedenastu dowolnych przezroczystosci na 40 uzyc.
- **Kontrola scalenia**: `npm run kontrola:tokeny`, wpieta w procedure wdrozenia. Stan wyjsciowy 505 literalow barwy, 0 wartosci warstw. Sprawdzone, ze zatrzymuje przyrost.
- **Atlas** — usuniete twierdzenie o zagregowaniu z sieci Danaco (n=5), znikla przeterminowana data aktualizacji, zastrzezenie przeniesione z dolu strony do liczb.
- **Ksiega marki w projekcie** (`design/`, zapis `c86d7b0`, 389 plikow) razem z brakujaca dotad `KSIEGA-ZNAKU.md`.

**Pomiar stron miejskich po poprawce.** Usunieto tresc nie na temat, ale podobienstwo stron tego samego tematu miedzy miastami wzroslo z 54% do 74%, bo usunieta tresc byla tym, co je odrozniało. Zadna z tych postaci nie odblokuje indeksacji — wyjscie jest redakcyjne. Do rozstrzygniecia: zostawic, wycofac (`git revert f71f5ca`), czy dokonczyc trescia per para temat-miasto.

**Zagrozenia zgloszone 03.09 — stan.** Trzy najpilniejsze **zamkniete** tego samego
dnia: kwota platnosci, ochrona przed zalewem, kopia bazy D1. Zamkniete tez:
`funnel_events` dopisane do schematu.

**Zostaje otwarte:**
- **Blokada Demo po adresie IP** — zablokuje wszystkich za CGNAT operatora komorkowego. Tabela `demo_uzycia` pusta, wiec wada jeszcze nie zadzialala; przy wygaszaniu Demo znika sama.
- **Wgrywanie plikow bez sprawdzenia `access_token`** — kto zna identyfikator sprawy, moze dolozyc plik. Zaostrzenie idzie po stronie witryny najpierw (zasada z procedury wdrozenia).
- **Prog alimentacyjny 1665 zl** podany jako obowiazujacy; wchodzi 01.10, do konca wrzesnia jest 1209 zl. Tresc prawna — czeka na decyzje.
- **Piec opinii klientow z inicjalami** (`src/data/social-proof.ts`) opisuje sprawy, ktorych nie bylo. Na witrynie prowadzacej platna kampanie to ryzyko regulacyjne, nie tylko wizerunkowe. Decyzja produktowa Operatora.
- **Zdanie „Cytujemy zrodla — zawsze"** na `/o-nas` bez pokrycia (pozycja 2 z § 3).

**Czeka na cztery decyzje Operatora i blokuje cennik:** generator pisma w DOCX/PDF.
Kontrakt wejscia mowi, ze generator i szablony przygotowuje Operator; do rozstrzygniecia
format, miejsce dzialania, struktura wg art. 126–128 KPC i marka na dokumencie.
Dopoki pakiet z pismem oddaje plik `.txt`, podnoszenie cen jest nie do obrony.

**Pasek gorny — zostaje Operatorowi.** Ksiega mierzy, ze pasek wymaga 1686 px tresci
przy rzutni ~1790 px, a pokazuje sie od 1024 px: przy 1265 px strona przewija sie
w bok o 215 px. Zejscie z trzynastu pozycji do pieciu wymaga rozstrzygniecia,
co z czym pogrupowac — decyzja projektowa, nie techniczna.

**Waga witryny — sprostowanie.** Zapis o 1,8 MB byl bledny: pomiar wykonano bez naglowkow kompresji i bez deklaracji obslugi WebP, wiec serwer podawal wersje nieskompresowane. Rzeczywista waga strony glownej to **471 kB** (44 kB kodu, 319 kB skryptow i stylow, 108 kB tla). WebP jest wdrozony po stronie nginx z negocjacja zawartosci — nie ma tu pracy do wykonania.

**Nauka z tego pomiaru.** Pomiary wydajnosci i tresci wykonywac naglowkami, ktore wysyla przegladarka (`Accept-Encoding`, `Accept: image/webp`). Trzy bledne ustalenia z 03.09 wzialy sie z pomiaru narzedziem zachowujacym sie inaczej niz przegladarka.


---

## 9. Stan na 04.09.2026, 02:00 UTC — sesja przejmujaca

Plan wykonany w kodzie i **przepiety na produkcje 02:31–02:35 UTC** (witryna `2026-09-04-pakiet`, Worker `6ba0bd93`, proxy z poprawka). Protokol z zapisami, kolejnoscia przepiecia i kontrola:
`pakiet-ekancelaria-cli/dokumentacja/prace-20260904.md`. Plan pozycji: `~/plan prac.html` (57 z 73 wykonane).

**Nowe ustalenia (potwierdzone w kodzie):** proxy `analysis_proxy.py:207` — `NameError limit_s`, oddzwonienie nie dochodzilo
od 03.09 11:40; koszyk resetowal wybor do `pro`; strona glowna oglaszala „0 zl za 1 wgrany dokument"
(`BASE_PLANS[0]` = Demo po przywroceniu szesciu pakietow); webhook Stripe zwracal 200 po nieudanym przekazaniu.
Wszystko naprawione w zrodlach.

**Wdrozenie:** do ok. 02:20 UTC klasyfikator uprawnien odmawial `sudo ln`/restartu, `sudo install` proxy i `wrangler deploy`;
po ponownym wywolaniu zlecenia przez Operatora polecenia przeszly i przepiecie zostalo wykonane (§ 4b protokolu).
Kontrola po przepieciu z § 5 — zaliczona; do obserwacji: pierwszy wpis `oddzwonienie dostarczone` w `proxy.log`
i `wynik-gotowy` w `poczta_dziennik` po najblizszej realnej analizie. Stan zrodel 02:50 UTC: witryna `b338a8e`
(wszystkie pary temat–miasto z wlasna trescia; testy przechodza), Worker `315ed88`.

**Sprostowanie do § 6.3:** `sprawdz.sh` istnieje — `/srv/danaco/pakiet-ekancelaria-cli/sprawdz.sh` na danaco-data.

**Lustro Workera:** repozytorium Workera (dzis katalog `apps/e-kancelaria/worker` w monorepo) bylo lustrzane odswiezane co godzine na danaco-data.

**02:40–02:57 UTC, na polecenia Operatora z czatu:** nowy cennik 149/299/399/449/549/1000 wdrozony (e22, `6b9a99d`); wyszukiwarka
LEX zdjeta spod hero i przeniesiona pod „Co dostajesz” z tytulem wiazacym ja z analiza; pakiet Demo wycofany (e24) — przyciski
prowadza na `/przyklad-analizy`, Worker odrzuca plan `demo`; naglowek kosztow na stronach miejskich gramatyczny.
Uwaga dla nastepnej sesji: **zrzut ekranu Operatora pokazywal stara strone z pamieci przegladarki** — przy rozbieznosci
miedzy zrzutem a produkcja sprawdzac `curl --compressed` zanim sie cokolwiek zmieni.

**04.09 11:08–11:50 UTC, na polecenie Operatora „pracuj caly czas nad e-kancelaria.app” (protokol `prace-20260904.md` § 4r):**
dziewiec wydan witryny (`…-jezyk-neutralny` → `…-sitemap`, HEAD `f630b93`) i Worker `d191b662`: jezyk neutralny plciowo
(72 + 8 + 6 miejsc, zero form „-les” w witrynie i poczcie), tytuly/opisy meta w limitach, tytul strony glownej z marka,
naglowki `/cennik`, 89 cudzyslowow „…”, `robots.txt` `?_rsc=`, `/zgloszenie` w mapie, nginx: HTML bez `s-maxage` roku
i `/przepisy` `burst=30`. **Zrodlo „banerow z 99 zl”, ktore Operator widzial po wdrozeniu cennika: widzet czatu mial osobna,
zaszyta tabele cen** — zmiana cennika to trzy miejsca (`plans.ts`, `/cennik`, `ChatWidget.tsx`). Nierozstrzygniete, do decyzji:
potrojne nazewnictwo pakietow, siatka „Rodzaje spraw”, obietnice czasu odpowiedzi (24h/4h, „kilka godzin”). Zasada: kopie
vhostow nginx trzymac w `/etc/nginx/kopie/`, nigdy w `sites-enabled/`.

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — Dariusz Naharnowicz*
