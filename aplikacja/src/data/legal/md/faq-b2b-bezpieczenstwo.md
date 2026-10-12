# FAQ — Bezpieczeństwo i dane (B2B)

### Gdzie są przechowywane dane kancelarii?

Baza spraw i dokumenty są utrzymywane w Cloudflare (D1 i R2), a zaplecze platformy — na własnych serwerach Danaco w Unii Europejskiej. Treść sprawy przekazywana do analizy jest przetwarzana przez dostawcę usług przetwarzania danych i infrastruktury informatycznej (Anthropic). Szczegóły powierzenia i lokalizacji przetwarzania określa umowa powierzenia przetwarzania danych; przed przekazaniem akt klientów zalecany jest kontakt z Operatorem.

### Czy dane kancelarii są widoczne dla innych kancelarii?

Nie. Izolacja danych między kancelariami jest podstawową zasadą platformy: każde zapytanie do bazy danych filtruje wyniki po identyfikatorze organizacji, a żaden element interfejsu nie może pokazać danych innej kancelarii. Prawnik jednej kancelarii nie uzyskuje dostępu do danych innej, nawet jeżeli obie korzystają z platformy.

### Czy dane kancelarii są wykorzystywane do budowy własnych baz wiedzy?

Nie. Danaco nie wykorzystuje danych kancelarii — akt, dokumentów, pism ani korespondencji — do budowy własnych baz wiedzy. Treść sprawy jest przekazywana dostawcy usług przetwarzania danych (Anthropic) wyłącznie w celu wykonania analizy; zasady przetwarzania przez dostawcę określają warunki jego usługi oraz umowa powierzenia przetwarzania danych.

### Kto ma dostęp do silnika analitycznego?

Dane uwierzytelniające do usług przetwarzania danych znajdują się wyłącznie na serwerze warstwy serwerowej. Nie występują w kodzie warstwy klienckiej, w odpowiedziach API ani w dziennikach. Żaden użytkownik platformy, w tym administrator kancelarii, nie ma bezpośredniego dostępu do tych usług.

### Czy platforma spełnia wymogi RODO?

Tak. Zaplecze platformy działa w Unii Europejskiej, a treść sprawy trafia do dostawcy usług przetwarzania danych (Anthropic, USA) zgodnie z umową powierzenia. Dane różnych organizacji są od siebie odizolowane, są szyfrowane w transmisji i w spoczynku, a użytkownik może żądać ich usunięcia. Przetwarzanie jest ograniczone do danych niezbędnych do działania platformy. Szczegóły określa umowa powierzenia przetwarzania danych.

### Czy można żądać usunięcia wszystkich danych?

Tak. W każdej chwili można żądać pełnego usunięcia danych kancelarii: spraw, dokumentów, korespondencji i danych klientów. Żądanie jest realizowane w ciągu 30 dni kalendarzowych. Po usunięciu dane nie są odtwarzalne.

### Jak przebiega uwierzytelnianie i logowanie?

Platforma stosuje token JWT z tokenem odświeżania przechowywanym w bezpiecznym ciasteczku (HttpOnly — nie można go odczytać przez JavaScript, co chroni przed atakami typu XSS). Sesja wygasa po określonym czasie bezczynności. Możliwe jest włączenie uwierzytelniania dwuskładnikowego (2FA).

### Czy platforma posiada certyfikaty bezpieczeństwa?

Infrastruktura opiera się na własnych serwerach Danaco oraz na usługach Cloudflare (baza D1, dokumenty R2). Przetwarzanie danych w analizach wspiera dostawca usług przetwarzania danych (Anthropic).

### Co w razie awarii serwera?

Usługi są wznawiane automatycznie przez nadzór systemowy, a dokumenty w Cloudflare R2 mają wbudowaną replikację.

### Czy dane można eksportować z platformy?

Tak. W każdej chwili można wyeksportować akta spraw, dokumenty, pisma i dane klientów. Format eksportu: archiwum ZIP z dokumentami w formacie DOCX lub PDF i metadanymi w formacie JSON. Użytkownik nie jest uzależniony od platformy, a dane pozostają jego własnością.
