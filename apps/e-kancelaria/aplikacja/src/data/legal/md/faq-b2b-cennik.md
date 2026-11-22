<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# FAQ — Cennik i wdrożenie

### Ile kosztuje Danaco Core?

Rozliczenie jest kredytowe, bez abonamentu. Nabywa się pakiet kredytów analitycznych: Starter (5 000 kredytów) za 300 € netto, Professional (25 000 kredytów) za 1 375 € netto albo Enterprise (100 000 kredytów) za 4 500 € netto. Większy pakiet oznacza niższą cenę kredytu.

### Czym są kredyty analityczne?

Każda operacja silnika analitycznego (analiza sprawy, analiza z pismem procesowym, analiza kompleksowa, zapytanie do wyszukiwarki z asystentem bazy LEX) kosztuje określoną liczbę kredytów. Kredyty są odejmowane przed rozpoczęciem operacji, a saldo nie może spaść poniżej zera. Gdy analiza się nie powiedzie, kredyty wracają na konto. Po wyczerpaniu kredytów należy nabyć kolejny pakiet.

### Czy kredyty się odnawiają albo wygasają?

Kredyty nie odnawiają się automatycznie, a okres rozliczeniowy nie występuje. Pozostają na koncie do wykorzystania i przepadają z chwilą usunięcia konta.

### Czy umowa jest zawierana na czas określony?

Nie. Pakiet kredytów jest zakupem jednorazowym, bez zobowiązań długoterminowych i bez opłat cyklicznych. Wyniki analiz można w dowolnym momencie pobrać w formacie PDF.

### W jakiej walucie następują rozliczenia?

W euro. Płatność odbywa się przez Stripe — kartą lub przelewem SEPA.

### Jak przebiega wdrożenie?

Wdrożenie w rozumieniu tradycyjnych systemów informatycznych nie występuje: po rejestracji i zakupie pakietu kredytów platforma jest gotowa do pracy od pierwszego logowania, a dostęp przez REST API uruchamia się kluczem API wygenerowanym w panelu.

### Czy dostępne jest szkolenie?

Platforma została zaprojektowana tak, aby szkolenie nie było konieczne: formularz zgłoszenia prowadzi przez kolejne kroki, a Pan Paragraf (asystent w oknie czatu) odpowiada na pytania o korzystanie z platformy.

### Czy z jednego konta może korzystać kilku prawników?

Nie. Logowanie jest indywidualne, a jedno konto przypada na jednego prawnika. Konta nie współdzielą spraw ani dokumentów.

### Jakie integracje zewnętrzne są dostępne?

Działają: Danaco LEX (przepisy i orzecznictwo), REST API do zlecania analiz z własnego systemu oraz Stripe (płatności).

### Jak wygląda wsparcie techniczne?

Wsparcie jest świadczone pocztą elektroniczną i przez czat. Odpowiedzi udzielane są w godzinach roboczych, zazwyczaj tego samego dnia. Problemy krytyczne (brak dostępu, utrata danych) mają priorytet natychmiastowy.

### Co w razie potrzeby funkcji, której platforma nie posiada?

Propozycję można przesłać Operatorowi. Plan rozwoju produktu uwzględnia potrzeby prawników korzystających z platformy; nie ma gwarancji realizacji każdej propozycji, lecz każda jest analizowana i priorytetyzowana.

### Jaka jest relacja między Danaco Core a e-Kancelarią?

e-Kancelaria jest produktem dla klientów indywidualnych (B2C): jednorazową analizą prawną dla osób, które mają problem prawny. Oba produkty korzystają z tego samego silnika analitycznego i tej samej warstwy serwerowej. e-Kancelaria stanowi uproszczoną ścieżkę (opis problemu, płatność, otrzymanie analizy pocztą elektroniczną), a Danaco Core — pełną platformę dla profesjonalistów. Jeden silnik, dwa sposoby korzystania.
