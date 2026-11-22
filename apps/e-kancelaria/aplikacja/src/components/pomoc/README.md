<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->
# Składniki stron `/pomoc`

## Cel
Składniki stron `/pomoc` i `/pomoc/<temat>`: pomiar kampanii (klienckie) oraz wspólne elementy układu w stylu poradników (serwerowe).

## Kto korzysta
`src/app/pomoc/page.tsx`, `src/app/pomoc/[temat]/page.tsx`.

## Wykaz
| Plik/katalog | Rola | Kto tworzy | Trwały |
|---|---|---|---|
| `PomiarStronyPomocy.tsx` | zdarzenia `lp_viewed` i `lp_cta_clicked` przez `trackFunnel` (wysyłka tylko po zgodzie analitycznej) | agent (08.10.2026) | tak |
| `ElementyPomocy.tsx` | ikony i animacje tematów, tło nagłówka jak w poradnikach, okruszek „Strona główna › Pomoc › temat”, pasek zaufania (SSL/TLS, RODO, UE, usuwanie po 30 dniach) | agent (08.10.2026) | tak |
| `README.md` | ten opis | agent | tak |

## Sprzątanie
Nie dotyczy: kod w repozytorium.
