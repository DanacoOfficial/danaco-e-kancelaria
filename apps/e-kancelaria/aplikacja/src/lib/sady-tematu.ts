// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import migawka from "@/data/tresci-miejskie/sady-lokalne.json";

// Sądy i wydziały dla stron miasto×temat z migawki repozytorium instytucji (tools/e-kancelaria/skrypty/sady-lokalne.py).
// Każdy temat wskazuje inny szczebel i inne wydziały, więc ta sekcja jest różna dla każdej pary miasto×temat.

type Wydzial = { numer: string; nazwa: string };
type Sad = {
  id: number;
  nazwa: string;
  adres: string;
  telefon: string | null;
  www: string | null;
  nadrzedny: number | null;
  wydzialy: Wydzial[];
  dzielnice?: string[];
  komornicy?: number | null;
};
type SadyMiasta = { rejonowe: Sad[]; okregowe: Sad[]; apelacyjny: Sad | null };

/** Sądy apelacyjne, okręgowe i rejonowe wg slugów miast (wykaz sądów na stronie Legal Atlas). */
export const MIASTA = migawka.miasta as Record<string, SadyMiasta>;
export const ZRODLO_SADOW = migawka.zrodlo;
export const POBRANO_SADY = migawka.pobrano;

type Rola = "rodzinny" | "pracy" | "cywilny" | "odwolawczy" | "rodzinny-odwolawczy";

export function rolaWydzialu(nazwa: string): Rola | null {
  const n = nazwa.trim();
  if (/Odwoławcz/i.test(n)) return /Rodzinn/i.test(n) ? "rodzinny-odwolawczy" : /Cywiln/i.test(n) ? "odwolawczy" : null;
  if (/Rodzinn/i.test(n)) return "rodzinny";
  if (/Pracy/i.test(n)) return "pracy";
  if (/^Wydział Cywilny$/i.test(n)) return "cywilny";
  return null;
}

type Temat = {
  czynnosc: string;
  szczebel: "rejonowe" | "okregowe";
  role: Rola[];
  /** Pokaż tylko sądy, które mają wydział danej roli (sprawy pracownicze są skupione w części sądów). */
  tylkoZWydzialem?: boolean;
  podstawa: string;
  uwaga?: string;
  komornicy?: boolean;
  odwolanieRole: Rola[];
};

const TEMATY: Record<string, Temat> = {
  rozwod: {
    czynnosc: "pozew o rozwód",
    szczebel: "okregowe",
    role: ["rodzinny"],
    podstawa:
      "Sprawy o rozwód rozpoznaje sąd okręgowy. Wyłącznie właściwy jest sąd, w którego okręgu małżonkowie mieli ostatnie miejsce zamieszkania, jeżeli choć jedno z nich w tym okręgu nadal ma miejsce zamieszkania lub zwykłego pobytu; gdy tej podstawy brak — sąd miejsca zamieszkania strony pozwanej, a gdy i tej nie ma — sąd miejsca zamieszkania powoda (art. 41 KPC).",
    odwolanieRole: ["odwolawczy"],
  },
  alimenty: {
    czynnosc: "pozew o alimenty",
    szczebel: "rejonowe",
    role: ["rodzinny"],
    podstawa:
      "Pozew o alimenty można wytoczyć według miejsca zamieszkania osoby uprawnionej, najczęściej dziecka (art. 32 KPC), albo według miejsca zamieszkania pozwanego (art. 27 § 1 KPC). Sprawy alimentacyjne prowadzą wydziały rodzinne sądów rejonowych.",
    odwolanieRole: ["rodzinny-odwolawczy", "odwolawczy"],
  },
  "prawo-pracy": {
    czynnosc: "pozew do sądu pracy",
    szczebel: "rejonowe",
    role: ["pracy"],
    tylkoZWydzialem: true,
    podstawa:
      "Powództwo w sprawie z zakresu prawa pracy można wytoczyć przed sąd ogólnie właściwy dla pozwanego pracodawcy albo przed sąd, w którego obszarze właściwości praca jest, była lub miała być wykonywana (art. 461 § 1 KPC). Sprawy o uznanie wypowiedzenia za bezskuteczne, o przywrócenie do pracy, o odszkodowanie za wadliwe wypowiedzenie lub rozwiązanie umowy, o ustalenie istnienia stosunku pracy, o kary porządkowe i o świadectwo pracy należą do sądu rejonowego bez względu na wartość przedmiotu sporu (art. 461 § 1¹ KPC).",
    uwaga:
      "Nie każdy sąd rejonowy ma własny wydział pracy — sprawy pracownicze z obszaru kilku sądów bywają skupione w jednym wydziale. Przed złożeniem pozwu sprawdź właściwość dla adresu pracodawcy albo miejsca pracy.",
    odwolanieRole: ["pracy"],
  },
  spadki: {
    czynnosc: "wniosek o stwierdzenie nabycia spadku",
    szczebel: "rejonowe",
    role: ["cywilny"],
    podstawa:
      "Sądem spadku jest sąd ostatniego miejsca zwykłego pobytu spadkodawcy (art. 628 KPC). Wniosek o stwierdzenie nabycia spadku rozpoznaje sąd rejonowy w postępowaniu nieprocesowym; w mieście podzielonym między kilka sądów rozstrzyga dzielnica, w której spadkodawca ostatnio mieszkał.",
    odwolanieRole: ["odwolawczy"],
  },
  "nakaz-zaplaty": {
    czynnosc: "sprzeciw od nakazu zapłaty",
    szczebel: "rejonowe",
    role: ["cywilny"],
    podstawa:
      "Sprzeciw od nakazu zapłaty wnosi się do sądu, który wydał nakaz (art. 480³ § 1 KPC); w postępowaniu upominawczym termin wynosi dwa tygodnie od doręczenia nakazu w kraju (art. 480² § 2 pkt 1 KPC). O tym, dokąd trafia sprzeciw, rozstrzyga więc nagłówek nakazu — sąd, wydział i sygnatura — a nie miejsce zamieszkania. Nakazy z elektronicznego postępowania upominawczego wydaje Sąd Rejonowy Lublin-Zachód w Lublinie (VI Wydział Cywilny) i do niego kieruje się sprzeciw od takiego nakazu.",
    komornicy: true,
    odwolanieRole: ["odwolawczy"],
  },
  windykacja: {
    czynnosc: "pozew o zapłatę",
    szczebel: "rejonowe",
    role: ["cywilny"],
    podstawa:
      "Powództwo wytacza się przed sąd, w którego okręgu pozwany ma miejsce zamieszkania (art. 27 § 1 KPC), a przeciwko firmie — przed sąd jej siedziby (art. 30 KPC). Powództwo o wykonanie umowy można także wytoczyć przed sąd miejsca jej wykonania (art. 34 KPC). Sprawy o zapłatę rozpoznaje sąd rejonowy, a powyżej progu wartości przedmiotu sporu z art. 17 pkt 4 KPC — sąd okręgowy.",
    komornicy: true,
    odwolanieRole: ["odwolawczy"],
  },
  "pisma-procesowe": {
    czynnosc: "pismo procesowe",
    szczebel: "rejonowe",
    role: ["cywilny"],
    podstawa:
      "Pismo w toczącej się sprawie wnosi się do sądu, który ją prowadzi, z sygnaturą akt w nagłówku. Nową sprawę cywilną rozpoczyna się co do zasady w sądzie rejonowym; sąd okręgowy rozpoznaje w pierwszej instancji sprawy wymienione w art. 17 KPC, między innymi o rozwód i o prawa majątkowe o wyższej wartości przedmiotu sporu.",
    odwolanieRole: ["odwolawczy"],
  },
};

export type WpisSadu = {
  nazwa: string;
  sciezka: string;
  wydzialy: string[];
  adres: string;
  telefon: string | null;
  www: string | null;
  dzielnice: string[];
  komornicy: number | null;
};

export type SadyTematu = {
  naglowek: string;
  podstawa: string;
  uwaga: string | null;
  sady: WpisSadu[];
  odwolanie: string | null;
  komornicy: boolean;
};

const nazwaWydzialu = (w: Wydzial) => `${w.numer ? `${w.numer} ` : ""}${w.nazwa}`;

function wpis(s: Sad, role: Rola[]): WpisSadu {
  return {
    nazwa: s.nazwa,
    sciezka: `/instytucje/jednostka/${s.id}`,
    wydzialy: s.wydzialy.filter((w) => role.includes(rolaWydzialu(w.nazwa) as Rola)).map(nazwaWydzialu),
    adres: s.adres,
    telefon: s.telefon,
    www: s.www,
    dzielnice: s.dzielnice ?? [],
    komornicy: s.komornicy ?? null,
  };
}

function zdanieOdwolania(m: SadyMiasta, temat: Temat, sady: Sad[]): string | null {
  if (temat.szczebel === "okregowe") {
    return m.apelacyjny ? `Apelację od wyroku sądu okręgowego rozpoznaje ${m.apelacyjny.nazwa}.` : null;
  }
  const ids = new Set(sady.map((s) => s.nadrzedny));
  const okregowe = m.okregowe.filter((s) => ids.has(s.id));
  const lista = (okregowe.length ? okregowe : m.okregowe).map((s) => {
    const wydzialy = temat.odwolanieRole
      .map((r) => s.wydzialy.filter((w) => rolaWydzialu(w.nazwa) === r).map(nazwaWydzialu))
      .find((l) => l.length > 0);
    return wydzialy ? `${s.nazwa} (${wydzialy.join(", ")})` : s.nazwa;
  });
  if (!lista.length) return null;
  return `Apelację od wyroku sądu rejonowego rozpoznaje ${lista.join(" albo ")}${lista.length > 1 ? " — zależnie od tego, któremu okręgowi podlega sąd rejonowy" : ""}.`;
}

/** Sekcja „Gdzie złożyć …” dla pary temat×miasto albo null, gdy brak danych. */
export function sadyTematu(tematSlug: string, miastoSlug: string, miastoMiejscownik: string): SadyTematu | null {
  const temat = TEMATY[tematSlug];
  const m = MIASTA[miastoSlug];
  if (!temat || !m) return null;
  const wszystkie = m[temat.szczebel];
  const zWydzialem = wszystkie.filter((s) => s.wydzialy.some((w) => temat.role.includes(rolaWydzialu(w.nazwa) as Rola)));
  const wybrane = temat.tylkoZWydzialem && zWydzialem.length ? zWydzialem : wszystkie;
  if (!wybrane.length) return null;
  return {
    naglowek: `Gdzie złożyć ${temat.czynnosc} ${miastoMiejscownik}`,
    podstawa: temat.podstawa,
    uwaga: temat.uwaga ?? null,
    sady: wybrane.map((s) => wpis(s, temat.role)),
    odwolanie: zdanieOdwolania(m, temat, wybrane),
    komornicy: Boolean(temat.komornicy),
  };
}

/** Odpowiedź na pytanie „Który sąd … prowadzi sprawy …” z tej samej migawki. */
export function odpowiedzOSadzie(s: SadyTematu): string {
  const opis = (w: WpisSadu) =>
    `${w.nazwa}${w.wydzialy.length ? ` (${w.wydzialy.join(", ")})` : ""}, ${w.adres}`;
  if (s.sady.length === 1) return `${opis(s.sady[0])}.`;
  const zDzielnicami = s.sady.map((w) => (w.dzielnice.length ? `${opis(w)} — ${w.dzielnice.join(", ")}` : opis(w)));
  return `Właściwość zależy od dzielnicy albo adresu: ${zDzielnicami.join("; ")}.`;
}

/** Sąd do karty w kolumnie bocznej: pierwszy z sekcji, adres rozdzielony na ulicę i kod z miejscowością. */
export function kartaSadu(s: SadyTematu): { name: string; address: string; postalCode: string; phone?: string; website?: string } {
  const w = s.sady[0];
  const podzial = w.adres.match(/^(.*),\s*(\d{2}-\d{3}.*)$/);
  return {
    name: w.nazwa,
    address: podzial ? podzial[1] : w.adres,
    postalCode: podzial ? podzial[2] : "",
    phone: w.telefon ?? undefined,
    website: w.www ?? undefined,
  };
}
