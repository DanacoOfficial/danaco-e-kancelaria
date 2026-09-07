// Strefa przepisów — jawna lista aktów i artykułów wpuszczonych do indeksu.
// Rozszerzać wyłącznie po pomiarze (bramka indeksacji), partiami, nie zapytaniem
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
    artykuly: ["126", "187", "232", "339", "455", "480", "491", "499", "505", "758", "777", "840"],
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
