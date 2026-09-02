---
name: ekancelaria-prowadzenie-laczne
description: >-
  Punkt wejscia do lacznego prowadzenia e-kancelaria.app po przejeciu dwoch sesji:
  platformy z silnikiem analizy oraz indeksacji w Google. Stan sprawdzony, co czeka
  i na kogo, terminy, zasady wspolne i odsylacze do obu pakietow szczegolowych.
  Dokument obiegu wewnetrznego.
product: Danaco Core CRS
version: v0.1.0
date: 02.09.2026
mark: Danaco Core CRS
---

# Prowadzenie laczne — e-kancelaria.app

Od 02.09.2026 obie linie prac nad witryna prowadzi jedna sesja. Wczesniej byly dwie i kazda zostawila wlasne przekazanie; oba **zostaja w mocy jako pakiety szczegolowe**, ten dokument jest nad nimi.

**Jak czytac.** Tu jest stan, terminy i lista tego, co czeka na czlowieka. Po szczegoly techniczne siega sie do jednego z dwoch pakietow:

| Nurt | Pakiet | Co obejmuje |
|---|---|---|
| Platforma | `/srv/danaco/pakiet-ekancelaria-cli/PRZEKAZANIE.md` | lancuch zgloszenie → wynik, Cloudflare Worker, silnik analizy CLI, platnosci, infrastruktura, kopie i straznik stanu |
| Indeksacja | `/srv/danaco/ekancelaria-indeksacja/PRZEKAZANIE-SESJI.md` | Search Console, dziewiec spornych stron, linkowanie wewnetrzne, dane strukturalne, identyfikacja wizualna, obserwator robota |

Pakiet indeksacji ma tez zapis chronologiczny (`PRZEKAZANIE.md`, 45 kB) i plan wykonawczy (`PLAN-POPRAWEK.md`, 51 kB) — do sprawdzania szczegolow, nie do wdrazania sie w sprawe.

## 0. Stan wykonania planu (aktualizacja 02.09.2026, tryb ciaglej pracy)

Wiekszosc planu zostala wykonana i zweryfikowana na produkcji. Pelne zestawienie po nurtach A-G:
`pakiet-ekancelaria-cli/dokumentacja/stan-wykonania-20260902.md`.

W skrocie zamkniete: token CF (do 01.11), szesc pakietow bez cichego przemapowania,
piec zawieszonych spraw przeliczonych + konta, baza LEX w silniku, strefa `/przepisy`
(6 kodeksow, 73 art.), strefa konta osiagalna, polityka prywatnosci, zastrzezenia YMYL
na 15 poradnikach, tytuly 143->8, wlasciwosc sadu, limity zalacznikow, procedura wdrozenia.

Czeka na Operatora: identyfikator GA4 (A1), panel Stripe (A3), decyzja Demo/premium (A2),
tresc wiadomosci do 2 klientow (A5), polozenie danych (E4), limit Workera (E5), token
Vercel (E6), kwoty i sygnatury prawne F1/F3/F4 i pelne F2 (weryfikacja prawnika).

Po bramce obserwacji D-4: reszta nurtu D i skalowanie stron miejskich.

---

## 1. Stan sprawdzony 02.09.2026, 12:05 UTC

Sprawdzone teraz, nie przepisane z dokumentow poprzednikow.

| Element | Stan |
|---|---|
| Wydanie witryny | `2026-09-02-potwierdzenie`; w `releases/` zostaly `live` (29.07, punkt powrotu) i `prev` |
| Uslugi na danaco-web | `e-kancelaria`, `ekancelaria-most`, `nginx`, `fail2ban` — wszystkie czynne |
| Kontrola calosci | `sprawdz.sh` 12/12, `sprawdz-most-stripe.sh` odpowiedz 200 |
| Zegary na danaco-data | straznik stanu (30 min), kopia zapasowa (03:10), obserwator indeksacji (06:20) — wszystkie czynne |
| Token Cloudflare | `fd622a53` czynny, **wygasa 04.09.2026 00:00 UTC** |
| Tla stron | pliki w wydaniu bajtowo zgodne z tymi, ktore serwuje nginx — nadpisania nie sa przeterminowane |
| Obserwator robota | ostatni wpis z 08:28 podaje `robot_potwierdzony=0`, `dpl=[ 1 410]`, `bledy_ikony=0` — **potwierdzony Googlebot nie przyszedl** |
| Samonaprawa `p24` | jeden wpis w historii, 03:15:40, wydanie `2026-09-02-autor` |

## 2. Terminy

| Kiedy | Co |
|---|---|
| **04.09.2026, 00:00 UTC** | wygasa roboczy token Cloudflare. Nowy tworzy sie tokenem zarzadcy — przepis i identyfikatory grup uprawnien w pakiecie platformy, § 1. Bez tego znika dostep do Workera, D1 i strefy DNS. |
| **01.10.2026** | prog dochodowy do Funduszu Alimentacyjnego zmienia sie z 1209 na 1665 zl. `/porady/alimenty-jak-uzyskac` podaje dzis wylacznie stary prog. Poprawka niezalezna od wszystkiego innego. |

## 3. Na decyzje Operatora

1. **Piec zawieszonych zgloszen** w bazie, w tym dwa od klientow zewnetrznych z pakietem `pro` (`t.markowski23@gmail.com` z 07.07, `martajarzab92@gmail.com` z 16.07). Wszystkie sprzed migracji, wszystkie bez sesji Stripe. Czy wznawiamy analizy i czy odzywamy sie do tych osob. Sesja niczego z nimi nie robila.
2. **Zdanie „Cytujemy zrodla — zawsze" na `/o-nas`.** Na pietnastu stronach poradnikowych nie ma ani jednego odsylacza zewnetrznego. Blizniacza deklaracja o odsylaczach do ISAP i HUDOC zostala usunieta ze strony precedensow jako nieprawdziwa; ta zostala. Wskazane zrodla to Danaco LEX i `sip-lex.pl`, przy czym **`sip-lex.pl` nie dziala** (brak HTTPS, po HTTP strona parkingowa OVH), a Danaco LEX dziala i ma szybkie adresy `/akty?q=`. Temat byl odlozony do przebudowy bazy — do rozstrzygniecia: usunac zdanie, oslabic je, czy wdrozyc cytowanie.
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

1. **Wdrozenie witryny uzgadnia sie przed budowa.** 02.09 poszlo siedem wydan w kilka godzin i dwa razy zablokowaly cala sprzedaz. Tryb: zmiana w drzewie `budowa-ekancelaria`, osobny zapis w gicie, dolaczenie do najblizszego wdrozenia.
2. **Zgodnosc wyrenderowanych stron nie dowodzi zgodnosci zrodel.** Porownanie 174 stron nie wykazalo ani jednej roznicy i mimo to przepuscilo jedna linijke w trasie API, ktora zatrzymala sprzedaz. Trasy API nie generuja HTML. Sprawdzac wprost miejsca, gdzie kod wola cos platnego albo zewnetrznego.
3. **Po kazdym wdrozeniu:** `sudo grep -ro "payment_method_types" /srv/e-kancelaria/current/.next/server/ | wc -l` musi dac **0**; `sprawdz.sh` 12/12; `/silnik/stan` odpowiada; tla i ikona w `public/` zgodne z tymi w `/var/www/e-kancelaria-statyczne`.
4. **Vhost nginx nalezy do obu nurtow.** Pracowac na jawnej roznicy wobec kopii w `danaco-web:/root/kopie/`, nigdy przez nadpisanie calosci.
5. **Zrodlem produkcji jest wylacznie `danaco-web:/srv/danaco/budowa-ekancelaria/e-kancelaria`.** Migawka `wzorzec-ekancelaria` (15.07) jest trujaca dla witryny i wierna dla Workera. Drzewo z komputera Operatora nie zawiera prac z nocy 1–2.09 — jesli kiedys potrzebne, to przez scalenie, nigdy podmiane.
6. **Naglowek przegladarki nie dowodzi, kim jest robot.** Jedyny wiarygodny sprawdzian to odwrotny DNS z potwierdzeniem w przod. Obserwator indeksacji tak robi; kazda nowa sonda tez musi.
7. **Sekretow nie wypisywac na ekran** ani nie przekazywac argumentem polecenia. Po kazdej zmianie sekretu sprawdzac **liste nazw** — jeden bledny `wrangler secret put` wpisal wartosc do nazwy i kosztowal miesiace niedzialajacej sciezki platnosci.

## 7. Czego sie realnie spodziewac

Po stronie kodu praca jest zrobiona w tym, co nie wymaga cudzych decyzji i danych. Dziewiec spornych stron zalezy teraz od tego, czy podniesione linkowanie wewnetrzne wystarczy, zeby Google po nie wrocilo; robot nie odwiedzil ich od przelomu czerwca i lipca, a dzis robi okolo 23 zadania na dobe przy 169 adresach w mapie. Pozycje `?dpl=` wypadna z raportu same, bo oddaja 410 — to czyszczenie licznika, nie odzyskiwanie zasiegu. **Realnie odzyskiwalnych jest dziewiec pozycji, nie trzydziesci dwie.**

Po stronie handlowej rozstrzygniecie nie zapadnie w kodzie, tylko w pomiarze: dopoki nie wiadomo, na ktorym kroku odpada komplet odwiedzajacych, nie ma czego naprawiac w lejku.

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — Dariusz Naharnowicz*
