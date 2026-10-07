---
name: danaco-tool-styl-most
description: >-
  Kontrakt API narzędzia styl_most_argumentacyjny (RO), etap redakcja, bramki 3 i 6. Waliduje pojedynczy akapit uzasadnienia jako most o PIĘCIU ogniwach: teza (bez hedgingu), norma, autorytet, subsumpcja (łącznik językowy norma→fakt sprawy) i skutek. Akapit poniżej 100 znaków jest od razu odrzucany bez analizy poszczególnych ogniw. Wejście: akapit. Wyjście: ok, brakujace_elementy (lista kodów braków), dlugosc, znalezione — bez pola wykryte/opis poza przypadkiem zbyt krótkiego akapitu.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# danaco-tool-styl-most — specyfikacja API

---

## 1. Rola i cel

Narzędzie **walidacji mostu argumentacyjnego akapitu** — sprawdza, czy fragment uzasadnienia
jest poprawnie zbudowany jako most o **pięciu ogniwach**: **teza → norma → autorytet →
subsumpcja → skutek**. Most argumentacyjny jest sercem rozumowania prawniczego Danaco:
każde istotne twierdzenie pisma musi **WSKAZAĆ NORMĘ** (przepis, na którym się opiera),
**POPRZEĆ je AUTORYTETEM** (orzecznictwo/doktryna potwierdzające wykładnię) i **domknąć
SUBSUMPCJĄ** — językowym aktem zastosowania normy do faktu tej konkretnej sprawy, nie
samym sąsiedztwem normy i faktu. Narzędzie zwraca, których ogniw brakuje.

### Metodyka prawnicza

Argument prawniczy nie jest opinią — jest **subsumpcją popartą źródłem**. Schemat mostu
odwzorowuje tok rozumowania sędziego: (1) **teza** — co twierdzę (musi mieć odpowiednią
długość i być wolna od hedgingu); (2) **norma** — z jakiego przepisu to wynika (WSKAZANIE
NORMY: art. X ustawy Y); (3) **autorytet** — czyja wykładnia tej normy mnie wspiera
(POPARCIE AUTORYTETEM: orzeczenie SN, linia orzecznicza, komentarz); (4) **subsumpcja** —
językowy łącznik, który wiąże normę ze stanem faktycznym NINIEJSZEJ sprawy (np. „odnosząc
powyższe do stanu faktycznego", „w realiach niniejszej sprawy"); bez niego norma i fakt
tylko *sąsiadują*, nie są *zastosowane* — kanon nazywa to „przeskokiem przez subsumpcję"
(W-jezyk-3); (5) **skutek** — jaka konsekwencja prawna stąd płynie dla sprawy (czasownik
performatywny). Akapit pozbawiony **normy** to gołosłowne twierdzenie (sąd je zignoruje).
Akapit z normą bez **autorytetu** to teza sporna, którą przeciwnik obali konkurencyjną
wykładnią. Norma i autorytet bez **subsumpcji** to argument niedomknięty — sąd widzi przepis
i fakt osobno, nie widzi ich połączenia. Dopiero komplet ogniw czyni argument **odpornym** —
to realizacja P5 i fundament siły linii (model S, P8). Most jest też warunkiem prowenancji
(bramka 3): autorytet musi być cytowany 1:1 z pinpointem, przez wywołanie bazy LEX, nie z
pamięci.

```
  TEZA ──► NORMA ──► AUTORYTET ──► SUBSUMPCJA ──► SKUTEK
(bez hedgingu)  (art. X)   (SN/linia/doktryna)  (łącznik norma→   (konsekwencja
                                                 fakt sprawy)      dla sprawy)
   ▲ brak normy = gołosłowność   ▲ brak autorytetu = teza sporna
   ▲ brak subsumpcji = norma i fakt sąsiadują, ale nie są zastosowane
```

---

## 2. Pozycja w pipeline

| Etap / komponent | Bramka | Użycie |
|---|---|---|
| `redakcja` / `studio` | **6** (pośrednio 3) | walidacja każdego akapitu uzasadnienia |
| `sad` | — | odporność argumentu w konfrontacji (most kompletny = trudniejszy do obalenia) |
| `subsumpcja` (ratio) | — | most jako forma wyjścia subsumpcji (kotwica → most) |

---

## 3. Wejście (input)

| Parametr | Typ | Wymag. | Opis |
|---|---|---|---|
| `akapit` | string | TAK | pojedynczy akapit argumentacyjny do walidacji |

Format wejścia: **string** (jeden akapit — nie całe pismo). Akapit **poniżej 100 znaków**
(w tym pusty) jest od razu odrzucany bez analizy poszczególnych ogniw — patrz §4.

```json
{ "akapit": "Pozwany odpowiada za szkodę, gdyż zgodnie z art. 471 KC dłużnik obowiązany jest do jej naprawienia. Jak wskazał SN w wyroku z 12.01.2020, II CSK 1/20, niewykonanie zobowiązania domniemywa winę dłużnika. Odnosząc powyższe do stanu faktycznego niniejszej sprawy, pozwany nie obalił tego domniemania, wobec czego należy zasądzić od pozwanego dochodzoną kwotę." }
```

## 4. Wyjście (koperta)

Pole `dane` — realne pola silnika to `ok`, `brakujace_elementy` (lista **string kodów**,
nie obiekt `wykryte` z booleanami), `dlugosc`, `znalezione` (klucze zmienne — obecne tylko
dla ogniw wykrytych). Nie ma pola `opis` poza przypadkiem zbyt krótkiego akapitu:

```json
{
  "ok": true,
  "brakujace_elementy": [],
  "dlugosc": 268,
  "znalezione": {
    "normy": ["art. 471 KC"],
    "autorytety": ["II CSK 1/20"],
    "czasowniki_performatywne": ["zasądzić"],
    "subsumpcja": ["odnosząc powyższe"]
  }
}
```

Przykład braku (bez odwołania do orzeczenia — brak ogniwa `autorytet`):

```json
{
  "ok": false,
  "brakujace_elementy": ["autorytet"],
  "dlugosc": 204,
  "znalezione": {
    "normy": ["art. 471 KC"],
    "czasowniki_performatywne": ["zasądzić"],
    "subsumpcja": ["odnosząc powyższe"]
  }
}
```

Przykład akapitu zbyt krótkiego (< 100 znaków) — jedyny przypadek z polem `opis`:

```json
{
  "ok": false,
  "brakujace_elementy": ["cały_akapit_zbyt_krotki"],
  "dlugosc": 42,
  "znalezione": {},
  "opis": "Akapit musi mieć ≥100 znaków (jest 42)"
}
```

Możliwe wartości w `brakujace_elementy`: `teza_oslabiona_hedgingiem`, `norma`, `autorytet`,
`subsumpcja`, `skutek`, `cały_akapit_zbyt_krotki` (ten ostatni wyklucza pozostałe — przy
zbyt krótkim akapicie inne ogniwa nie są w ogóle sprawdzane).

---

## 5. Błędy

Narzędzie nie ma dedykowanych kodów błędu dla braków ogniw — to normalna, udana odpowiedź
z `ok=false` (patrz §4), nie błąd koperty:

| Kod | Opis | Zachowanie agenta |
|---|---|---|
| `BLAD_WEWNETRZNY` | katalog `zwroty_i_wzorce.json` nieczytelny lub inny wyjątek silnika (brak dedykowanego kodu) | eskaluj problem środowiska, powtórz raz |

---

## 6. Kontrakt I/O

- Idempotentność: **TAK**.
- Timeout: 10 000 ms.
- Retry: NIE.
- Efekty uboczne: brak (RO).

---

## 7. Reguły brzegowe

| # | Reguła |
|---|---|
| SM-1 | **WSKAZANIE NORMY** (brak `norma`) jest naruszeniem cięższym niż brak autorytetu — gołosłowność. |
| SM-2 | **POPARCIE AUTORYTETEM** (brak `autorytet`) czyni tezę sporną — wymaga uzupełnienia przez LEX. |
| SM-3 | Autorytet w moście musi być cytowany 1:1 z pinpointem (bramka 3) — most NIE weryfikuje wierności cytatu, robi to `danaco-tool-lex-wiernosc`. |
| SM-4 | Waliduj per **pojedynczy akapit** — most rozproszony na trzy akapity bywa poprawny merytorycznie, ale narzędzie ocenia spójność lokalną. |
| SM-5 | Kompletny most = argument odporny (zasilenie modelu siły linii S, P8). |
| SM-6 | Brak `subsumpcja` (brak łącznika norma→fakt sprawy) jest osobnym, częstym uchybieniem — norma i autorytet mogą być poprawne, a most i tak niedomknięty (W-jezyk-3). |
| SM-7 | Akapit poniżej 100 znaków zwraca WYŁĄCZNIE `cały_akapit_zbyt_krotki` — pozostałe ogniwa nie są sprawdzane, dopisanie treści jest pierwszym krokiem. |

---

## 8. Zależności

- **Engine:** `styl_api.most` → `danaco_styl/styl.py` (`waliduj_most_argumentacyjny`).
- **LEX:** autorytet musi pochodzić z bazy (`danaco-tool-lex-szukaj` / `lex-wzmocnij`); wierność przez `danaco-tool-lex-wiernosc` (bramka 3).
- **Bramka:** Gate 3 (prowenancja autorytetu) + Gate 6 (standard).
- **Model:** P8 — most kompletny podnosi siłę ogniwa linii (S).
- **Hub:** brak bezpośredniej.

---

## 9. Treść learningowa

**Wzorzec „norma + autorytet, nie norma albo autorytet":** to istota P5. Sam przepis to
teza, którą przeciwnik zinterpretuje inaczej. Sam autorytet bez wskazania normy to retoryka.
Dopiero **WSKAZANIE NORMY POPARTE AUTORYTETEM** daje argument, którego nie da się zbyć ani
gołosłownością, ani konkurencyjną wykładnią. Most kompletny zmusza przeciwnika do walki na
poziomie źródeł, nie wrażeń.

**Pułapka „autorytet z pamięci":** most wymaga autorytetu cytowanego 1:1 z pinpointem,
pozyskanego z bazy LEX — nie „jak pamiętam, SN gdzieś orzekł". Cytat niezweryfikowany pęka
na bramce 3 (prowenancja) i kompromituje całą linię. Najpierw `lex-szukaj`, potem
`lex-wiernosc`, dopiero wtedy autorytet wchodzi do mostu.

**Wzorzec „subsumpcja to nie sąsiedztwo":** norma i fakt wymienione w tym samym akapicie
NIE wystarczą — most wymaga JĘZYKOWEGO aktu ich połączenia („odnosząc powyższe do stanu
faktycznego niniejszej sprawy", „w realiach niniejszej sprawy"). Bez tego łącznika sąd widzi
przepis i fakt osobno; kanon nazywa brak subsumpcji „przeskokiem" — najkosztowniejszą wadą
mostu, bo łatwą do przeoczenia przy poprawnej normie i autorytecie.

**Wzorzec „skutek domyka petitum":** brak ogniwa `skutek` (czasownik performatywny: `wnoszę`,
`żądam`, `zasądzić`, `orzec`...) zostawia argument w zawieszeniu — ustaliłeś normę, wykładnię
i subsumpcję, ale nie powiedziałeś, *czego żądasz* z tego wynika. Skutek to pomost między
prawem a petitum, ogniwo odrębne od subsumpcji.

**Kontrprzykład (most pozorny):** „Pozwany działał bezprawnie, co potwierdza orzecznictwo" —
brak WSKAZANIA NORMY (który przepis?) i brak konkretnego AUTORYTETU (które orzeczenie?). To
most pozorny: brzmi prawniczo, nie niesie nic weryfikowalnego. Narzędzie wykryje braki
`norma` i `autorytet` w `brakujace_elementy`.

---

## 10. Powiązania

- `./danaco-tool-styl-waliduj.md` / `./danaco-tool-styl-diagnozuj.md` — pozostałe narzędzia rodziny styl.
- `../lex/danaco-tool-lex-szukaj.md` / `../lex/danaco-tool-lex-wzmocnij.md` — pozyskanie autorytetu.
- `../lex/danaco-tool-lex-wiernosc.md` — wierność cytatu autorytetu (bramka 3).
- `../../stages/subsumpcja/` — kotwica 5-elementowa → most (P5).
- Inwariant P5 (most argumentacyjny) + P8 (model siły linii S).

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../LICENSE). Kontakt: support@danaco-core.pl*
