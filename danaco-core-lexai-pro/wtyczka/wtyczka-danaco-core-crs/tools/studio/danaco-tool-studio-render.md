---
name: danaco-tool-studio-render
description: >-
  Kontrakt API narzędzia studio_render (RO), wyłącznie etap redakcja. Dostosowuje raport audytu do audytorium: kancelaria (kopia + _audience/_widok_opis), klient (sygnatura, ocena_ogolna, komunikat_pewnosci, sprawdzenia_pomyslnie/lacznie, najwazniejszy_argument_dla_klienta), sad (sygnatura, rezim, profil_pisma, kontrola_jakosci — bez procentów). Wyjście jest transformowanym obiektem WPROST, nie kopertą {audytorium, raport, usuniete_pola}. Nieznane audytorium cicho spada do kancelaria, bez adnotacji.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-studio-render — specyfikacja API

---

## 1. Rola i cel

Narzędzie **dostosowania widoku raportu do audytorium** — jeden raport, trzy oblicza:
`kancelaria` (pełny, z metrykami i pewnością %), `klient` (bez żargonu i procentów pewności),
`sad` (język procesowy, formalny). Render NIE zmienia treści merytorycznej — **przekształca
prezentację** tak, by ten sam wynik trafił do właściwego odbiorcy we właściwej formie. To
warstwa „tłumacza rejestru" studia.

### Metodyka prawnicza

To samo ustalenie prawne brzmi inaczej w zależności od odbiorcy — i nie jest to manipulacja,
lecz **komunikacyjna rzetelność**:
- **kancelaria** — pełna prawda robocza: metryki siły, prawdopodobieństwa, ryzyka ogona (R4),
  alternatywy. Odbiorca rozumie niepewność i jej potrzebuje.
- **klient** — przekaz zrozumiały: bez łaciny, bez „79% szans" (które klient zinterpretuje
  jako obietnicę). Etyka informowania klienta wymaga jasności i ostrożności co do rokowań.
- **sąd** — rejestr procesowy: formuły, odwołania do norm, ton zdyscyplinowany; bez
  wewnętrznych ocen prawdopodobieństwa (te nie są argumentem dla sądu).

Render egzekwuje, że dokument zewnętrzny nie wynosi treści przeznaczonych do innego kręgu
(np. wewnętrzna ocena „79% wygranej" NIE trafia do pisma do sądu ani do klienta). To
realizacja zasady poufności i adekwatności komunikatu.

---

## 2. Pozycja w pipeline

| Etap / komponent | Użycie |
|---|---|
| `redakcja` (WYŁĄCZNY) | wygenerowanie widoku artefaktu dla docelowego odbiorcy |
| orchestrator (eksport) | dobór audytorium przed KANAŁEM 1 (PDF operatora/sądu/klienta) |

---

## 3. Wejście (input)

| Parametr | Typ | Wymag. | Domyślnie | Opis |
|---|---|---|---|---|
| `raport` | dict | TAK | — | raport źródłowy (pola czytane przez odczyt: `sygnatura`, `rezim`, `profil_pisma`, `data_audytu`, `ocena_ogolna`, `pewnosc_pct`, `gates`, `najmocniejszy_argument`, `co_wymaga_recznej_weryfikacji_pelnomocnika`, `lista_blokad` — brakujące pola po prostu dają puste/domyślne wartości w wyniku, nie błąd) |
| `audytorium` | string (enum) | NIE | `"kancelaria"` | `kancelaria` / `klient` / `sad` |

```json
{ "raport": { "sygnatura": "2026-0142", "rezim": "…", "ocena_ogolna": "ZIELONY", "pewnosc_pct": 79, "gates": [{"status": "PASS"}], "lista_blokad": [] }, "audytorium": "klient" }
```

## 4. Wyjście (koperta)

Pole `dane` jest **transformowanym obiektem wprost** — NIE kopertą `{audytorium, raport,
usuniete_pola}`. Kształt zależy od audytorium i jest budowany z **konkretnych, zaszytych w
kodzie pól** (nie generyczną redukcją „usuń niebezpieczne pola"):

```json
{
  "_audience": "klient",
  "_widok_opis": "Widok dla klienta — uproszczony, bez żargonu procesowego.",
  "sygnatura": "2026-0142",
  "rezim": "…",
  "profil_pisma": "…",
  "data_audytu": "…",
  "ocena_ogolna": "ZIELONY",
  "komunikat_pewnosci": "Sprawa jest mocno udokumentowana.",
  "sprawdzenia_pomyslnie": 1,
  "sprawdzenia_lacznie": 1,
  "najwazniejszy_argument_dla_klienta": {},
  "co_wymaga_dzialania_klienta": []
}
```

Dla `audytorium=kancelaria` zwracany jest raport wejściowy w całości + `_audience`/
`_widok_opis` (kopia, bez redukcji pól). Dla `audytorium=sad` zwracane jest wyłącznie:
`_audience`, `_widok_opis`, `sygnatura`, `rezim`, `profil_pisma`, `data_audytu`,
`kontrola_jakosci` — żadnych ocen/procentów/kontrargumentów.

---

## 5. Błędy

Narzędzie nie ma dedykowanych kodów dla pustego raportu czy nieznanego audytorium — oba
przypadki obsługiwane są bez wyjątku:

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| — (brak błędu) | `raport={}` (pusty, ale prawidłowy dict) | zwraca wynik z domyślnymi/pustymi polami, nie błąd |
| — (brak błędu) | nieznane `audytorium` | cicho spada do `kancelaria` — **bez adnotacji** o zamianie w odpowiedzi |
| `BLAD_WEWNETRZNY` | `raport` niebędący dictem (np. `null`) lub inny wyjątek silnika | popraw typ wejścia, powtórz raz |

---

## 6. Kontrakt I/O

- Idempotentność: **TAK** (czyste przekształcenie).
- Timeout: 10 000 ms.
- Retry: NIE.
- Efekty uboczne: brak (RO — transformacja widoku).

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| RN-1 | Render **nie zmienia treści merytorycznej** — wyłącznie rejestr/prezentację. |
| RN-2 | `klient` / `sad`: usuń procenty pewności i metryki wewnętrzne (nie są dla tych odbiorców). |
| RN-3 | `sad`: język procesowy; żadnych wewnętrznych ocen szans (to nie argument prawny). |
| RN-4 | Nieznane audytorium → `kancelaria` (najpełniejszy, najbezpieczniejszy domyślny) — **cicho, bez adnotacji** w odpowiedzi; sprawdzaj `_audience` w wyniku, jeśli chcesz potwierdzić co faktycznie zastosowano. |
| RN-5 | WYŁĄCZNIE redakcja; render poprzedza `docx-pdf` przy materializacji zewnętrznej. |
| RN-6 | Render dostosowuje **rejestr** (kancelaria/klient/sąd), nie **branding/szablon** — dobór brandingu (Danaco vs operator) to sprawa `danaco-tool-studio-artefakt`/`studio_draft`, nie tego narzędzia. |

---

## 8. Zależności

- **Engine:** `danaco_render/render.py` (`render_dla_kancelarii/_klienta/_sadu`).
- **Powiązane:** `danaco-tool-studio-artefakt` (źródło raportu), `danaco-tool-docx-pdf` (materializacja po renderze).
- **Orchestrator:** dobór audytorium przy eksporcie.
- **LEX/Hub:** brak bezpośredniej.

---

## 9. Treść learningowa

**Wzorzec „jeden wynik, trzy rejestry":** prawda jest jedna, jej szata zależy od odbiorcy.
Klientowi mówisz jasno i ostrożnie, sądowi formalnie i normatywnie, kancelarii pełnie i
liczbowo. To nie dwulicowość — to adekwatność komunikatu, filar etyki zawodowej.

**Pułapka „procent do klienta/sądu":** „79% szans" w piśmie do sądu jest bezprzedmiotowe
(sąd nie waży Twoich rokowań), a do klienta — niebezpieczne (zostanie odebrane jako
gwarancja, źródło roszczeń o niespełnione oczekiwania). Render to wycina automatycznie. Nie
obchodź tego ręcznie.

**Wzorzec „render przed papierem":** dla artefaktu zewnętrznego najpierw dobierz audytorium
(render), potem materializuj (`docx-pdf`). Odwrotna kolejność grozi wysłaniem wersji
roboczej (kancelaryjnej) do klienta lub sądu.

---

## 10. Powiązania

- `./danaco-tool-studio-artefakt.md` — źródło raportu do renderu.
- `./danaco-tool-studio-analiza.md` — analiza prawna jako wejście.
- `./danaco-tool-docx-pdf.md` — materializacja po doborze audytorium.
- `../../stages/redakcja/` — wyłączny etap-właściciel.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
