# Księga marki e-kancelaria.app

Pakiet wydawniczy. Każdy tom ma trzy podkatalogi:

* `dokumentacja/` — rozdziały do czytania (HTML, PDF). To jest to, co się otwiera.
* `zrodla/` — skrypty i pliki danych, z których dokumentacja powstaje.
* `pliki/` — wyniki do użycia w produkcji (CSS, SVG, obrazy).

## Nazewnictwo

Katalogi i pliki: małe litery, bez polskich znaków, bez spacji, wyrazy łączone
łącznikiem. Każdy plik zaczyna się od numeru tomu i rozdziału, więc kolejność
alfabetyczna jest kolejnością księgi.

    06-dokumenty-i-identyfikacja/dokumentacja/06-04-wizytowka-koperta-teczka.html
    └── tom 06          └── dział          └── tom 06, rozdział 04

## Pliki współdzielone

Znak (`znak.py`), powłoka tablic (`wspolne.py`) i tokeny leżą w jednym miejscu,
nie w kopii przy każdym rozdziale. Rozdział, który ich używa, sięga do tomu,
w którym mieszkają:

* znak — `01-znak/zrodla/znak.py`
* tokeny — `08-utrzymanie/pliki/`
* powłoka i kontrola — `99-kontrola/`

## Jak otwierać

Wszystkie dokumenty otwierają się dwuklikiem w przeglądarce, bez serwera i bez
instalowania czegokolwiek. Jeden wyjątek: podgląd prymitywów
(`04-interfejs/zrodla/podglad/`) ładuje moduły ES, których przeglądarka nie wczyta
z adresu `file://` — ta strona sama o tym mówi po otwarciu i podaje polecenie.
Gotowa, samodzielna wersja tego samego podglądu leży obok, w
`04-interfejs/dokumentacja/`, i otwiera się normalnie.

## Kontrola przed wydaniem

    python3 99-kontrola/kontrola-scalenia.py

Jedno polecenie uruchamia komplet trzynastu kontroli i zwraca jeden kod wyjścia.
Kontrola uruchamiana ręcznie działa dopóty, dopóki ktoś o niej pamięta; kontrola
wpięta w proces scalenia działa wtedy, gdy nikt o niej nie pamięta — a to jedyny stan,
który utrzymuje się przez lata.

Osobno, gdy trzeba zobaczyć szczegóły:

    node 99-kontrola/kontrola-pakietu.cjs     układ, kontrast, pola dotykowe
    python3 99-kontrola/spojnosc.py           te same liczby w różnych rozdziałach
    node 99-kontrola/rytm-pionowy.cjs         wiersz i marginesy na module 4 px
    python3 99-kontrola/geometria-ikon.py     siatka, kąty i promienie w ikonach
    python3 99-kontrola/kopie-tokenow.py      czy paleta ma nadal jedno źródło
    python3 99-kontrola/arkusz-wdrozeniowy.py składa arkusz i sprawdza pokrycie odwołań
    python3 99-kontrola/pochodzenie.py        czy każda liczba o serwisie ma datę pomiaru
    python3 99-kontrola/format-kreacji.py     wymiar i waga plików reklamowych
    python3 99-kontrola/duplikaty.py          ten sam plik pod dwiema nazwami
    python3 99-kontrola/odnosniki.py          każdy odnośnik trafia w istniejący plik
    python3 99-kontrola/poprawnosc-znacznikow.py  parsowalność HTML/SVG i zbilansowanie CSS
    python3 99-kontrola/zgodnosc-tokenow.py    JSON i CSS tokenów mówią to samo
    python3 99-kontrola/warianty-znaku.py     warianty znaku mają tę samą geometrię

Każda kontrola opisuje, co bada i co znalazła, w rozdziale
`08-utrzymanie/dokumentacja/08-02-kontrole-maszynowe.html`. Wyjątki od reguł muszą
być zadeklarowane w samym dokumencie — atrybutem `data-kontrola` przy elemencie
albo `meta name="wycofane"` w nagłówku — nigdy uciszane w kodzie kontroli.

## Kreacje do wysyłki

Każda kreacja istnieje w dwóch postaciach. Plik bez sufiksu ma dokładny format
sieci reklamowej i to on idzie do wysyłki; plik z sufiksem `-2x` jest tym samym
kadrem w podwójnej gęstości, do podglądu i prezentacji. Sieć displayowa sprawdza
piksele i wagę, nie intencję — plik nazwany `300x250`, który ma 600 x 500 px,
zostaje odrzucony bez komentarza.

## Co wdrożyć

    08-utrzymanie/pliki/e-kancelaria.css

Jeden arkusz złożony z siedmiu rozdziałów — tokeny, skala typograficzna, odstępy,
warstwy, ognisko klawiatury, ruch i warstwa ciemna. Nagłówek każdej części mówi,
z którego rozdziału pochodzi, więc poprawkę wnosi się tam, a nie w arkuszu.
Składanie sprawdza przy okazji, czy każde `var(--x)` ma gdzie sięgnąć: odwołanie
w próżnię nie wywala strony, tylko cicho zostawia element bez barwy.


## Przebudowa

Dokumentacja powstaje ze skryptów w `zrodla/`. Zmiana liczby w pliku danych
i ponowne uruchomienie skryptu przebudowuje rozdział — nie poprawia się HTML ręcznie.
