---
name: wyniki-delta
description: >-
  Dokument edukacyjny tłumaczący pięć trybów wyniku delty jako pełną gamę reakcji na zmianę w sprawie:
  UTRZYMAJ (potwierdzenie braku wpływu), KORYGUJ (zastąpienie błędnej treści z archiwizacją), UZUPEŁNIJ
  (dołożenie do niepełnej treści), DODATKOWY (nowy wątek przy oryginale zachowanym) oraz WYCOFANIE
  (rekomendacja zakończenia sprawy przy czterech kumulatywnych warunkach i eskalacji do klienta).
  Przedstawia drzewo decyzyjne wyboru trybu i zachowanie vault wg trybu. Zamyka kontrprzykładami.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# LEARNING ④ — Wyniki Delty: UTRZYMAJ / KORYGUJ / UZUPEŁNIJ / DODATKOWY / WYCOFANIE

> Powiązania: [`../zasada-delta.md`](../zasada-delta.md) · [`delta-overview.md`](delta-overview.md) · [`sad-jako-adwersarz.md`](sad-jako-adwersarz.md) · [`../vault-schema.md`](../vault-schema.md)

---

## 1. Pięć trybów jako pełna gama reakcji na zmianę

```
UTRZYMAJ   — zmiana niczego nie ruszyła; JAWNIE to potwierdzamy (nie pomijamy weryfikacji)
KORYGUJ    — stare było BŁĘDNE w świetle nowego; zastępujemy, ale archiwizujemy (audyt)
UZUPEŁNIJ  — stare było NIEPEŁNE; dokładamy, nie zastępujemy
DODATKOWY  — powstaje NOWY, równoległy wątek (zaskarżenie, sprawa powiązana); oryginał żyje dalej
WYCOFANIE  — sytuacja ekstremalna (R5): dalsze prowadzenie racjonalnie nieuzasadnione → eskalacja klienta
```

> To pełne spektrum: od „nic się nie dzieje" (UTRZYMAJ) po „kończymy sprawę" (WYCOFANIE). Każda zmiana
> mieści się w jednym z pięciu trybów — na poziomie pojedynczej sekcji/tezy.

---

## 2. Drzewo decyzyjne (na poziomie sekcji)

```
Czy nowy fakt zmienia treść TEJ sekcji?
  ├─ NIE  → UTRZYMAJ (wpis do log: "zweryfikowano — brak delty")
  └─ TAK  → Zastępuje czy dokłada?
            ├─ ZASTĘPUJE (stare błędne)  → KORYGUJ (nadpis + ARCHIWUM poprzedniej)
            ├─ DOKŁADA (stare niepełne)  → UZUPEŁNIJ (append, ten sam wątek)
            └─ OTWIERA NOWY FRONT        → DODATKOWY (oryginał UTRZYMAJ + nowa sekcja)
                 └─ a jeśli front = "zakończ sprawę" i 4 warunki kumulatywne?
                                          → WYCOFANIE (eskalacja klienta — STOP)
```

---

## 3. Vault behavior — co dzieje się z danymi

| Tryb | danaco-vault | Archiwum | Log |
|---|---|---|---|
| UTRZYMAJ | bez zmian | — | „zweryfikowano [etap] — brak delty" |
| KORYGUJ | sekcja nadpisana | TAK (poprzednia wersja) | „koryguj [etap] — sekcja: […]" |
| UZUPEŁNIJ | sekcja append | — | „uzupełnij [etap] — addytywne: […]" |
| DODATKOWY | nowa sekcja `[etap]_dodatkowy`; oryginał nietknięty | — | „dodatkowy [etap] — nowa sekcja: […]" |
| WYCOFANIE | oryginał UTRZYMAJ + sekcja `wycofanie` | — | „wycofanie [etap] — eskalacja checkpoint" |

> Pisze **wyłącznie orchestrator**. Agent orzeka tryb w `danaco-agent-vault-delta`; integrację i
> wersjonowanie robi orchestrator.

---

## 4. WYCOFANIE — najtrudniejszy tryb (R5)

```
Warunki KUMULATYWNE (wszystkie łącznie):
  (a) EV < 0 po R4 (ryzyko ogona)
  (b) 3×UPADA w PETL bez linii zapasowej
  (c) res iudicata zarządzalna (art. 366 KPC)
  (d) prawo wycofania: art. 203 §1/§2 KPC lub art. 391² §1 KPC
→ orchestrator przygotowuje sekcję wycofania, NIE generuje pisma
→ ESKALACJA: orchestrator-checkpoint → Danaco Chat → DECYZJA KLIENTA
```

> WYCOFANIE to **nie decyzja systemu**, lecz rekomendacja cięcia strat przekazana mocodawcy. Cofnięcie
> pozwu/środka niesie skutki res iudicata i kosztowe — wybór należy do klienta.

---

## 5. Kontrprzykłady (najczęstsze błędy orzekania trybu)

> **„Nowy dowód osłabia linię → UZUPEŁNIJ."** BŁĄD — osłabienie/obalenie oceny to KORYGUJ (zmiana),
> nie UZUPEŁNIJ (dołożenie). UZUPEŁNIJ tylko gdy wynik się TRZYMA.

> **„Niekorzystny wyrok → KORYGUJ starą linię."** BŁĄD — to DODATKOWY: oryginał (vs. przeciwnik)
> zostaje, dochodzi wątek zaskarżenia. Nie kasujesz dorobku.

> **„Nic ważnego się nie stało, pomijam zapis."** BŁĄD — UTRZYMAJ wymaga JAWNEGO wpisu do log.
> „Pominięcie" ≠ „zweryfikowano i brak delty". Brak śladu = brak audytu.

> **„EV spadło → WYCOFANIE."** BŁĄD — potrzeba WSZYSTKICH czterech warunków kumulatywnych i eskalacji.
> Sam ujemny EV nie wystarcza i nie upoważnia systemu do cofnięcia.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
