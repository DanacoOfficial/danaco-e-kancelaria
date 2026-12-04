// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Strefa przepisów — jawna lista aktów i artykułów wpuszczonych do indeksu.
// Rozszerzać wyłącznie po pomiarze (kontrola indeksacji), partiami, nie zapytaniem
// do bazy. Każdy wpis staje się indeksowaną stroną; wszystko poza listą jest noindex.

export type AktPrzepisow = {
  skrot: string;
  slug: string;
  nazwa: string;
  /**
   * Forma dopelniacza — „art. 56 Kodeksu rodzinnego i opiekunczego”.
   * Mianownik podstawiony w to miejsce daje „art. 56 Kodeks rodzinny”, co jest
   * bledem, a nie skrotem myslowym.
   */
  nazwaDopelniacz: string;
  wprowadzenie: string;
  artykuly: string[];
};

export const AKTY_PRZEPISOW: AktPrzepisow[] = [
  {
    skrot: "KC", slug: "kodeks-cywilny", nazwa: "Kodeks cywilny", nazwaDopelniacz: "Kodeksu cywilnego",
    wprowadzenie: "Kodeks cywilny reguluje stosunki majątkowe i niektóre osobiste między osobami fizycznymi i prawnymi. Zawiera podstawy odpowiedzialności odszkodowawczej, prawa umów, prawa rzeczowego i spadkowego.",
    artykuly: ["5", "6", "60", "65", "118", "123", "124", "353", "354", "384", "385", "405", "415", "471", "509", "535", "647", "659", "710", "888", "922", "991"],
  },
  {
    skrot: "KPC", slug: "kodeks-postepowania-cywilnego", nazwa: "Kodeks postępowania cywilnego", nazwaDopelniacz: "Kodeksu postępowania cywilnego",
    wprowadzenie: "Kodeks postępowania cywilnego określa tryb dochodzenia roszczeń przed sądem w sprawach cywilnych, rodzinnych i gospodarczych — od pozwu, przez postępowanie dowodowe, po środki zaskarżenia i egzekucję.",
    // Art. 480 i 491 są uchylone (sama adnotacja „uchylony”); termin na sprzeciw jest w art. 480² (07.10.2026).
    artykuly: ["126", "187", "232", "339", "455", "480(2)", "499", "505", "758", "777", "840"],
  },
  {
    skrot: "KK", slug: "kodeks-karny", nazwa: "Kodeks karny", nazwaDopelniacz: "Kodeksu karnego",
    wprowadzenie: "Kodeks karny zawiera katalog przestępstw i zasady odpowiedzialności karnej. Określa znamiona czynów zabronionych oraz granice i rodzaje kar.",
    artykuly: ["1", "9", "115", "148", "156", "157", "190", "207", "278", "286"],
  },
  {
    skrot: "KP", slug: "kodeks-pracy", nazwa: "Kodeks pracy", nazwaDopelniacz: "Kodeksu pracy",
    wprowadzenie: "Kodeks pracy reguluje prawa i obowiązki stron stosunku pracy — zawarcie i rozwiązanie umowy, wynagrodzenie, czas pracy oraz ochronę pracownika przed nieuzasadnionym wypowiedzeniem.",
    artykuly: ["30", "36", "45", "52", "55", "94", "151", "183a", "264"],
  },
  {
    skrot: "KRO", slug: "kodeks-rodzinny-i-opiekunczy", nazwa: "Kodeks rodzinny i opiekuńczy", nazwaDopelniacz: "Kodeksu rodzinnego i opiekuńczego",
    wprowadzenie: "Kodeks rodzinny i opiekuńczy reguluje małżeństwo, stosunki między rodzicami a dziećmi, obowiązek alimentacyjny oraz opiekę i kuratelę.",
    artykuly: ["23", "27", "56", "58", "133", "135", "138"],
  },
  {
    skrot: "KPA", slug: "kodeks-postepowania-administracyjnego", nazwa: "Kodeks postępowania administracyjnego", nazwaDopelniacz: "Kodeksu postępowania administracyjnego",
    wprowadzenie: "Kodeks postępowania administracyjnego określa tryb załatwiania spraw przez organy administracji publicznej — wszczęcie postępowania, decyzje, odwołania i terminy.",
    artykuly: ["7", "10", "35", "104", "127", "129"],
  },
];

export function znajdzAkt(slug: string): AktPrzepisow | undefined {
  return AKTY_PRZEPISOW.find((a) => a.slug === slug);
}

export function czyArtykulIndeksowany(slug: string, numer: string): boolean {
  const akt = znajdzAkt(slug);
  return !!akt && akt.artykuly.includes(numer);
}

const NUMERY_Z_INDEKSEM: Record<string, string> = { "kodeks-pracy/183a": "18³ᵃ" };

/** Numer z listy jawnej („480(2)”) w postaci do wyświetlenia („480²”). */
export function numerCzytelny(numer: string, slugAktu?: string): string {
  const zIndeksem = slugAktu ? NUMERY_Z_INDEKSEM[`${slugAktu}/${numer}`] : undefined;
  if (zIndeksem) return zIndeksem;
  return jednostkaCzytelnie(numer, numer.includes("(") ? numer.replace(/\((\w+)\)/g, "^$1") : null);
}

/** Adres strony artykułu z listy jawnej. */
export function adresArtykulu(slugAktu: string, numer: string): string {
  return `/przepisy/${slugAktu}/${segmentJednostki(numer)}`;
}

// ── Katalog aktów rozpoznawanych przez interfejs ────────────────────────────
// Powyższa lista AKTY_PRZEPISOW to lista indeksacji: co na niej stoi, dostaje
// stronę wpuszczoną do Google i wpis w sitemapie. Katalog poniżej jest szerszy
// i służy do czegoś innego: karta wyniku wyszukiwarki zna jedenaście skrótów
// aktów i buduje z nich odsyłacze. Bez tego katalogu cztery z nich prowadziły
// do 404 (pomiar 05.09.2026: KPK, KSH, ORD, KW). Akty spoza listy indeksacji
// mają stronę czytaną z bazy na żywo, oznaczoną `noindex` i nieobecną w sitemapie.
export type WpisKatalogu = {
  skrot: string;
  /**
   * Oznaczenie aktu przyjmowane przez bazę Danaco LEX. Zwykle równe skrótowi
   * z etykiet, ale nie zawsze: baza zna Ordynację podatkową jako „OP",
   * a zapytanie o „ORD" zwraca `znaleziono: false` (sprawdzone 05.09.2026).
   */
  kluczBazy: string;
  slug: string;
  nazwa: string;
  nazwaDopelniacz: string;
  /** Czy akt ma stronę w indeksie Google i wpis w sitemapie. */
  indeksowany: boolean;
};

export const KATALOG_AKTOW: WpisKatalogu[] = [
  { skrot: "KC", kluczBazy: "KC", slug: "kodeks-cywilny", nazwa: "Kodeks cywilny", nazwaDopelniacz: "Kodeksu cywilnego", indeksowany: true },
  { skrot: "KPC", kluczBazy: "KPC", slug: "kodeks-postepowania-cywilnego", nazwa: "Kodeks postępowania cywilnego", nazwaDopelniacz: "Kodeksu postępowania cywilnego", indeksowany: true },
  { skrot: "KK", kluczBazy: "KK", slug: "kodeks-karny", nazwa: "Kodeks karny", nazwaDopelniacz: "Kodeksu karnego", indeksowany: true },
  { skrot: "KP", kluczBazy: "KP", slug: "kodeks-pracy", nazwa: "Kodeks pracy", nazwaDopelniacz: "Kodeksu pracy", indeksowany: true },
  { skrot: "KRO", kluczBazy: "KRO", slug: "kodeks-rodzinny-i-opiekunczy", nazwa: "Kodeks rodzinny i opiekuńczy", nazwaDopelniacz: "Kodeksu rodzinnego i opiekuńczego", indeksowany: true },
  { skrot: "KPA", kluczBazy: "KPA", slug: "kodeks-postepowania-administracyjnego", nazwa: "Kodeks postępowania administracyjnego", nazwaDopelniacz: "Kodeksu postępowania administracyjnego", indeksowany: true },
  { skrot: "KPK", kluczBazy: "KPK", slug: "kodeks-postepowania-karnego", nazwa: "Kodeks postępowania karnego", nazwaDopelniacz: "Kodeksu postępowania karnego", indeksowany: false },
  { skrot: "KW", kluczBazy: "KW", slug: "kodeks-wykroczen", nazwa: "Kodeks wykroczeń", nazwaDopelniacz: "Kodeksu wykroczeń", indeksowany: false },
  { skrot: "KSH", kluczBazy: "KSH", slug: "kodeks-spolek-handlowych", nazwa: "Kodeks spółek handlowych", nazwaDopelniacz: "Kodeksu spółek handlowych", indeksowany: false },
  { skrot: "ORD", kluczBazy: "OP", slug: "ordynacja-podatkowa", nazwa: "Ordynacja podatkowa", nazwaDopelniacz: "Ordynacji podatkowej", indeksowany: false },
  { skrot: "UKSC", kluczBazy: "UKSC", slug: "ustawa-o-kosztach-sadowych-w-sprawach-cywilnych", nazwa: "Ustawa o kosztach sądowych w sprawach cywilnych", nazwaDopelniacz: "ustawy o kosztach sądowych w sprawach cywilnych", indeksowany: false },
];

export function wpisPoSlugu(slug: string): WpisKatalogu | undefined {
  return KATALOG_AKTOW.find((w) => w.slug === slug);
}

export function wpisPoSkrocie(skrot: string): WpisKatalogu | undefined {
  const s = (skrot || "").toUpperCase();
  return KATALOG_AKTOW.find((w) => w.skrot === s || w.kluczBazy === s);
}

/** Skrót z etykiet interfejsu → oznaczenie aktu, którym woła się bazę. */
export function kluczBazyAktu(skrot: string): string {
  return wpisPoSkrocie(skrot)?.kluczBazy ?? skrot;
}

/** Adres strony aktu; `null`, gdy akt nie ma jeszcze strony w serwisie. */
export function slugAktu(skrot: string): string | null {
  return wpisPoSkrocie(skrot)?.slug ?? null;
}

// ── Numeracja jednostek w adresach ──────────────────────────────────────────
// Baza trzyma numer jednostki dwutorowo: `numer` to postać sklejona („211"),
// `numer_kanon` — kanoniczna z indeksem górnym („21^1"). Obie postacie potrafią
// oznaczać różne przepisy tego samego aktu: w Kodeksie spółek handlowych „211"
// to zarówno art. 21(1), jak i art. 211 (dwa różne przepisy, sprawdzone w bazie
// 05.09.2026). Adres musi więc nieść postać kanoniczną, inaczej odsyłacz trafia
// w niewłaściwy przepis albo w próżnię. Zapis w adresie: daszek → myślnik
// (`art-21-1`), bo daszek w ścieżce URL wymaga kodowania procentowego.
// W numerach jednostek myślnik nie występuje (sprawdzone: 0 wystąpień w 8 262
// jednostkach jedenastu aktów katalogu), więc rozbiór jest jednoznaczny.

/** Numer jednostki → segment adresu (`art-505-37`). */
export function segmentJednostki(numer: string, numerKanon?: string | null): string {
  const zrodlo = numerKanon && numerKanon.includes("^") ? numerKanon : numer;
  const zapis = String(zrodlo)
    .trim()
    .replace(/\^/g, "-")
    .replace(/_/g, "-")
    .replace(/\((\d+)\)/g, "-$1")
    .replace(/\s+/g, "");
  return `art-${zapis.toLowerCase()}`;
}

/** Segment adresu → numer jednostki w postaci przyjmowanej przez bazę. */
export function jednostkaZSegmentu(segment: string): string {
  let surowy: string;
  try {
    surowy = decodeURIComponent(String(segment || "")).trim();
  } catch {
    return "";
  }
  const bezPrzedrostka = surowy.toLowerCase().startsWith("art-") ? surowy.slice(4) : surowy;
  const czlony = bezPrzedrostka.split("-").filter((c) => c.length > 0);
  if (czlony.length === 0) return "";
  if (czlony.length === 1) return czlony[0];
  return czlony[0] + czlony.slice(1).map((c) => `(${c})`).join("");
}

/**
 * Postać do wyświetlenia w tekście: „art. 505³⁷" zamiast „art-505-37".
 * § 7 zlecenia żąda indeksu górnego, a nie zapisu w nawiasie ani numeru
 * sklejonego („50537"). Indeks nieliczbowy zostaje w nawiasie — cyfr górnych
 * dla liter Unicode nie ma kompletu, a zapis w nawiasie jest jednoznaczny.
 */
const CYFRY_GORNE = "⁰¹²³⁴⁵⁶⁷⁸⁹";

export function jednostkaCzytelnie(numer: string, numerKanon?: string | null): string {
  const zrodlo = numerKanon && numerKanon.includes("^") ? numerKanon : numer;
  return String(zrodlo).replace(/\^(\w+)/g, (_, indeks: string) =>
    /^\d+$/.test(indeks)
      ? [...indeks].map((c) => CYFRY_GORNE[Number(c)]).join("")
      : `(${indeks})`,
  );
}

/**
 * Oznaczenie jednostki w postaci czytelnej dla człowieka. Baza podaje je
 * z numerem sklejonym („art. 211 KSH" dla art. 21(1) KSH), a taki zapis nie
 * odróżnia dwóch różnych przepisów tego samego kodeksu. Podmieniamy sam numer
 * na postać kanoniczną, resztę oznaczenia zostawiamy tak, jak przyszła z bazy.
 */
export function oznaczenieCzytelne(
  oznaczenie: string | undefined | null,
  numer: string,
  numerKanon?: string | null,
): string | null {
  if (!oznaczenie) return null;
  if (!numerKanon || !numerKanon.includes("^")) return oznaczenie;
  const czytelny = jednostkaCzytelnie(numer, numerKanon);
  const plaski = String(numerKanon).replace(/\^/g, "");
  const i = oznaczenie.indexOf(plaski);
  if (i < 0) return oznaczenie;
  return oznaczenie.slice(0, i) + czytelny + oznaczenie.slice(i + plaski.length);
}
