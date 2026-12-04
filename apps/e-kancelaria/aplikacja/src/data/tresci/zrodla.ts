// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Rejestr źródeł prawnych poradników i wzorów pism (decyzja właściciela § 3 pkt 4, R11).
 *
 * Każdy przepis, termin, opłata i wymóg formalny podany w `wzory.ts` i `sprawy.ts` odsyła tu do jednostki, którą 12.10.2026
 * odczytano w bazie danaco-lex (most przepisów 127.0.0.1:3200, trasa `artykul`): z obowiązującym tekstem jednolitym,
 * początkiem obowiązywania i stabilnym identyfikatorem bazy. Czego nie dało się potwierdzić w bazie, nie ma w treści.
 *
 * `numer` to oznaczenie jednostki w zapisie używanym w treściach (indeksy górne jak w ustawie); test
 * `rejestr-zrodel.test.ts` pilnuje, że każdy „art. N” w treści strony występuje w jej źródłach.
 */

export type AktSkrot = "KPC" | "KC" | "KRO" | "KP" | "UKSC" | "UPK";

export interface ZrodloLex {
  akt: AktSkrot;
  /** Numer jednostki w zapisie z treści, np. „480²”. */
  numer: string;
  /** Co potwierdza ta jednostka (na potrzeby kontroli redakcyjnej, nie do wyświetlania). */
  potwierdza: string;
  /** Stabilny identyfikator bazy danaco-lex. */
  idLex: string;
  /** Początek obowiązywania obecnego brzmienia wg bazy (RRRR-MM-DD). */
  obowiazujeOd: string;
  /** Data odczytu w bazie (RRRR-MM-DD). */
  sprawdzono: string;
}

const DATA = "2026-10-12";
const z = (akt: AktSkrot, numer: string, potwierdza: string, idLex: string, obowiazujeOd: string): ZrodloLex => ({
  akt, numer, potwierdza, idLex, obowiazujeOd, sprawdzono: DATA,
});

export const NAZWY_AKTOW: Record<AktSkrot, string> = {
  KPC: "Kodeks postępowania cywilnego",
  KC: "Kodeks cywilny",
  KRO: "Kodeks rodzinny i opiekuńczy",
  KP: "Kodeks pracy",
  UKSC: "ustawa o kosztach sądowych w sprawach cywilnych",
  UPK: "ustawa o prawach konsumenta",
};

export const ZRODLA: Record<string, ZrodloLex> = {
  // Kodeks postępowania cywilnego
  "kpc-16": z("KPC", "16", "sądy rejonowe rozpoznają wszystkie sprawy poza zastrzeżonymi dla okręgowych", "[DanacoLex nr 0170788450]", "2024-10-10"),
  "kpc-17": z("KPC", "17", "katalog spraw sądów okręgowych (pkt 1: prawa niemajątkowe; pkt 4: bez spraw o alimenty)", "[DanacoLex nr 0170788462]", "2026-03-27"),
  "kpc-27": z("KPC", "27", "właściwość ogólna: sąd miejsca zamieszkania pozwanego", "[DanacoLex nr 0170727955]", "2016-10-31"),
  "kpc-32": z("KPC", "32", "pozew o alimenty także według miejsca zamieszkania uprawnionego", "[DanacoLex nr 0170895678]", "2021-09-17"),
  "kpc-41": z("KPC", "41", "wyłączna właściwość miejscowa w sprawach ze stosunku małżeństwa", "[DanacoLex nr 0170896020]", "2013-12-17"),
  "kpc-126": z("KPC", "126", "elementy pisma procesowego, pierwsze pismo, sygnatura w dalszych pismach, załączniki", "[DanacoLex nr 0170788394]", "2026-03-27"),
  "kpc-128": z("KPC", "128", "odpisy pisma i załączników dla uczestniczących w sprawie", "[DanacoLex nr 0170788398]", "2026-03-27"),
  "kpc-130": z("KPC", "130", "braki formalne i brak opłaty: wezwanie z tygodniowym terminem, zwrot pisma", "[DanacoLex nr 0170788402]", "2026-03-27"),
  "kpc-139": z("KPC", "139", "doręczenie zastępcze (awizo), uznanie nakazu za doręczony", "[DanacoLex nr 0170788420]", "2026-03-27"),
  "kpc-165": z("KPC", "165", "terminy według prawa cywilnego; nadanie w placówce operatora wyznaczonego równoznaczne z wniesieniem", "[DanacoLex nr 0170788457]", "2026-03-27"),
  "kpc-168": z("KPC", "168", "przywrócenie terminu na wniosek, gdy uchybienie nastąpiło bez winy strony", "[DanacoLex nr 0170788460]", "2023-07-07"),
  "kpc-169": z("KPC", "169", "wniosek o przywrócenie terminu: tydzień od ustania przyczyny, uprawdopodobnienie, jednoczesna czynność", "[DanacoLex nr 0170788461]", "2020-08-07"),
  "kpc-187": z("KPC", "187", "elementy pozwu, w tym informacja o próbie mediacji", "[DanacoLex nr 0170788502]", "2026-03-27"),
  "kpc-480-1": z("KPC", "480¹", "nakaz zapłaty w sprawach o roszczenia pieniężne", "[DanacoLex nr 0171628873]", "2026-03-27"),
  "kpc-480-2": z("KPC", "480²", "treść nakazu, terminy na środek zaskarżenia, pouczenie, skutki niezaskarżenia", "[DanacoLex nr 0171628874]", "2026-03-27"),
  "kpc-480-3": z("KPC", "480³", "środek zaskarżenia nakazu: sąd, treść, zarzuty przed wdaniem się w spór, odrzucenie", "[DanacoLex nr 0171628875]", "2026-03-27"),
  "kpc-485": z("KPC", "485", "przesłanki nakazu zapłaty w postępowaniu nakazowym (dokumenty, weksel, czek)", "[DanacoLex nr 0171628882]", "2026-03-27"),
  "kpc-493": z("KPC", "493", "zarzuty od nakazu zapłaty w postępowaniu nakazowym i ich treść", "[DanacoLex nr 0171628893]", "2026-03-27"),
  "kpc-505": z("KPC", "505", "sprzeciw od nakazu zapłaty i utrata mocy nakazu w zaskarżonej części", "[DanacoLex nr 0171628910]", "2026-03-27"),
  "kpc-511": z("KPC", "511", "wniosek o wszczęcie postępowania nieprocesowego jak pozew", "[DanacoLex nr 0171628975]", "2026-03-27"),
  "kpc-628": z("KPC", "628", "sąd spadku: ostatnie miejsce zwykłego pobytu spadkodawcy", "[DanacoLex nr 0170976052]", "2020-08-07"),
  "kpc-640": z("KPC", "640", "oświadczenie o przyjęciu lub odrzuceniu spadku: notariusz albo sąd rejonowy miejsca zamieszkania składającego", "[DanacoLex nr 0170976122]", "2024-10-10"),
  "kpc-669": z("KPC", "669", "rozprawa i wezwanie osób mogących być spadkobiercami", "[DanacoLex nr 0170799525]", "2024-10-10"),
  "kpc-670": z("KPC", "670", "sąd z urzędu bada spadkobierców i testament", "[DanacoLex nr 0170799531]", "2024-10-10"),
  "kpc-677": z("KPC", "677", "treść postanowienia o stwierdzeniu nabycia spadku (dane spadkodawcy i spadkobierców)", "[DanacoLex nr 0170799545]", "2026-03-27"),
  "kpc-776": z("KPC", "776", "podstawą egzekucji jest tytuł wykonawczy", "[DanacoLex nr 0170799972]", "2018-06-14"),
  "kpc-777": z("KPC", "777", "katalog tytułów egzekucyjnych", "[DanacoLex nr 0170799974]", "2026-03-27"),
  "kpc-767": z("KPC", "767", "skarga na czynność komornika: wymogi, termin tygodniowy, wnosi się do komornika", "[DanacoLex nr 0170799951]", "2026-03-27"),
  "kpc-328": z("KPC", "328", "wniosek o doręczenie wyroku z uzasadnieniem w terminie tygodnia", "[DanacoLex nr 0170895700]", "2020-08-07"),
  "kpc-369": z("KPC", "369", "apelacja: dwa tygodnie od doręczenia wyroku z uzasadnieniem", "[DanacoLex nr 0170895806]", "2026-03-27"),

  // Kodeks cywilny
  "kc-6": z("KC", "6", "ciężar udowodnienia faktu", "[DanacoLex nr 0171027769]", "2013-12-17"),
  "kc-111": z("KC", "111", "termin w dniach i dzień zdarzenia", "[DanacoLex nr 0171113239]", "2026-05-27"),
  "kc-112": z("KC", "112", "termin w tygodniach kończy się dniem o tej samej nazwie", "[DanacoLex nr 0171113241]", "2018-05-10"),
  "kc-115": z("KC", "115", "koniec terminu w sobotę lub dzień wolny: następny dzień roboczy", "[DanacoLex nr 0171113247]", "2017-02-09"),
  "kc-117": z("KC", "117", "przedawnienie roszczeń majątkowych; skutki wobec konsumenta", "[DanacoLex nr 0171113251]", "2026-05-27"),
  "kc-118": z("KC", "118", "terminy przedawnienia: 6 lat, 3 lata, koniec roku kalendarzowego", "[DanacoLex nr 0171113255]", "2026-05-27"),
  "kc-123": z("KC", "123", "przerwanie biegu przedawnienia, w tym przez uznanie roszczenia", "[DanacoLex nr 0171113267]", "2023-08-02"),
  "kc-384": z("KC", "384", "wzorzec umowy (regulamin) wiąże, jeśli doręczony przed zawarciem umowy; konsument", "[DanacoLex nr 0170719614]", "2018-05-10"),
  "kc-483": z("KC", "483", "kara umowna za niewykonanie zobowiązania niepieniężnego", "[DanacoLex nr 0171027462]", "2023-08-02"),
  "kc-484": z("KC", "484", "kara umowna: zmniejszenie, gdy rażąco wygórowana", "[DanacoLex nr 0171027464]", "2017-02-09"),
  "kc-922": z("KC", "922", "co wchodzi w skład spadku, długi spadkowe", "[DanacoLex nr 0170762364]", "2026-05-27"),
  "kc-925": z("KC", "925", "nabycie spadku z chwilą otwarcia spadku", "[DanacoLex nr 0170762367]", "2023-08-02"),
  "kc-931": z("KC", "931", "pierwsza kolejność dziedziczenia ustawowego: dzieci i małżonek", "[DanacoLex nr 0170762374]", "2026-05-27"),
  "kc-1007": z("KC", "1007", "zachowek: przedawnienie 5 lat od ogłoszenia testamentu albo od otwarcia spadku", "[DanacoLex nr 0171113015]", "2026-05-27"),
  "kc-1012": z("KC", "1012", "przyjęcie proste, z dobrodziejstwem inwentarza albo odrzucenie", "[DanacoLex nr 0171113027]", "2017-02-09"),
  "kc-1015": z("KC", "1015", "sześć miesięcy; wniosek do sądu wystarcza; brak oświadczenia = dobrodziejstwo inwentarza", "[DanacoLex nr 0171113033]", "2026-05-27"),
  "kc-1018": z("KC", "1018", "forma oświadczenia: przed sądem lub notariuszem; bez warunku; nieodwołalne", "[DanacoLex nr 0171113039]", "2026-05-27"),
  "kc-1020": z("KC", "1020", "skutek odrzucenia: jakby spadkobierca nie dożył otwarcia spadku", "[DanacoLex nr 0171113045]", "2017-02-09"),
  "kc-1030": z("KC", "1030", "do chwili przyjęcia spadku odpowiedzialność tylko ze spadku, od przyjęcia z całego majątku", "[DanacoLex nr 0171113069]", "2013-12-17"),
  "kc-1031": z("KC", "1031", "odpowiedzialność za długi: przyjęcie proste bez ograniczenia, z dobrodziejstwem inwentarza do wartości stanu czynnego z wykazu lub spisu inwentarza", "[DanacoLex nr 0171113071]", "2018-05-10"),
  "kc-1025": z("KC", "1025", "stwierdzenie nabycia spadku przez sąd albo akt poświadczenia dziedziczenia", "[DanacoLex nr 0171113055]", "2025-07-25"),

  // Kodeks rodzinny i opiekuńczy
  "kro-56": z("KRO", "56", "przesłanki rozwodu", "[DanacoLex nr 0170740223]", "2015-11-06"),
  "kro-57": z("KRO", "57", "orzekanie o winie albo zaniechanie na zgodne żądanie małżonków", "[DanacoLex nr 0170740224]", "2017-03-09"),
  "kro-58": z("KRO", "58", "rozstrzygnięcia o dzieciach w wyroku rozwodowym", "[DanacoLex nr 0170740225]", "2026-02-20"),
  "kro-101": z("KRO", "101", "zarząd majątkiem dziecka: zezwolenie sądu na czynności przekraczające zwykły zarząd; odrzucenie spadku w imieniu dziecka (§ 3, § 4)", "[DanacoLex nr 0170795955]", "2026-02-20"),
  "kro-133": z("KRO", "133", "obowiązek alimentacyjny rodziców wobec dziecka", "[DanacoLex nr 0170740028]", "2026-02-20"),
  "kro-135": z("KRO", "135", "zakres alimentów: usprawiedliwione potrzeby i możliwości zobowiązanego", "[DanacoLex nr 0170740032]", "2026-02-20"),
  "kro-138": z("KRO", "138", "zmiana orzeczenia alimentacyjnego przy zmianie stosunków", "[DanacoLex nr 0170740038]", "2017-03-09"),

  // Kodeks pracy
  "kp-44": z("KP", "44", "pracownik może wnieść odwołanie od wypowiedzenia do sądu pracy", "[DanacoLex nr 0170866900]", "2014-09-17"),
  "kp-45": z("KP", "45", "roszczenia po nieuzasadnionym wypowiedzeniu: bezskuteczność, przywrócenie do pracy, odszkodowanie", "[DanacoLex nr 0170866902]", "2025-02-14"),
  "kp-264": z("KP", "264", "odwołanie od wypowiedzenia: 21 dni od doręczenia pisma wypowiadającego umowę", "[DanacoLex nr 0170861032]", "2023-06-16"),
  "kp-265": z("KP", "265", "przywrócenie terminu przez pracownika: wniosek w ciągu 7 dni od ustania przyczyny", "[DanacoLex nr 0170861034]", "2025-02-14"),
  "kpc-461": z("KPC", "461", "właściwość miejscowa w sprawach z zakresu prawa pracy i właściwość sądów rejonowych", "[DanacoLex nr 0170896188]", "2026-03-27"),
  "uksc-35": z("UKSC", "35", "opłaty w sprawach z zakresu prawa pracy; opłata od apelacji powyżej 50 000 zł w części ponad tę kwotę", "[DanacoLex nr 0171643706]", "2025-09-01"),

  // Ustawa o kosztach sądowych w sprawach cywilnych
  "uksc-19": z("UKSC", "19", "opłata od zarzutów: trzy czwarte, konsument do 750 zł", "[DanacoLex nr 0171643678]", "2025-09-01"),
  "uksc-26": z("UKSC", "26", "opłata stała 600 zł od pozwu o rozwód", "[DanacoLex nr 0171643690]", "2025-09-01"),
  "uksc-102": z("UKSC", "102", "zwolnienia od kosztów sądowych może się domagać osoba fizyczna po złożeniu oświadczenia o sytuacji", "[DanacoLex nr 0171643607]", "2025-09-01"),
  "uksc-49": z("UKSC", "49", "opłata stała 100 zł od wniosku o stwierdzenie nabycia spadku i o odebranie oświadczenia", "[DanacoLex nr 0171643722]", "2021-11-17"),
  "uksc-96": z("UKSC", "96", "strona dochodząca alimentów i pozwana w sprawie o obniżenie alimentów bez obowiązku kosztów", "[DanacoLex nr 0171643791]", "2025-09-01"),

  // Ustawa o prawach konsumenta
  "upk-27": z("UPK", "27", "odstąpienie od umowy na odległość w 14 dni", "[DanacoLex nr 0171323851]", "2024-11-27"),
};

export const TEKST_STANU = "stan prawny wg bazy danaco-lex z 12.10.2026";

/** Skrót zapisu źródła do podpisu pod treścią: „art. 480² KPC”. */
export const etykietaZrodla = (id: string): string => {
  const s = ZRODLA[id];
  if (!s) throw new Error(`data/tresci/zrodla.ts: brak źródła „${id}”`);
  return `art. ${s.numer} ${s.akt}`;
};

/**
 * Ustalenia redakcyjne właściciela-prawnika, których nie potwierdza jednostka z bazy danaco-lex w rejestrze powyżej.
 * Treść podaje się wyłącznie w zakresie wskazanym w ustaleniu; test `rejestr-zrodel.test.ts` pilnuje, że wzór i poradniki go nie rozszerzają.
 */
export const USTALENIA_REDAKCYJNE = {
  epuSprzeciwBezOplaty: {
    zrodlo: "ustalenie redakcyjne właściciela, 12.10.2026",
    tresc: "Sprzeciw od nakazu zapłaty w elektronicznym postępowaniu upominawczym (e-Sąd, EPU) nie podlega opłacie; opłatę ponosi się za wniesienie pozwu elektronicznego.",
    nieDotyczy: "sprzeciwu w postępowaniu upominawczym przed sądem w trybie tradycyjnym oraz zarzutów od nakazu zapłaty w postępowaniu nakazowym",
  },
} as const;
