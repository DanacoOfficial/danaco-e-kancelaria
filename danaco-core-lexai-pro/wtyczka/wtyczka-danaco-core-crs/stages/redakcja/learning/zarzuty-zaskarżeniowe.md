---
name: zarzuty-zaskarżeniowe
description: >-
  Dokument edukacyjny (learning 6) etapu redakcja: zarzuty zaskarżeniowe w formacie trójelementowym (norma naruszona, sposób naruszenia, cytat z zaskarżonego orzeczenia — R3 pinpoint-adwersaryjny) uzupełnionym o wykazanie wpływu na wynik sprawy, bez którego zarzut jest gołosłowny. Zestawia macierz reżim-podstawa (KPC, KPK, PPSA) z hierarchią zarzutów oraz worked example przekładu kotwicy z vault w pełny zarzut prozą z domkniętym mostem. Aktywny wyłącznie dla środków zaskarżenia; wspiera moduł M3.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# Learning ⑥ — Zarzuty zaskarżeniowe (format 3-elem., hierarchia, granice)

> Dokument edukacyjny — M3 [WARUNKOWY]. Moduł: [`../modules/danaco-mod-zarzuty.md`](../modules/danaco-mod-zarzuty.md)

## 1. Kiedy aktywne

Tylko gdy pismo jest **środkiem zaskarżenia**: apelacja, zażalenie, skarga kasacyjna, skarga do
WSA/NSA. Inaczej — moduł i bramka 5 POMINIĘTE z jawną adnotacją (NIE symuluje PASS).

## 2. Dlaczego cytat z zaskarżonego jest sercem zarzutu

Zarzut twierdzi, że **sąd się pomylił**. Bez **dowodu pomyłki — verbatim z uzasadnienia** — zarzut
jest gołosłowny. Strona przeciwna obali go jednym zdaniem: „tego sąd nie stwierdził / cytat wyrwany
z kontekstu". To jest **R3 PINPOINT-ADWERSARYJNY**: każdy zarzut musi wskazać dokładne miejsce
(str./akapit) i przytoczyć je dosłownie. Zarzut bez pinpointu jest **procesowo bezbronny**.

## 3. Format 3-elementowy + cytat + wpływ

```
① NORMA NARUSZONA:     precyzyjny przepis (art./§/pkt/zdanie — bez skrótów)
                       WSKAZUJE_NORMĘ: przepis + brzmienie + wersja temporalna

② SPOSÓB NARUSZENIA:   "[Sąd] naruszył art. [X] przez [błędną wykładnię / niezastosowanie /
                        zastosowanie mimo braku przesłanek / pominięcie bez uzasadnienia]"

③ CYTAT Z ZASKARŻONEGO (R3): "[Sąd] stwierdził/orzekł: «[verbatim]» — uzasadnienie str. [X], akapit [Y]"
                        brak pinpointu = zarzut PROCESOWO BEZBRONNY

+ WPŁYW NA WYNIK:      "Naruszenie miało istotny wpływ na wynik, albowiem [gdyby nie naruszenie, wynik X]"
```

## 4. Macierz reżim × podstawa (P6)

```
KPC:  art. 368 § 1 (wymogi apelacji) + art. 369 (termin 2 tyg. od doręczenia uzasadnienia)
      podstawy: 1) nieważność (art. 379) 2) prawo materialne 3) prawo procesowe + test wpływu
                4) błąd w ustaleniach faktycznych (art. 233 — swobodna ocena dowodów)
KPK:  art. 439 (bezwzględne — z urzędu) + art. 438 pkt 1 (mat.) / 2 (proc.+wpływ) / 3 (fakty) / 4 (kara)
PPSA: art. 174 pkt 1 (prawo materialne) / pkt 2 (procedura — jeśli mogło istotnie wpłynąć)
      art. 145 § 1 (skarga do WSA): 1a mat.+wpływ / 1b proc.+wpływ / 1c podstawa wznowienia
```

## 5. Hierarchia zarzutów (obligatoryjna kolejność)

| Reżim | Kolejność |
|---|---|
| KPC | nieważność (379) → prawo materialne → prawo procesowe → fakty |
| KPK | art. 439 → 438 pkt 1 → pkt 2 → pkt 3 → pkt 4 |
| PPSA | art. 174 pkt 1 → pkt 2 |

> **Dlaczego ta kolejność.** Nieważność i bezwzględne przyczyny sąd bada **z urzędu** i mają skutek
> najdalej idący (uchylenie niezależnie od reszty) — idą pierwsze. Prawo materialne przed procesowym,
> bo przy trafnych faktach błąd materialny prowadzi wprost do zmiany wyroku, a procesowy wymaga jeszcze
> testu wpływu. Fakty na końcu — najtrudniejsze do podważenia (swobodna ocena dowodów, art. 233 KPC).

## 6. Wzorzec zarzutu (apelacja cywilna)

```
Zarzut naruszenia prawa materialnego — art. 471 KC:
① Sąd I instancji naruszył art. 471 KC.
② przez błędną wykładnię polegającą na przyjęciu, że odpowiedzialność kontraktowa wymaga winy umyślnej.
③ Sąd Rejonowy stwierdził: «odpowiedzialność pozwanego wymagałaby wykazania winy umyślnej» —
   uzasadnienie str. 7, akapit 3.
+ Naruszenie miało istotny wpływ na wynik, albowiem przy prawidłowej wykładni (odpowiedzialność
  niezależna od stopnia winy) powództwo podlegałoby uwzględnieniu.
```

## 7. Kontrprzykład

> „Sąd źle ocenił dowody i naruszył prawo." — **brak normy** (jaki przepis?), **brak sposobu** (jak
> naruszył?), **brak cytatu z zaskarżonego** (gdzie w uzasadnieniu?), **brak wpływu**. Zarzut
> bezbronny → bramka 5 FAIL (ZARZUT_BEZ_PINPOINTU).

## 8. WORKED EXAMPLE — kotwica zarzutu z vault → pełny zarzut prozą (3 elem. + R3 + wpływ)

Wzorzec z sekcji 6 jest schematyczny (zapis ①②③). Poniżej **pełna proza zarzutu** zbudowana
z materiału vault — pokazuje, jak telegraficzna kotwica zarzutu staje się gotowym do petitum
i uzasadnienia fragmentem pisma, w którym cytat z zaskarżonego (R3) jest **sercem** konstrukcji,
a wykazanie wpływu — jej **domknięciem**.

**PRZED (kotwica zarzutu z `danaco-agent-vault-sad`, postać robocza):**

```
reżim: KPC, środek: apelacja
zarzut_Z1 (prawo materialne — najwyżej w hierarchii po nieważności):
  norma_naruszona = art. 471 KC
  sposob = błędna wykładnia (przyjęcie, że odpowiedzialność kontraktowa wymaga winy umyślnej)
  cytat_zaskarzonego = "odpowiedzialność pozwanego wymagałaby wykazania winy umyślnej"
  pinpoint = uzasadnienie str. 7, akapit 3
  wplyw = przy prawidłowej wykładni (odpowiedzialność niezależna od stopnia winy) powództwo zasadne
```

**PO — zarzut w petitum (E) + jego rozwinięcie w uzasadnieniu (F), poziom ELITARNY:**

> **[w petitum, jako pkt zarzutów:]** Zaskarżonemu wyrokowi zarzucam naruszenie prawa materialnego —
> art. 471 k.c. — przez jego błędną wykładnię, polegającą na przyjęciu, że odpowiedzialność
> kontraktowa dłużnika jest uzależniona od wykazania winy umyślnej, co miało istotny wpływ na treść
> rozstrzygnięcia.
>
> **[w uzasadnieniu, rozdział poświęcony zarzutowi:]** Sąd I instancji dokonał błędnej wykładni
> art. 471 k.c., przyjmując, że odpowiedzialność odszkodowawcza pozwanego wymagałaby wykazania winy
> umyślnej. Stanowisko to Sąd wyraził wprost, stwierdzając w uzasadnieniu zaskarżonego wyroku, że
> *„odpowiedzialność pozwanego wymagałaby wykazania winy umyślnej"* (uzasadnienie, str. 7, akapit 3).
> Pogląd ten pozostaje w sprzeczności z treścią art. 471 k.c., który wiąże odpowiedzialność dłużnika
> z samym faktem niewykonania lub nienależytego wykonania zobowiązania i ustanawia domniemanie tej
> odpowiedzialności, przerzucając na dłużnika ciężar wykazania, że uchybienie było następstwem
> okoliczności, za które nie ponosi on odpowiedzialności. Przepis nie różnicuje odpowiedzialności
> według stopnia winy ani nie uzależnia jej od winy umyślnej. Naruszenie to miało istotny wpływ na
> treść rozstrzygnięcia, albowiem przy prawidłowej wykładni — odpowiedzialności niezależnej od stopnia
> winy — roszczenie powoda podlegałoby uwzględnieniu, podczas gdy Sąd oddalił je wyłącznie wskutek
> przyjęcia zawyżonego standardu zawinienia.

**Adnotacja dydaktyczna (anatomia przebudowy):**

| Pole vault (PRZED) | Rola w prozie (PO) |
|---|---|
| `norma_naruszona = art. 471 KC` | element ① — przepis precyzyjny w petitum i uzasadnieniu |
| `sposob = błędna wykładnia…` | element ② — nazwanie postaci naruszenia (z katalogu: wykładnia / niezastosowanie / zastosowanie mimo braku przesłanek) |
| `cytat_zaskarzonego` + `pinpoint` | element ③ (**R3 PINPOINT-ADWERSARYJNY**) — verbatim w cudzysłowie + str. 7, akapit 3; to czyni zarzut **procesowo bronnym** |
| `wplyw` | ogniwo domykające — bez niego zarzut procesowy jest niedokończony (bramka 5) |

- **Cytat z zaskarżonego jest sercem zarzutu.** Bez verbatim z pinpointem przeciwnik obala zarzut
  jednym zdaniem („tego sąd nie stwierdził / cytat wyrwany z kontekstu"). Z cytatem — zarzut staje
  się sprawdzalny przez sąd odwoławczy wprost z akt. To różnica między zarzutem **bronnym**
  a **bezbronnym**.
- **Hierarchia respektowana:** Z1 to zarzut materialny — w reżimie KPC idzie po ewentualnej
  nieważności, a przed zarzutami procesowymi i błędem ustaleń (sekcja 5). Redakcja **odwzorowuje**
  kolejność z vault, nie ustala jej samodzielnie.
- **Wykładnia, nie powtórzenie przepisu:** akapit nie poprzestaje na zacytowaniu art. 471 k.c. —
  **ustala jego znaczenie** (domniemanie odpowiedzialności, brak różnicowania według stopnia winy),
  bo to przesłanka sporna. Wykładnia pozorna byłaby tu błędem konstrukcyjnym.

## 9. Powiązania

[`../modules/danaco-mod-zarzuty.md`](../modules/danaco-mod-zarzuty.md) (M3) · [`most-argumentacyjny.md`](most-argumentacyjny.md) (WSKAZUJE NORMĘ) · [`../../../contracts/danaco-contract-redakcja.md`](../../../contracts/danaco-contract-redakcja.md) (M3)

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../../../LICENSE). Kontakt: support@danaco-core.pl*
