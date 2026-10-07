---
name: danaco-tool-doreczenia-pakiet
description: >-
  Narzędzie MCP — kompletuje pakiet e-doręczeń dla wybranego kanału (e-Doręczenia, Portal
  Informacyjny, EPU) wraz z checklistą gotowości proceduralnej. Na wejściu przyjmuje profil
  pisma, kanał, adresata i listę załączników, na wyjściu zwraca skompletowany pakiet oraz
  listę warunków do spełnienia przez człowieka (podpis kwalifikowany, opłata, załączniki).
  System wyłącznie przygotowuje pakiet — nie składa ani nie podpisuje pisma.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-doreczenia-pakiet — specyfikacja narzędzia

> Pakiet **e-doręczeń** + checklista gotowości dla kanału. System **NIE składa ani nie
> podpisuje** — podpis kwalifikowany i złożenie pozostają czynnością człowieka.

---

## 1. Tożsamość narzędzia

| Pole | Wartość |
|---|---|
| **Nazwa kanoniczna** | `danaco-tool-doreczenia-pakiet` |
| **Alias rozpoznawczy** | `tool` |
| **Alias engine (underscore)** | `doreczenia_pakiet` *(rodzina `doreczenia_`)* |
| **Rodzina** | SPECJALISTYCZNE (interfejs doręczeń etapu **redakcja**, M6) |
| **Tryb** | **RO** (przygotowanie pakietu; bez zapisu i bez wysyłki) |
| **Powiązany etap / komponent** | **redakcja** · `danaco-mod-doreczenia` (M6) · komponent `danaco-doreczenia` |
| **Bramki** | **8** (gotowość proceduralna) |

---

## 2. Cel i rola (metodyka)

Narzędzie kompletuje **pakiet doręczeniowy** dla wybranego kanału i zwraca **checklistę
gotowości** — listę warunków, które człowiek musi spełnić przed złożeniem (podpis,
załączniki, opłata). To **granica autonomii systemu**: Danaco przygotowuje, człowiek
podpisuje i składa.

### Kanały i podstawa prawna

| Kanał | Podstawa | Uwaga |
|---|---|---|
| `e-doreczenia` | ustawa o doręczeniach elektronicznych; art. 142 i n. KPC | adres do e-Doręczeń (ADE) |
| `portal_informacyjny` | rozporz. Min. Spraw. o Portalu Informacyjnym; art. 1311a KPC | doręczenia pism sądu zawodowemu pełnomocnikowi |
| `epu` | art. 50528 i n. KPC (EPU — elektroniczne postępowanie upominawcze) | wyłącznie e-Sąd Lublin |

---

## 3. Parametry wejściowe

| Nazwa | Typ | Wymag. | Opis |
|---|---|:--:|---|
| `profil_pisma` | `string` | **TAK** | Profil pisma (np. `pozew`, `apelacja`, `zazalenie`) — determinuje wymogi pakietu. |
| `kanal` | `string` | **TAK** | `e-doreczenia` \| `portal_informacyjny` \| `epu`. |
| `adresat` | `string` | **TAK** | Adresat doręczenia (sąd / strona / organ). |
| `zalaczniki` | `array<string>` | nie | Lista załączników do skompletowania. |

**Format wejścia:** JSON.

---

## 4. Format wyjścia (koperta)

```json
{ "ok": true, "wersja": "1.0", "ostrzezenia": [], "dane": {
  "kanal": "portal_informacyjny",
  "pakiet": {"pismo": "apelacja.pdf", "zalaczniki": ["pelnomocnictwo.pdf", "Zał.1.pdf"]},
  "checklista_gotowosci": [
    {"warunek": "Podpis kwalifikowany pełnomocnika", "spelnione": false, "obowiazek_czlowieka": true},
    {"warunek": "Opłata sądowa uiszczona", "spelnione": false, "obowiazek_czlowieka": true},
    {"warunek": "Komplet załączników", "spelnione": true}
  ],
  "granica_autonomii": "System NIE składa ani nie podpisuje — czynność człowieka"
}}
```

---

## 5. Kody błędów

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `E_DORECZENIA_PAKIET_001` | Nieznany kanał | użyj `e-doreczenia` \| `portal_informacyjny` \| `epu`. |
| `E_DORECZENIA_PAKIET_002` | Profil pisma niekompatybilny z kanałem (np. EPU dla apelacji) | odmowa — wskaż właściwy kanał. |
| `E_DORECZENIA_PAKIET_003` | Brak wymaganego załącznika dla profilu (np. pełnomocnictwo) | checklista FAIL — uzupełnij. |

---

## 6. Kontrakt I/O

| Atrybut | Wartość |
|---|---|
| idempotentność | TAK |
| timeout | 10 000 ms |
| retry | NIE |
| efekty uboczne | brak (RO — przygotowanie, nie wysyłka) |

---

## 7. Zależności

- **Repo:** profil/załączniki z `vault.redakcja.artefakty_pdf`.
- **Narzędzia:** po złożeniu przez człowieka — `danaco-tool-doreczenia-rejestr`
  (odnotowanie + bieg terminu).
- **Hub:** brak bezpośredniej (operator składa ręcznie).

---

## 8. Reguły brzegowe i uwagi metodyczne (learning)

- **Autonomia kończy się przed podpisem.** Nigdy nie deklaruj „doręczono" — narzędzie
  tylko kompletuje pakiet i checklistę.
- **Kanał determinuje wymogi.** Portal Informacyjny ≠ e-Doręczenia ≠ EPU — każdy ma inny
  zestaw warunków; checklista jest per kanał.
- **EPU jest wyłączny.** Tylko e-Sąd Lublin, tylko określone profile (nakaz w postęp.
  upominawczym) — nie proponuj EPU dla apelacji.

> **Jak myśleć jak prawnik:** złożenie pisma to czynność procesowa o skutkach
> terminowych — checklista chroni przed bezskutecznością (brak podpisu, brak opłaty).
> System podaje listę; podpis stawia człowiek.

**Powiązania:** `../../stages/redakcja/modules/danaco-mod-doreczenia.md` ·
`../../stages/redakcja/learning/doreczenia-elektroniczne.md` ·
`danaco-tool-doreczenia-rejestr.md` · `danaco-tool-terminy-rejestr.md`.

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
