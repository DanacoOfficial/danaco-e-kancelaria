---
name: danaco-render-instrukcja
description: >-
  Instrukcja modułu DanacoRender — adaptuje raport audytowy (`audit_report` z
  bramek DanacoGate) do trzech odbiorców: kancelaria (pełny), klient
  (uproszczony, bez żargonu procesowego), sąd (tylko fakty, bez ocen
  procentowych). Jedyna żywa ścieżka: narzędzie MCP `studio_render(raport,
  audytorium)`. Nie mylić z DanacoMowa — inny artefakt (raport z bramek, nie
  memorandum na rozprawę), moduły jedynie współwystępują w tych samych testach.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# DanacoRender — instrukcja modułu

**Rola:** adaptacja gotowego raportu audytowego (`audit_report`, wynik bramek DanacoGate) do trzech różnych odbiorców — bez ponownego liczenia czegokolwiek, wyłącznie filtracja i zmiana rejestru językowego.

## Jedyna żywa ścieżka wywołania

Narzędzie MCP **`studio_render(raport, audytorium="kancelaria")`** (`danaco_server/tools/studio.py`) wybiera funkcję wg `audytorium` i woła ją na `raport`:

```python
from danaco_render import render_dla_kancelarii, render_dla_klienta, render_dla_sadu
# albo: narzędzie MCP studio_render(raport, audytorium="klient")
```

| `audytorium` | Funkcja | Widok |
|---|---|---|
| `kancelaria` (domyślny) | `render_dla_kancelarii(raport)` | pełny — wszystkie pola, terminologia procesowa, kontrargumenty, PVP |
| `klient` | `render_dla_klienta(raport)` | uproszczony — filtr terminów żargonowych (`ZAKAZANE_TERMINY_KLIENT`: pvp, strategia, hedge/hedging, kontrargument...), tylko ocena ogólna, najważniejsze argumenty, terminy do działania, tonalność wyjaśniająca |
| `sad` | `render_dla_sadu(raport)` | tylko-faktyczna wersja do akt — bez ocen procentowych, kontrargumentów, ryzyk; tylko bramki (pass/fail), lista kontrolna, podpis pełnomocnika |

Każda funkcja zwraca `dict` zgodny ze strukturą `audit_report` wejściowego, po filtracji — inne renderery (MD/HTML) mogą działać na wyniku bez zmian.

## Format dokumentu — nierozstrzygnięte (uwaga architektoniczna z kodu)

Moduł zwraca strukturę + dwa renderowane warianty (MD + HTML); format finalny DOCX/PDF nie został przesądzony na poziomie modułu — operator eksportuje przez wydruk do PDF albo dowiąże `tools_docx_na_pdf` w osobnym kroku.

## Nie mylić z DanacoMowa

`danaco_render` i `danaco_mowa` (`danaco_mowa/instrukcja.md`) są testowane razem (`test_memorandum.py`, `test_mowa_render.py`) i powstały w tej samej rundzie rozwoju, ale produkują **różne artefakty dla różnych celów**: DanacoRender adaptuje istniejący raport audytowy z bramek do odbiorcy; DanacoMowa buduje od zera materiały na rozprawę (mowa końcowa, plan przesłuchań, memorandum). Żadna funkcja nie jest współdzielona między modułami.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
