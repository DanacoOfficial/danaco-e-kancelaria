---
name: ekancelaria-raport-realizacji-dokonczenia-prac
description: >-
  Raport realizacji planu dokończenia prac e-kancelaria.app (wykaz uzgodniony z Operatorem 10.09.2026):
  co wykonano, jak sprawdzono, co zostało, gdzie są dowody.
date: 10.09.2026
status: w toku — uzupełniany po zakończeniu orkiestracji WF-1 i WF-2 oraz po wydaniu
---

# Raport realizacji — dokończenie prac e-kancelaria.app

## 1. Zakres (wykaz Operatora z 10.09.2026)

| # | Praca | Stan | Dowód |
|---|---|---|---|
| 1 | Scalenie 4 repozytoriów w jedno, pełna historia, bez kopii | **wykonane** | `logi/scalenie-20260910.log`; 201 commitów; drzewa `aplikacja/`, `worker/`, `infrastruktura/` zgodne z R2, R4, R3 (porównanie skrótów drzew); tagi `zrodlo/*` |
| 2 | Usunięcie twierdzeń bez pokrycia | **wykonane** | commit `83dd182` |
| 3 | Korekty prawne (próg alimentacyjny, art. 480/491 KPC, odsyłacz „sprzeciw”) | próg: **wykonane** (`fd5a8d2`); przepisy: WF-1 | |
| 4 | Dokończenie strefy przepisów (nurt D) | WF-1 | |
| 5 | Huby 7 tematów | WF-2 | |
| 6 | 105 stron miasto×temat, bramka ≤ 10% | WF-2 | |
| 7 | Linkowanie porady/usługi → przepisy, huby → miasta | WF-1, WF-2 | |
| 8 | Poprawki techniczne | canonical, robots, CSP, schema, fonty, generator dat: **wykonane** (`83dd182`, `af8b130`, `b109d53`); 503 zamiast 404: WF-1 | |
| 9 | Pomiar: dziennik z hostem, retencja 120 dni, licznik Googlebota | **przygotowane**, instalacja przy wydaniu | `36e0f7b`, `b109d53` |

## 2. Bramki przed wydaniem

| Bramka | Narzędzie | Wynik |
|---|---|---|
| Kompilacja typów | `npx tsc --noEmit` | |
| Testy | `npx vitest run` | |
| Budowa | `npm run build` | |
| Kontrola witryny na instancji próbnej | `skrypty/kontrola-witryny.py` | |
| Podobieństwo stron miasto×temat ≤ 10% | `skrypty/podobienstwo-tresci.py` | |
| Cytaty dosłowne i sygnatury w bazie LEX | `skrypty/kontrola-cytatow.py` (WF-1) | |
| Lighthouse (strona główna, artykuł, miasto×temat) | lokalny Chromium | |

## 3. Wydanie

| Pole | Wartość |
|---|---|
| Wydanie | |
| Commit (plik `WYDANIE`) | |
| Wycofanie | `skrypty/wdroz-witryne.sh --wycofaj` |

## 4. Czego nie wykonano i dlaczego

- Kopia i replika repozytorium — wstrzymane decyzją Operatora do końca prac.
- Usunięcie pozostałości (stary katalog wdrożeń z sekretami, stare wydania, kopie w `/etc/nginx/kopie`
  i `/root/kopie`, repozytoria R3 i R4 w katalogu domowym) — wymaga osobnej zgody Operatora.
- Procesy rozłożone w czasie (linki i PR przez 12 miesięcy, obserwacja 90 dni, nowe klastry) — w roadmapie.
