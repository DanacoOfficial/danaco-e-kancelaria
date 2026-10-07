---
name: vault/json-schema/README
description: >-
  Przewodnik po formalnych schematach JSON Schema (draft 2020-12) realizujących
  TBD-06 — walidują danaco-vault (master), danaco-index, danaco-log oraz pliki
  agent-vault dla każdego etapu (case/akta/ratio/strategia/sad/redakcja/delta).
  Opisuje dwie warstwy walidacji (master szkieletowy vs. av-* strict), 11
  plików schematów, wspólne definicje w _defs, przykładowe twarde ograniczenia
  (wzorce hash i id_sprawy, enumy, progi minItems) oraz sposób uruchomienia
  walidatora meta/validate_vault_schema.py.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Formalne JSON Schema vault (TBD-06)

> Realizacja **TBD-06**. Formalne JSON Schema (draft 2020-12) dla architektury danych —
> warunek przed produkcją parsera Hub. Schematy MD (opisowe) pozostają źródłem metodyki;
> te pliki `.json` są ich egzekwowalną, maszynową postacią.

---

## 1. Dwie warstwy walidacji

| Warstwa | Plik | Waliduje |
|---|---|---|
| **MASTER (zintegrowany vault)** | `vault.schema.json` | `danaco-vault` — szkielet: `meta` (integralność), sekcje per etap, `delta_[N]`. Sekcje opisane „szkieletowo" (klucze + `additionalProperties:true`); szczegół per-pole delegowany do av-*. |
| **AGENT-VAULT (strict per etap)** | `av-[etap].schema.json` | pliki robocze agenta `danaco-agent-vault-[etap]` — twarda walidacja pól, progów, enumów (to, co agent produkuje przed przesianiem). |
| **Wspólne definicje** | `_defs.schema.json` | typy współdzielone (`$ref`): timestamp, hash_sha256, id_sprawy, bramka_status, wynik_delta, pinpoint, prowenancja_lex, branding_artefaktu, … |
| **Indeks / dziennik** | `index.schema.json`, `log.schema.json` | `danaco-index` (katalog akt) i `danaco-log` (dziennik nieusuwalny). |

Rozdział celowy: **master** waliduje całość prawdy sprawy (po przesianiu orchestratora),
**av-*** walidują wejście agenta. `vault.sad` w masterze to **wskaźnik** (plik osobny);
strict schemat sądu: `av-sad.schema.json`.

## 2. Pliki (11)

```
_defs.schema.json          wspólne $defs
vault.schema.json          MASTER danaco-vault (referuje _defs + av-delta)
av-case.schema.json        agent-vault case      (bramki 0·1·7)
av-akta.schema.json        agent-vault akta       (1·2·7; hipotezy P1 ≥2 pinpointy)
av-ratio.schema.json       sekcja ratio           (3·7·8; kotwica 5-el; prowenancja)
av-strategia.schema.json   sekcja strategia       (7·9; model siły; ryzyko ogona)
av-sad.schema.json         agent-vault-sad        (próbny sąd; werdykt; ≥80%=FAIL; ≤3 iter.)
av-redakcja.schema.json    agent-vault redakcja   (1·2·4·5·6·8; branding const)
av-delta.schema.json       sekcja delta_[N]       (5 trybów; zapalnik)
index.schema.json          danaco-index           (katalog akt)
log.schema.json            danaco-log             (dziennik nieusuwalny)
```

## 3. Twarde ograniczenia (przykłady — egzekwowane, przetestowane)

- `meta.id_sprawy` wzorzec `^DNC-[0-9]{4}-[0-9]{6}$`; `hash_*` wzorzec `^sha256:[0-9a-f]{64}$`.
- Branding artefaktów (av-redakcja): `draft.branding` **const** `danaco_core_crs`; `pismo.branding` **const** `operator` (rozdział strumieni — patrz [`../../references/szablony-i-papeteria.md`](../../references/szablony-i-papeteria.md)).
- `wynik_delta` enum 5 trybów (UTRZYMAJ/KORYGUJ/UZUPEŁNIJ/DODATKOWY/WYCOFANIE); `bramka_status` enum (PASS/FAIL/POMINIĘTA).
- sad: `werdykt` enum (BRONI SIĘ/UPADA/DO PRZEBUDOWY), `procent_przekonania` 0–100 (≥80 = FAIL); ≤3 iteracje.
- akta: `hipotezy_niewiarygodnosci[].dowody_pinpoint` minItems 2 (próg P1/R3); strategia: `prognoza.scenariusze` dokładnie 3.

> Ograniczenia **agregatowe/arytmetyczne** (Σp=1.0; `S=0.4·min+0.6·EV`; progi łączne ≥18/≥3)
> nie są wyrażalne deklaratywnie w JSON Schema — pozostają w walidatorze runtime silnika
> (`etap_waliduj` / bramka 2). Schemat egzekwuje strukturę i ograniczenia per-rekord.

## 4. Walidacja

```bash
python meta/validate_vault_schema.py        # z katalogu głównego repozytorium
# WYNIK: 11/11 PASS — meta-walidacja 2020-12 + rozwiązanie wszystkich $ref między plikami
```

Wymaga `pip install jsonschema` (>=4.18, z biblioteką `referencing`). Walidator sprawdza:
poprawność JSON, zgodność z meta-schematem draft 2020-12, oraz rozwiązanie wszystkich
`$ref` (po `$id`, referencing Registry). Test instancyjny potwierdza egzekwowanie const/enum/pattern.

## 5. Powiązania

- Schemat opisowy MASTER: [`../_vault-master-schema.md`](../_vault-master-schema.md)
- Schematy opisowe per etap: [`../agent-vault-schemas/`](../agent-vault-schemas/)
- Znacznik decyzji: [`../../tbd/tbd-06-vault-json-schema.md`](../../tbd/tbd-06-vault-json-schema.md)
- Walidator: [`../../meta/validate_vault_schema.py`](../../meta/validate_vault_schema.py)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
