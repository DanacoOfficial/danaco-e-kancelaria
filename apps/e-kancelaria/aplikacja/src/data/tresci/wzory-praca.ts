// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Wzory pism: prawo pracy (faza 3, 12.10.2026).
 * Każdy przepis, termin i opłata ma źródło w `zrodla.ts` (odczyt w bazie danaco-lex 12.10.2026, R11).
 */

import type { WzorPisma } from "./typy";

export const ODWOLANIE_OD_WYPOWIEDZENIA: WzorPisma = {
  slug: "odwolanie-od-wypowiedzenia-umowy-o-prace",
  nazwa: "Odwołanie od wypowiedzenia umowy o pracę",
  faza: 3,
  h1: "Odwołanie od wypowiedzenia umowy o pracę — wzór i instrukcja sporządzenia",
  title: "Odwołanie od wypowiedzenia umowy o pracę — wzór i instrukcja",
  meta: "Odwołanie od wypowiedzenia umowy o pracę do sądu pracy: termin 21 dni, możliwe żądania, opłata. Instrukcja sporządzenia i wzór z objaśnieniami.",
  lead: "Od wypowiedzenia umowy o pracę pracownik może odwołać się do sądu pracy, przy czym termin na wniesienie odwołania jest krótki. Opracowanie wskazuje sposób jego obliczenia, możliwe żądania oraz sposób sporządzenia i złożenia odwołania, i zawiera przykładowy wzór. Wzór należy dostosować do okoliczności sprawy.",
  topic: "praca",
  podtyp: "zwolnienie",
  pomoc: "wypowiedzenie-praca",
  poradniki: ["wypowiedzenie-umowy-o-prace"],
  karta: [
    { etykieta: "Kto składa", wartosc: "pracownik, któremu wypowiedziano umowę o pracę; może wnieść odwołanie od wypowiedzenia do sądu pracy.", zrodla: ["kp-44"] },
    { etykieta: "Termin", wartosc: "21 dni od dnia doręczenia pisma wypowiadającego umowę o pracę. Termin w dniach kończy się z upływem ostatniego dnia, przy czym nie uwzględnia się dnia doręczenia; gdy koniec terminu przypada na sobotę lub dzień wolny od pracy, termin upływa następnego dnia roboczego.", zrodla: ["kp-264", "kc-111", "kc-115"] },
    { etykieta: "Do kogo", wartosc: "do sądu pracy. Powództwo można wytoczyć przed sąd ogólnie właściwy dla pozwanego albo przed sąd, w którego obszarze właściwości praca jest, była lub miała być wykonywana; sprawy o uznanie bezskuteczności wypowiedzenia, przywrócenie do pracy i odszkodowanie należą do sądów rejonowych bez względu na wartość przedmiotu sporu.", zrodla: ["kp-264", "kpc-461"] },
    { etykieta: "Żądania", wartosc: "w razie ustalenia, że wypowiedzenie jest nieuzasadnione lub narusza przepisy o wypowiadaniu umów o pracę, sąd stosownie do żądania pracownika orzeka o bezskuteczności wypowiedzenia, a jeżeli umowa uległa już rozwiązaniu, o przywróceniu do pracy na poprzednich warunkach albo o odszkodowaniu.", zrodla: ["kp-45"] },
    { etykieta: "Opłata", wartosc: "pracownik wnoszący powództwo albo odwołanie do sądu pracy nie ma obowiązku uiszczenia kosztów sądowych; zastrzeżenie dotyczy opłaty od apelacji w sprawach o wartości przedmiotu sporu powyżej 50 000 złotych, od wartości ponad tę kwotę.", zrodla: ["uksc-96", "uksc-35"] },
    { etykieta: "Spóźnienie", wartosc: "jeżeli pracownik bez swojej winy nie dokonał czynności w terminie, sąd pracy na jego wniosek przywraca uchybiony termin; wniosek wnosi się w ciągu 7 dni od dnia ustania przyczyny uchybienia, uprawdopodobniając okoliczności.", zrodla: ["kp-265"] },
  ],
  kroki: [
    { tytul: "Ustal datę doręczenia i policz 21 dni", opis: "Termin biegnie od dnia doręczenia pisma wypowiadającego umowę. Nie liczysz dnia doręczenia; ostatni dzień to dwudziesty pierwszy dzień po nim, a gdy wypada w sobotę lub dzień wolny, następny dzień roboczy.", zrodla: ["kp-264", "kc-111", "kc-115"] },
    { tytul: "Przeczytaj wypowiedzenie", opis: "Zapisz, kiedy je dostałeś, co w nim napisano jako przyczynę i jaki jest okres wypowiedzenia. Zachowaj kopertę i dowód doręczenia: od nich zależy termin.", zrodla: ["kp-264"] },
    { tytul: "Zdecyduj, czego żądasz", opis: "Możesz żądać uznania wypowiedzenia za bezskuteczne, a jeśli umowa już się rozwiązała, przywrócenia do pracy na poprzednich warunkach albo odszkodowania. Sąd może nie uwzględnić żądania przywrócenia, gdy jest ono niemożliwe lub niecelowe, i wtedy orzeka o odszkodowaniu.", zrodla: ["kp-45"] },
    { tytul: "Wybierz sąd", opis: "Do sądu pracy: sądu rejonowego ogólnie właściwego dla pracodawcy albo sądu, w którego obszarze praca jest, była lub miała być wykonywana.", zrodla: ["kpc-461", "kp-264"] },
    { tytul: "Opisz fakty i wskaż dowody", opis: "Opisz zatrudnienie, wypowiedzenie i dlaczego uważasz je za nieuzasadnione lub sprzeczne z przepisami o wypowiadaniu umów o pracę. Do każdego faktu wskaż dowód: umowa, wypowiedzenie, pisma, świadkowie.", zrodla: ["kp-45", "kpc-126"] },
    { tytul: "Napisz pismo zgodnie z wymogami", opis: "Oznacz sąd, strony, rodzaj pisma, osnowę wniosku, fakty i dowody, podpis i załączniki; w pierwszym piśmie w sprawie podaj adresy stron i PESEL (jeżeli jesteś obowiązany do jego posiadania lub go posiadasz).", zrodla: ["kpc-126"] },
    { tytul: "Nie płać opłaty, jeśli jej nie ma", opis: "Pracownik wnoszący powództwo albo odwołanie do sądu pracy nie ma obowiązku uiszczenia kosztów sądowych.", zrodla: ["uksc-96"] },
    { tytul: "Dołącz odpis i załączniki", opis: "Odpis pisma i załączników dla pracodawcy oraz załączniki wymienione w piśmie, w tym wypowiedzenie.", zrodla: ["kpc-128", "kpc-126"] },
    { tytul: "Złóż w terminie", opis: "Oddanie pisma w placówce operatora świadczącego pocztowe usługi powszechne jest równoznaczne z wniesieniem go do sądu; zachowaj dowód nadania. Przy spóźnieniu bez Twojej winy złóż wniosek o przywrócenie terminu w ciągu 7 dni od ustania przyczyny.", zrodla: ["kpc-165", "kp-265"] },
  ],
  fragment: 12,
  wzor: [
    { tekst: "{1|Miejscowość}, dnia {2|data}", styl: "prawo" },
    { tekst: "Sąd Rejonowy {3|w … — sąd pracy właściwy dla pracodawcy albo miejsca wykonywania pracy}", styl: "prawo" },
    { tekst: "Powód (pracownik): {4|imię i nazwisko, adres, PESEL}" },
    { tekst: "Pozwany (pracodawca): {5|nazwa i adres pracodawcy}" },
    { tekst: "ODWOŁANIE OD WYPOWIEDZENIA UMOWY O PRACĘ", styl: "srodek" },
    { tekst: "Odwołuję się od wypowiedzenia umowy o pracę z dnia {6|data pisma}, doręczonego mi dnia {7|data doręczenia}, i wnoszę o {8|uznanie wypowiedzenia za bezskuteczne / jeżeli umowa uległa rozwiązaniu: przywrócenie do pracy na poprzednich warunkach albo zasądzenie odszkodowania — wybierz zgodnie z celem}." },
    { tekst: "Uzasadnienie", styl: "srodek" },
    { tekst: "Byłem zatrudniony u pozwanego od dnia {9|data} na stanowisku {10|stanowisko} na podstawie umowy {11|rodzaj umowy}. {12|Fakty: przyczyna wskazana w wypowiedzeniu, dlaczego jest nieuzasadniona albo narusza przepisy o wypowiadaniu umów o pracę — kolejno, z datami.}" },
    { tekst: "Dowody:", styl: "lewo" },
    { tekst: "1. {13|dokument lub świadek — i na jaki fakt}", styl: "wciecie" },
    { tekst: "Załączniki: {14|wypowiedzenie i dowód doręczenia, umowa o pracę, odpis odwołania dla pozwanego}", styl: "lewo" },
    { tekst: "{15|Czytelny podpis}", styl: "prawo" },
  ],
  pola: [
    { n: 3, nazwa: "Sąd", objasnienie: "Powództwo w sprawie z zakresu prawa pracy można wytoczyć przed sąd ogólnie właściwy dla pozwanego albo przed sąd, w którego obszarze praca jest, była lub miała być wykonywana.", zrodla: ["kpc-461"] },
    { n: 4, nazwa: "Dane powoda", objasnienie: "Pierwsze pismo w sprawie wymaga adresów stron i PESEL powoda będącego osobą fizyczną.", zrodla: ["kpc-126"] },
    { n: 7, nazwa: "Data doręczenia", objasnienie: "Od niej liczysz 21 dni na odwołanie; wpisz dokładną datę z dowodu doręczenia.", zrodla: ["kp-264"] },
    { n: 8, nazwa: "Żądanie", objasnienie: "Żądanie dobierasz do sytuacji: bezskuteczność wypowiedzenia, a jeśli umowa uległa rozwiązaniu, przywrócenie do pracy albo odszkodowanie; sąd działa stosownie do żądania pracownika.", zrodla: ["kp-45"] },
    { n: 12, nazwa: "Fakty", objasnienie: "Sąd orzeka, gdy wypowiedzenie jest nieuzasadnione albo narusza przepisy o wypowiadaniu umów o pracę; opisz fakty, które to pokazują.", zrodla: ["kp-45"] },
    { n: 13, nazwa: "Dowody", objasnienie: "Dowód na wykazanie każdego faktu.", zrodla: ["kpc-126"] },
    { n: 14, nazwa: "Załączniki", objasnienie: "Załączniki wymienione w piśmie dołącza się do niego; potrzebny jest też odpis dla pracodawcy.", zrodla: ["kpc-126", "kpc-128"] },
  ],
  bledy: [
    { tekst: "Spóźnienie: 21 dni liczy się od doręczenia pisma wypowiadającego umowę, a nie od dnia, w którym umowa się kończy.", zrodla: ["kp-264"] },
    { tekst: "Pomylenie dnia doręczenia: przy obliczaniu terminu w dniach nie uwzględnia się dnia, w którym nastąpiło zdarzenie.", zrodla: ["kc-111"] },
    { tekst: "Brak żądania albo żądanie niedopasowane do sytuacji (inne po rozwiązaniu umowy, inne przed jej rozwiązaniem).", zrodla: ["kp-45"] },
    { tekst: "Zwlekanie z wnioskiem o przywrócenie terminu: wniosek wnosi się w ciągu 7 dni od ustania przyczyny uchybienia i trzeba uprawdopodobnić okoliczności.", zrodla: ["kp-265"] },
    { tekst: "Opłacanie odwołania, które nie podlega kosztom: pracownik wnoszący powództwo albo odwołanie do sądu pracy nie ma obowiązku uiszczenia kosztów sądowych.", zrodla: ["uksc-96"] },
  ],
  coDalej: [
    { tekst: "Sąd pracy orzeka stosownie do Twojego żądania o bezskuteczności wypowiedzenia, przywróceniu do pracy albo odszkodowaniu, jeżeli ustali, że wypowiedzenie jest nieuzasadnione lub narusza przepisy.", zrodla: ["kp-45"] },
    { tekst: "Sąd może nie uwzględnić żądania przywrócenia do pracy, jeżeli jest ono niemożliwe lub niecelowe; wtedy orzeka o odszkodowaniu.", zrodla: ["kp-45"] },
  ],
  nieZrobi: [
    "nie oceni, czy wypowiedzenie jest uzasadnione ani czy narusza przepisy w Twojej sprawie,",
    "nie ustali dnia doręczenia ani nie policzy terminu przy doręczeniu zastępczym,",
    "nie wskaże, jakiego żądania w Twojej sytuacji warto użyć.",
  ],
  faq: [
    { q: "Ile mam czasu na odwołanie od wypowiedzenia?", a: "21 dni od dnia doręczenia pisma wypowiadającego umowę o pracę. Termin w dniach kończy się z upływem ostatniego dnia; gdy ten dzień jest sobotą lub dniem wolnym od pracy, termin upływa następnego dnia roboczego.", zrodla: ["kp-264", "kc-111", "kc-115"] },
    { q: "Do którego sądu składam odwołanie?", a: "Do sądu pracy. Powództwo można wytoczyć przed sąd ogólnie właściwy dla pozwanego albo przed sąd, w którego obszarze właściwości praca jest, była lub miała być wykonywana.", zrodla: ["kp-264", "kpc-461"] },
    { q: "Ile kosztuje odwołanie od wypowiedzenia?", a: "Pracownik wnoszący powództwo albo odwołanie do sądu pracy nie ma obowiązku uiszczenia kosztów sądowych.", zrodla: ["uksc-96"] },
    { q: "Czego mogę żądać?", a: "Uznania wypowiedzenia za bezskuteczne, a jeżeli umowa uległa już rozwiązaniu, przywrócenia do pracy na poprzednich warunkach albo odszkodowania; sąd orzeka stosownie do żądania pracownika.", zrodla: ["kp-45"] },
    { q: "Co jeśli spóźnię się bez swojej winy?", a: "Sąd pracy na wniosek pracownika może przywrócić uchybiony termin; wniosek wnosi się w ciągu 7 dni od dnia ustania przyczyny uchybienia i należy uprawdopodobnić okoliczności.", zrodla: ["kp-265"] },
  ],
  zrodla: ["kp-44", "kp-45", "kp-264", "kp-265", "kc-111", "kc-115", "kpc-126", "kpc-128", "kpc-165", "kpc-461", "uksc-35", "uksc-96"],
};
