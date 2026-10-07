---
name: danaco-lex-gapy
description: >-
  Wykaz luk treściowych bazy Danaco LEX: pokrycie powiązań orzeczenie-przepis
  99,4% (3595 z 3618), 23 powiązania osierocone wskazują dziewięć aktów spoza
  bazy. Dokumentuje domknięcia bieżącej rundy (parser paragrafowy odzyskał
  cztery puste akty, aliasy domknęły 11 odwołań, dołożono Prawo energetyczne)
  oraz tabelę dziewięciu aktów do uzupełnienia z ISAP (u.g.n., u.f.p., u.z.n.k.
  i inne) z liczbą odwołań każdego. Zawiera procedurę dołożenia aktu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Danaco LEX — stan luk treściowych

Pokrycie powiązań orzeczenie→przepis wynosi **99,4%** (3595 z 3618). Pozostałe **23 powiązania osierocone** wskazują dziewięć aktów spoza bazy — uzupełnienie ich brzmień jest zadaniem treściowym (dostarczenie tekstów jednolitych ustaw).

## Domknięcia wykonane w bieżącej rundzie
- **Parser jednostek „§"** (rozporządzenia i regulaminy): builder rozpoznawał wyłącznie „Art. N."; dodano obsługę „§ N.". Zaczytano cztery wcześniej puste akty (Regulamin urzędowania sądów powszechnych — 449 §, Regulamin prokuratury — 445 §, oraz dwa regulaminy — 14 i 12 §), łącznie ok. 920 jednostek, które wcześniej ginęły.
- **Aliasy aktów** (akty obecne w bazie pod innym skrótem) — domknęły jedenaście odwołań.
- **Nowe akty:** Prawo energetyczne (388 artykułów) oraz dwa rozporządzenia taryfowe (56 i 59 §).
- Łącznie: 53 → **56 aktów**, 16 635 → **18 058 jednostek**, 21 765 → **23 188 wektorów pojęciowych**.

## Akty do uzupełnienia (tekst jednolity z ISAP)

| Skrót | Ustawa | Odwołań |
|---|---|---|
| u.g.n. | o gospodarce nieruchomościami | 6 |
| u.f.p. | o finansach publicznych | 5 |
| u.z.n.k. | o zwalczaniu nieuczciwej konkurencji | 5 |
| u.s.o. | o systemie oświaty | 1 |
| u.u.p. | o usługach płatniczych | 1 |
| u.p.a.p.p. | o prawie autorskim i prawach pokrewnych | 1 |
| u.p.o.l. | o podatkach i opłatach lokalnych | 1 |
| u.p.z.p. | o planowaniu i zagospodarowaniu przestrzennym | 1 |
| u.s.g. | o samorządzie gminnym | 1 |

## Procedura dołożenia aktu
1. Zapisz tekst jednolity jako `bazy/przepisy/<SKROT>_<nazwa>.md` z metadanymi (`skrot`, `nazwa`, `dziedzina`, `publikator`, `wersja_od`, `status`).
2. Dodaj alias w `zbuduj_lex_db.py` (mapa `ALIASY_AKTOW`).
3. Odbuduj bazę: `python3 zbuduj_lex_db.py --zrodlo <korpus> --wyjscie lex.db`, następnie `python3 lex_semantyka.py --db lex.db`.

---

*Powiązane: `KOMPETENCJE.md` (granica niekompletności bazy), `ARCHITEKTURA.md` §2.3 (rozwiązywanie cross-referencji), `AKTUALNOSC.md` (nadzór wieku źródeł i kontrakt ingestu).*

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
