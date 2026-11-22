<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# SZYFROWANIE
Obowiązuje od: 08.10.2026 r.

## Stosowane środki

1. Połączenia z Platformą są szyfrowane (HTTPS, TLS 1.3, HSTS).
2. Zgłoszenia i pliki przechowywane w usługach Cloudflare są szyfrowane w spoczynku przez dostawcę (AES-256).
3. Logowanie odbywa się jednorazowym odsyłaczem wysyłanym na adres e-mail (bez hasła); sesja jest utrzymywana w ciasteczku HttpOnly i Secure.
4. Dostęp administracyjny do serwerów jest ograniczony kontrolą uprawnień.
5. Stosowane są rozwiązania antyspamowe i antynadużyciowe.

## Czego nie obiecujemy

Nie stosujemy szyfrowania „end-to-end” w rozumieniu uniemożliwiającym przetwarzanie treści po stronie Operatora: treść zgłoszenia musi być odczytana przez system analizy i przekazana dostawcy usług przetwarzania danych, aby przygotować analizę.

## Ważne zastrzeżenie

Żaden system teleinformatyczny nie daje gwarancji absolutnego bezpieczeństwa. Operator ogranicza ryzyka i wdraża adekwatne środki bezpieczeństwa, jednak korzystanie z Internetu zawsze wiąże się z ryzykiem właściwym dla transmisji danych.
