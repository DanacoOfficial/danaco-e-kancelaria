---
name: danaco-tool-sprawa-podgraf
description: >-
  Specyfikacja API narzędzia MCP danaco-tool-sprawa-podgraf (alias sprawa_dodaj_podgraf),
  tryb RW, rodzina sprawa_. Atomowo dodaje fragment grafu sprawy — wzorzec teza + dowody
  + krawędzie relacji (wynika_z, popiera, przeczy, dotyczy) — z walidacją całości przed
  zapisem transakcyjnym (zamknięte słowniki typów, zakaz sierot i duplikatów, zakaz cykli).
  Wejście: katalog sprawy, sygnatura, węzły, krawędzie. Buduje formalny model rozumowania
  dowodowego, na którym opiera się ocena siły linii (S).
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-sprawa-podgraf — specyfikacja API

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-sprawa-podgraf` |
| **Alias engine** | `sprawa_dodaj_podgraf` |
| **Rodzina** | SPRAWA (`sprawa_`) |
| **Tryb** | **RW** (read-write) |
| **Priorytet (TBD-07)** | POZOSTAŁE (rdzeń modelu dowodowego akt/ratio) |
| **Idempotentność** | NIE (dodaje węzły/krawędzie; ponowne wywołanie z duplikatem → odrzut) |

---

## 1. Cel i rola metodyczna

`danaco-tool-sprawa-podgraf` **atomowo dodaje fragment grafu sprawy** — wzorzec
**teza + dowody + krawędzie relacji**. Graf sprawy jest **formalnym modelem rozumowania
dowodowego**: węzły to tezy, fakty, dowody, normy; krawędzie to relacje (`wynika_z`, `popiera`,
`przeczy`, `dotyczy`). To tu materializuje się **ciężar dowodu** i **siła linii** — kto co musi
udowodnić i czym.

### Dlaczego atomowo i z walidacją całości

Dodanie jest **transakcyjne**: silnik waliduje **cały** podgraf **przed** zapisem (zamknięte
słowniki typów/relacji, poprawność końców krawędzi, zakaz duplikatów) i zapisuje **jedną mutacją**.
Błąd w środku **nie zostawia częściowego stanu** — graf nigdy nie jest „w połowie spójny". To
gwarancja integralności modelu dowodowego, na którym opiera się subsumpcja i ocena siły (S = 0.4·min
ogniw + 0.6·EV — łańcuch jest tak mocny jak najsłabsze ogniwo, więc graf musi być nienaruszony).

### Miejsce w workflow

- **akta** (`danaco-proof`) — budowa mapy tez i dowodów, ciężar dowodu. **ratio** — wiązanie norm z faktami (subsumpcja).
- **strategia/sad** — modelowanie linii i kontrargumentów jako podgrafów.

---

## 2. Parametry wejściowe

| Parametr | Typ | Wymagalność | Opis |
|---|---|---|---|
| `katalog_sprawy` | string | **wymagany** | Ścieżka repo sprawy. |
| `sygnatura` | string | **wymagany** | Sygnatura sprawy. |
| `wezly` | list | **wymagany** | `[{id, typ, pewnosc?, ...}]` — węzły (teza/fakt/dowód/norma). |
| `krawedzie` | list | opcjonalny | `[{od, do, relacja, ...}]` — relacje między węzłami. |

**Słowniki zamknięte:** `typ` węzła i `relacja` krawędzi muszą należeć do kanonu (inaczej odrzut).
Każdy węzeł powinien mieć `pewnosc` (poziom przekonania/wiarygodności) tam, gdzie kanon tego wymaga.

**Format wejścia:** JSON.

---

## 3. Format wyjścia (koperta)

```json
{
  "ok": true,
  "dane": { "dodano_wezlow": 4, "dodano_krawedzi": 3, "wezly_total": 18, "krawedzie_total": 24 },
  "wersja": "1.0"
}
```

---

## 4. Błędy

| Kod | Znaczenie | Zachowanie agenta |
|---|---|---|
| `BRAK_UPRAWNIEN_ZAPISU` | Token tylko-odczyt na operacji RW | Wymagany scope `danaco.write`. |
| `TYP_WEZLA_NIEZNANY` | `typ` spoza zamkniętego słownika | Użyj kanonicznego typu węzła. |
| `RELACJA_NIEZNANA` | `relacja` spoza słownika | Użyj kanonicznej relacji. |
| `KRAWEDZ_SIEROCA` | Koniec krawędzi wskazuje nieistniejący węzeł | Dodaj brakujący węzeł lub popraw `od`/`do`. |
| `DUPLIKAT` | Węzeł/krawędź już istnieje | Pomiń duplikat lub zmień `id`. |
| `BLAD_WEWNETRZNY` | Wyjątek silnika | Powtórz raz. |

> Błędy walidacji grafu (kod/waga/opis) pochodzą z warstwy `danaco_graf.integralnosc` — żaden nie
> zostawia częściowego zapisu (transakcja albo całość, albo nic).

---

## 5. Zależności

- **Repo:** mutacja grafu w `.danaco-index` (warstwa `rejestr`+`danaco_graf`). **LEX/Hub:** brak.

---

## 6. Powiązany etap / komponent

- Etapy: **akta** (główny), **ratio**, **strategia**, **sad**. Komponenty: `akta-group/danaco-proof`, `ratio-group/danaco-subsumpcja`.
- Powiązanie: model siły linii **S = 0.4·min(ogniwa) + 0.6·EV** (P8).

---

## 7. Uwagi metodyczne (learning)

**Graf = ciężar dowodu na rysunku:** teza bez krawędzi `popiera` od dowodu to teza **gołosłowna** —
graf natychmiast to ujawnia (węzeł-teza bez wsparcia). To dyscyplinuje rozumowanie: każda teza musi
mieć ścieżkę dowodową.

**Najsłabsze ogniwo (P8):** siła linii to `0.4·min(pewności ogniw) + 0.6·EV`. Jedno słabe ogniwo
(np. dowód o niskiej `pewnosc`) ściąga całą linię. Modeluj `pewnosc` uczciwie — zawyżenie zemści się
w etapie sad (konfrontacja obali najsłabszy punkt).

**Cykle `wynika_z` = błąd logiczny:** relacja wyprowadzania musi być acykliczna (A wynika z B,
B wynika z A = błędne koło). Walidacja (`sprawa-waliduj`) wykrywa cykle; podgraf wprowadzający cykl
zostanie odrzucony lub oflagowany. Buduj łańcuchy wyprowadzeń, nie pętle.

**Atomowość jako wzorzec:** dodawaj **kompletny** wzorzec (teza + jej dowody + krawędzie) w jednym
wywołaniu — nie „najpierw węzły, potem krawędzie" osobno (ryzyko stanu pośredniego, sierot).

---

## 8. Powiązania

- [`danaco-tool-sprawa-waliduj`](danaco-tool-sprawa-waliduj.md) · [`danaco-tool-sprawa-projekcja`](danaco-tool-sprawa-projekcja.md)
- [`../specjalistyczne/danaco-tool-proof.md`](../specjalistyczne/danaco-tool-proof.md)
- Indeks: [`../_index.md`](../_index.md)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
