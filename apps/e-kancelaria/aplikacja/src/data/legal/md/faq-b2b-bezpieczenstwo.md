<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# FAQ — Bezpieczeństwo i dane (B2B)

### Gdzie są przechowywane dane kancelarii?

Baza spraw i dokumenty są utrzymywane w Cloudflare (D1 i R2), a zaplecze platformy — na własnych serwerach Danaco w Unii Europejskiej. Treść sprawy przekazywana do analizy jest przetwarzana przez zaufanego dostawcę przetwarzania w USA na podstawie standardowych klauzul umownych. Szczegóły powierzenia i lokalizacji przetwarzania określa umowa powierzenia przetwarzania danych; przed przekazaniem akt klientów zalecany jest kontakt z Operatorem.

### Czy dane kancelarii są widoczne dla innych kancelarii?

Nie. Dane każdego konta są od siebie odizolowane: sprawy, dokumenty i wyniki analiz są dostępne wyłącznie po zalogowaniu na konto, do którego należą. Użytkownik jednego konta nie uzyskuje dostępu do danych innego, nawet jeżeli oba korzystają z platformy.

### Czy dane kancelarii są wykorzystywane do budowy własnych baz wiedzy?

Nie. Danaco nie wykorzystuje danych kancelarii — akt, dokumentów, pism ani korespondencji — do budowy własnych baz wiedzy. Treść sprawy jest przekazywana zaufanemu dostawcy przetwarzania w USA wyłącznie w celu wykonania analizy, na podstawie standardowych klauzul umownych oraz umowy powierzenia przetwarzania danych.

### Kto ma dostęp do silnika analitycznego?

Dane uwierzytelniające do usług przetwarzania danych znajdują się wyłącznie na serwerze warstwy serwerowej. Nie występują w kodzie warstwy klienckiej, w odpowiedziach API ani w dziennikach. Żaden użytkownik platformy, w tym administrator kancelarii, nie ma bezpośredniego dostępu do tych usług.

### Czy platforma spełnia wymogi RODO?

Tak. Zaplecze platformy działa w Unii Europejskiej, a treść sprawy trafia do zaufanego dostawcy przetwarzania w USA na podstawie standardowych klauzul umownych oraz umowy powierzenia. Dane różnych kont są od siebie odizolowane, są szyfrowane w transmisji i w spoczynku, a użytkownik może żądać ich usunięcia. Przetwarzanie jest ograniczone do danych niezbędnych do działania platformy. Szczegóły określa umowa powierzenia przetwarzania danych.

### Czy można żądać usunięcia wszystkich danych?

Tak. Konto wraz z przestrzenią konta można usunąć samodzielnie w panelu — usunięcie następuje niezwłocznie. Można też w każdej chwili żądać pełnego usunięcia danych kancelarii pocztą elektroniczną; takie żądanie jest realizowane w ciągu 30 dni kalendarzowych. Po usunięciu dane nie są odtwarzalne.

### Jak przebiega uwierzytelnianie i logowanie?

Logowanie odbywa się bez hasła, jednorazowym odsyłaczem przesyłanym na adres e-mail konta. Sesja jest przechowywana w bezpiecznym ciasteczku (HttpOnly — nie można go odczytać przez JavaScript, co chroni przed atakami typu XSS) i wygasa po siedmiu dniach. Dostęp przez REST API wymaga klucza API.

### Czy platforma posiada certyfikaty bezpieczeństwa?

Infrastruktura opiera się na własnych serwerach Danaco oraz na usługach Cloudflare (baza D1, dokumenty R2).
### Co w razie awarii serwera?

Usługi są wznawiane automatycznie przez nadzór systemowy, a dokumenty w Cloudflare R2 mają wbudowaną replikację.

### Czy dane można eksportować z platformy?

Tak. Wyniki analiz i pisma można w każdej chwili pobrać w formacie PDF, a kopię danych konta — w panelu. Eksport akt spraw w postaci archiwum przygotowujemy na zamówienie; cena eksportu: 499 zł netto. Dane pozostają własnością użytkownika.
