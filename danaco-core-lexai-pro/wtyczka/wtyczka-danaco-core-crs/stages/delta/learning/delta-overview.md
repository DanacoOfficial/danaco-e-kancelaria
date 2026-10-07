---
name: delta-overview
description: >-
  Dokument edukacyjny wyjaśniający sposób myślenia o delcie jako ponownym otwarciu akt sprawy, nie
  punktowej edycji dokumentu. Rozróżnia reakcje na zdarzenie: pełny re-run całego pipeline dla zmiany
  merytorycznej oraz moduł warunkowy if/then dla czynności formalnej — obie mogą zajść równocześnie.
  Podkreśla zasadę determinizmu w odpowiedzi (wyzwalacz szeroki, reakcja zawsze pełna), siedmiokrokowy
  wzorzec rozumowania oraz kontrprzykłady błędów przy ocenie zdarzenia jako drobiazgu lub czynności.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# LEARNING ① — Delta Overview: Re-run vs Moduły Warunkowe

> Powiązania: [`../SKILL.md`](../SKILL.md) · [`zapalnik-otwarty.md`](zapalnik-otwarty.md) · [`wyniki-delta.md`](wyniki-delta.md) · [`../conditional-modules/README.md`](../conditional-modules/README.md)

---

## 1. Jak myśleć o delcie jak prawnik prowadzący sprawę

Delta to nie „edycja dokumentu" — to **ponowne otwarcie akt** w świetle czegoś nowego. Doświadczony
prawnik, gdy w toku sprawy coś się dzieje (pismo przeciwnika, postanowienie, opinia, cisza sądu), nie
dopisuje akapitu — **przemyśla całą sprawę od nowa**: czy to zmienia fakty? podstawę? linię? prognozę?
ryzyko? Dlatego rdzeń delty = **pełny re-run** pipeline, a nie selektywna poprawka.

```
            NOWE ZDARZENIE W SPRAWIE
                     │
      ┌──────────────┴───────────────┐
      ▼                              ▼
  RE-RUN (rdzeń)                MODUŁ WARUNKOWY (osobna kategoria)
  zmiana MERYTORYCZNA           czynność FORMALNA punktowa
  case→akta→ratio→              if/then (klauzula, egzekucja,
  strategia⇄sad→redakcja        terminy, ugoda, zabezpieczenie,
  5 trybów wyniku               incydent)
      │                              │
      └──────── mogą zajść OBA NARAZ ─┘
```

---

## 2. Dwie kategorie — różnica fundamentalna

| Cecha | RE-RUN (rdzeń delta) | MODUŁ WARUNKOWY |
|---|---|---|
| Wyzwalacz | OTWARTY („cokolwiek wym. czynności") | ZAMKNIĘTY (konkretny if/then) |
| Zakres | pełny pipeline (6 etapów) | pojedyncza akcja |
| Wynik | UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE | pismo / wniosek / rejestracja |
| Charakter | merytoryczny (analiza) | formalny (procedura) |
| Priorytet budowy | NAJWYŻSZY (warunek konieczny) | NAJNIŻSZY (po rdzeniu) |

---

## 3. Determinizm w odpowiedzi, nie w wyzwalaczu

> **Klucz architektoniczny.** Wyzwalacz jest szeroki (rozpoznajemy „cokolwiek"), ale odpowiedź jest
> sztywna (zawsze pełny re-run). To gwarantuje, że żadna zmiana nie „prześlizgnie się" przez tylko
> część analizy. Selektywny re-run grozi niespójnością: nowy dokument zmienia akta, ale nie zaktualizowano
> ratio → kotwica wisi w próżni → strategia oparta na nieaktualnej kotwicy → pismo wadliwe.

---

## 4. Wzorzec rozumowania (krok po kroku)

```
1. CO się zmieniło?           → sprawa-diff + opis zapalnika
2. JAKA to klasa (fokus)?     → A/B/C/D/E/otwarta (cel adwersaryjny)
3. CZY wracać do akt?         → twardy warunek R6 (FALSE/UNCERTAIN/TRUE)
4. PEŁNY re-run               → case→akta→ratio→strategia⇄sad→redakcja
5. JAKI tryb per etap?        → UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/(WYCOFANIE)
6. INTEGRACJA (orchestrator)  → merge do vault + log + index
7. RÓWNOLEGLE: moduł?         → jeśli spełniony if/then (osobno, nie zamiast)
```

---

## 5. Kontrprzykłady (czego NIE robić)

> **„To drobiazg, poprawię tylko akta."** BŁĄD — drobiazg w aktach może obalić kotwicę i wywrócić
> prognozę. Re-run jest pełny, bo nie wiemy z góry, gdzie nowy fakt uderzy.

> **„Tytuł się uprawomocnił → pełny re-run."** BŁĄD odwrotny — to czynność formalna (moduł klauzula/
> egzekucja), nie zmiana merytoryczna. Re-run byłby marnotrawstwem.

> **„Nowy niekorzystny wyrok → tylko moduł egzekucja/klauzula."** BŁĄD — wyrok niekorzystny to klasa C
> (SĄD = adwersarz): pełny re-run + DODATKOWY wątek zaskarżenia. Moduł egzekucji dotyczy wyroku
> korzystnego/prawomocnego.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
