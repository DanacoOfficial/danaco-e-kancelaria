# FAQ — Bezpieczeństwo i dane (B2B)

### Gdzie są przechowywane dane mojej kancelarii?

Baza spraw i dokumenty utrzymywane są w Cloudflare (D1 i R2), a zaplecze platformy na własnych serwerach Danaco w Unii Europejskiej. Treść sprawy przekazywana do analizy jest przetwarzana przez model Claude firmy Anthropic. Szczegóły powierzenia i lokalizacji przetwarzania określa umowa powierzenia przetwarzania danych — prosimy o kontakt przed przekazaniem akt klientów.

### Czy dane mojej kancelarii są widoczne dla innych kancelarii?

Absolutnie nie. Izolacja danych między kancelariami jest fundamentalną zasadą platformy. Każde zapytanie do bazy danych filtruje po identyfikatorze organizacji. Żaden element interfejsu nie może pokazać danych innej kancelarii. Jeden prawnik z kancelarii A nie zobaczy niczego z kancelarii B — nawet jeśli obie korzystają z platformy.

### Czy moje dane są używane do trenowania AI?

Danaco nie wykorzystuje danych Twojej kancelarii — akt, dokumentów, pism, korespondencji — do trenowania własnych modeli ani baz wiedzy. Treść sprawy jest przekazywana do modelu Claude (Anthropic) wyłącznie w celu wykonania analizy; zasady przetwarzania przez dostawcę określają warunki jego usługi i umowa powierzenia przetwarzania danych.

### Kto ma dostęp do modelu AI?

Dane uwierzytelniające do modelu AI znajdują się wyłącznie na serwerze backendowym. Nigdy w kodzie frontendu. Nigdy w odpowiedziach API. Nigdy w logach. Żaden użytkownik platformy — nawet administrator kancelarii — nie ma bezpośredniego dostępu do modelu.

### Czy platforma spełnia wymogi RODO?

Tak. Zaplecze platformy działa w UE; treść sprawy trafia do dostawcy modelu AI (Anthropic, USA) zgodnie z umową powierzenia. Izolacja danych między organizacjami. Szyfrowanie w transmisji i at rest. Prawo do usunięcia danych. Minimalizacja przetwarzania — zbieramy tylko to co niezbędne do działania platformy. Szczegóły w umowie powierzenia przetwarzania danych.

### Czy mogę poprosić o usunięcie wszystkich danych?

Tak. W każdej chwili możesz zażądać pełnego usunięcia danych kancelarii — spraw, dokumentów, korespondencji, danych klientów. Realizujemy to w ciągu 30 dni kalendarzowych. Po usunięciu — dane nie są odtwarzalne.

### Jak wygląda autoryzacja i logowanie?

JWT (token uwierzytelniający) z refresh tokenem w bezpiecznym ciasteczku (HttpOnly cookie — nie można go odczytać przez JavaScript, co chroni przed atakami XSS). Sesja wygasa po określonym czasie bezczynności. Możliwość włączenia 2FA (dwuskładnikowego uwierzytelniania).

### Czy platforma ma certyfikaty bezpieczeństwa?

Infrastruktura opiera się na własnych serwerach Danaco oraz na Cloudflare (baza D1, dokumenty R2). Analizy wykonuje model Claude firmy Anthropic.

### Co się stanie jeśli serwer padnie?

Usługi wznawiane są automatycznie przez nadzór systemowy, a dokumenty w Cloudflare R2 mają wbudowaną replikację.

### Czy mogę eksportować swoje dane z platformy?

Tak. W każdej chwili możesz wyeksportować akta spraw, dokumenty, pisma i dane klientów. Format eksportu: ZIP z dokumentami w DOCX/PDF i metadanymi w JSON. Nie jesteś „zamknięty” w platformie — Twoje dane są Twoje.
