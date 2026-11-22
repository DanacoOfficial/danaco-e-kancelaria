// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { BazaArtykulu, OrzeczenieArtykulu, ZrodlaArtykulu } from "@/data/przepisy-zrodla/typ";
import type { PraktykaArtykulu, PytanieArtykulu } from "@/data/przepisy-praktyka/typ";

const MIESIACE = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];

export function dataPolska(iso: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? "");
  if (!m) return "";
  return `${Number(m[3])} ${MIESIACE[Number(m[2]) - 1]} ${m[1]} r.`;
}

export function liczbaPl(n: number): string {
  return n.toLocaleString("pl-PL");
}

export function liczebnik(n: number, formy: [string, string, string]): string {
  const dz = n % 100;
  if (n === 1) return formy[0];
  if (dz >= 12 && dz <= 14) return formy[2];
  const j = n % 10;
  return j >= 2 && j <= 4 ? formy[1] : formy[2];
}

const ORZECZENIE: [string, string, string] = ["orzeczenie", "orzeczenia", "orzeczeń"];
const ORZECZENIE_MIEJSC: [string, string, string] = ["orzeczeniu", "orzeczeniach", "orzeczeniach"];

export function dopelniaczSadu(nazwa: string): string {
  return nazwa
    .replace(/^Sąd Najwyższy/, "Sądu Najwyższego")
    .replace(/^Sąd Apelacyjny/, "Sądu Apelacyjnego")
    .replace(/^Naczelny Sąd Administracyjny/, "Naczelnego Sądu Administracyjnego")
    .replace(/^Wojewódzki Sąd Administracyjny/, "Wojewódzkiego Sądu Administracyjnego");
}

const RODZAJ_NAZWA: Record<string, string> = { wyrok: "Wyrok", uchwała: "Uchwała", postanowienie: "Postanowienie" };

export type KartaOrzeczenia = {
  sygnatura: string;
  naglowek: string;
  teza: string;
  rodzajTezy: string;
  autorytet: string | null;
  uwaga: string | null;
  adres: string;
};

export function kartaOrzeczenia(o: OrzeczenieArtykulu): KartaOrzeczenia {
  const rodzaj = RODZAJ_NAZWA[o.zrodlo.rodzaj] ?? "Orzeczenie";
  const data = o.dataPotwierdzona ? `z ${dataPolska(o.zrodlo.data)}` : `z ${o.zrodlo.data.slice(0, 4)} r.`;
  const czesci: string[] = [];
  if (o.wiodace) {
    czesci.push(
      o.wiodace.orzeczenWLinii
        ? `Orzeczenie wiodące linii orzeczniczej przy tym przepisie — baza grupuje wokół niego ${liczbaPl(o.wiodace.orzeczenWLinii)} ${liczebnik(o.wiodace.orzeczenWLinii, ORZECZENIE)}.`
        : "Orzeczenie wiodące linii orzeczniczej przy tym przepisie.",
    );
  }
  if (o.powolan) czesci.push(`Powołane w ${liczbaPl(o.powolan)} ${liczebnik(o.powolan, ORZECZENIE_MIEJSC)} z bazy.`);
  return {
    sygnatura: o.zrodlo.sygnatura ?? "",
    naglowek: `${rodzaj} ${dopelniaczSadu(o.zrodlo.organ)} ${data}, ${o.zrodlo.sygnatura}`,
    teza: o.tekst,
    rodzajTezy:
      o.tezaRodzaj === "redakcyjna"
        ? "Teza z bazy Danaco LEX (dosłowny początek)."
        : "Teza wyprowadzona z uzasadnienia w bazie Danaco LEX (dosłowny początek); nie jest tezą urzędową sądu.",
    autorytet: czesci.length ? czesci.join(" ") : null,
    uwaga: o.uwaga ?? null,
    adres: o.zrodlo.url,
  };
}

function opisLinii(l: BazaArtykulu["linie"][number]): string {
  const m = /linia wokół (.+?) \((\w+), (\d{4})-(\d{2})-(\d{2})\)/.exec(l.tytul);
  const gdzie = m ? `wokół ${m[1]} (${m[2]}, ${Number(m[5])}.${m[4]}.${m[3]})` : "";
  return `${liczbaPl(l.orzeczen)} ${liczebnik(l.orzeczen, ORZECZENIE)}${gdzie ? ` ${gdzie}` : ""}${l.ugruntowana ? ", linia uznana w bazie za ugruntowaną" : ""}`;
}

export function akapitLiteratury(baza: BazaArtykulu | undefined): string[] {
  if (!baza) return [];
  const wynik: string[] = [];
  if (baza.komentarze.length) {
    const wykaz = baza.komentarze.map((k) => {
      const wyd = [k.publikacja === k.autor ? "" : k.publikacja, k.wydawnictwo, k.rok].filter(Boolean).join(", ");
      return `${k.autor}${wyd ? ` — ${wyd}` : " (baza nie podaje tytułu ani wydawnictwa)"}${k.stanPrawny ? ` (stan prawny na ${k.stanPrawny})` : ""}`;
    });
    wynik.push(
      `W bazie Danaco LEX do tego przepisu przypisano ${baza.komentarze.length} ${liczebnik(baza.komentarze.length, ["komentarz", "komentarze", "komentarzy"])}: ${wykaz.join("; ")}. Treść komentarzy jest dostępna w bazie dla zalogowanych; tutaj podajemy wyłącznie dane bibliograficzne.`,
    );
  }
  if (baza.linie.length) {
    const najwieksza = baza.linie[0];
    wynik.push(
      `Orzecznictwo wokół tego przepisu baza porządkuje w ${baza.liczbaLinii} ${liczebnik(baza.liczbaLinii, ["linii orzeczniczej", "liniach orzeczniczych", "liniach orzeczniczych"])}. Największa obejmuje ${opisLinii(najwieksza)}.`,
    );
  }
  return wynik;
}

export type TrescArtykulu = {
  tytul: string;
  opis: string;
  skutek: string[];
  orzecznictwoWstep: string;
  orzecznictwo: KartaOrzeczenia[];
  orzecznictwoUwaga: string | null;
  literatura: string[];
  pytania: PytanieArtykulu[];
};

export type DaneArtykulu = {
  skrot: string;
  numerCzytelny: string;
  nazwaDopelniacz: string;
  zrodla?: ZrodlaArtykulu;
  praktyka?: PraktykaArtykulu;
  publikator?: string | null;
};

export function tytulArtykulu(d: Pick<DaneArtykulu, "skrot" | "numerCzytelny" | "praktyka">): string {
  const podstawa = `Art. ${d.numerCzytelny} ${d.skrot}`;
  return d.praktyka ? `${podstawa} — ${d.praktyka.temat}` : podstawa;
}

export function opisArtykulu(d: DaneArtykulu): string {
  const k = d.zrodla?.orzecznictwo ?? [];
  const glowa = `Art. ${d.numerCzytelny} ${d.nazwaDopelniacz}${d.praktyka ? ` — ${d.praktyka.temat}` : ""}: brzmienie przepisu`;
  const koniec = "najczęstsze pytania i praktyczne skutki.";
  const pelny = k.length
    ? `${glowa}, ${k.length} ${liczebnik(k.length, ORZECZENIE)} z tezami (m.in. ${k[0].zrodlo.sygnatura}), ${koniec}`
    : `${glowa}, stan prawny z bazy Danaco LEX, ${koniec}`;
  if (pelny.length <= 160) return pelny;
  const krotszy = k.length ? `${glowa}, ${k.length} ${liczebnik(k.length, ORZECZENIE)} z tezami, ${koniec}` : `${glowa}, ${koniec}`;
  return krotszy.length <= 160 ? krotszy : `${glowa}, ${koniec}`.slice(0, 160);
}

function pytanieOBrzmienie(d: DaneArtykulu): PytanieArtykulu | null {
  const b = d.zrodla?.baza;
  if (!b?.obowiazujeOd) return null;
  const czesci = [`Według bazy Danaco LEX obecne brzmienie art. ${d.numerCzytelny} ${d.skrot} obowiązuje od ${dataPolska(b.obowiazujeOd)}`];
  if (b.brzmienHistorycznych && b.brzmienHistorycznych > 1) {
    czesci.push(`a baza przechowuje ${b.brzmienHistorycznych} ${liczebnik(b.brzmienHistorycznych, ["brzmienie", "brzmienia", "brzmień"])} tego przepisu z różnych okresów, więc przepis był zmieniany`);
  } else if (b.brzmienHistorycznych === 1) {
    czesci.push("a baza nie notuje wcześniejszych brzmień tego przepisu");
  }
  const publ = d.publikator ?? b.publikator;
  return {
    q: `Od kiedy obowiązuje obecne brzmienie art. ${d.numerCzytelny} ${d.skrot} i czy przepis był zmieniany?`,
    a: `${czesci.join(", ")}.${publ ? ` Akt jest ogłoszony w ${publ}.` : ""} Przy sprawie dotyczącej zdarzenia sprzed zmiany liczy się brzmienie z dnia zdarzenia, a nie to obowiązujące dziś — dotyczy to także cytowanych tu orzeczeń, które opisują stan prawny z daty wyroku.`,
  };
}

export function zbudujTrescArtykulu(d: DaneArtykulu): TrescArtykulu {
  const zrodla = d.zrodla;
  const karty = (zrodla?.orzecznictwo ?? []).map(kartaOrzeczenia);
  const liczba = zrodla?.baza?.liczbaOrzeczen ?? 0;
  let wstep: string;
  if (karty.length) {
    wstep = `W bazie Danaco LEX do art. ${d.numerCzytelny} ${d.skrot} przypisano ${liczbaPl(liczba)} ${liczebnik(liczba, ORZECZENIE)}. Poniżej ${karty.length === 1 ? "jedno wybrane orzeczenie" : `${karty.length} ${liczebnik(karty.length, ["wybrane orzeczenie", "wybrane orzeczenia", "wybranych orzeczeń"])}`} Sądu Najwyższego lub sądów apelacyjnych i administracyjnych, które mają w bazie zredagowaną tezę; cytat to dosłowny początek tezy, a sygnatury i daty sprawdzono w bazie (stan z ${dataPolska(zrodla?.baza?.pobrano)}).`;
  } else if (liczba > 0) {
    wstep = `W bazie Danaco LEX do art. ${d.numerCzytelny} ${d.skrot} przypisano ${liczbaPl(liczba)} ${liczebnik(liczba, ORZECZENIE)}, ale żadne orzeczenie Sądu Najwyższego ani sądu apelacyjnego nie ma przy tym przepisie tezy, którą można by rzetelnie zacytować. Nie przytaczamy więc orzeczeń na siłę: pełny wykaz znajdziesz w wyszukiwarce orzecznictwa bazy.`;
  } else {
    wstep = `Baza Danaco LEX nie przypisuje do art. ${d.numerCzytelny} ${d.skrot} żadnych orzeczeń, dlatego nie przytaczamy tu orzecznictwa. Wykładnię przepisu można sprawdzić w wyszukiwarce bazy oraz w komentarzach.`;
  }
  const pytania = [...(d.praktyka?.pytania ?? [])];
  const brzmienie = pytanieOBrzmienie(d);
  if (brzmienie) pytania.push(brzmienie);
  return {
    tytul: tytulArtykulu(d),
    opis: opisArtykulu(d),
    skutek: d.praktyka?.skutek ?? [],
    orzecznictwoWstep: wstep,
    orzecznictwo: karty,
    orzecznictwoUwaga: karty.length
      ? "Orzeczenia opisują stan prawny z dnia wyroku, a przepis mógł zostać później zmieniony."
      : null,
    literatura: akapitLiteratury(zrodla?.baza),
    pytania,
  };
}

export function policzSlowaTresci(t: TrescArtykulu): number {
  const teksty = [
    ...t.skutek,
    t.orzecznictwoWstep,
    ...t.orzecznictwo.flatMap((k) => [k.naglowek, k.teza, k.rodzajTezy, k.autorytet ?? "", k.uwaga ?? ""]),
    t.orzecznictwoUwaga ?? "",
    ...t.literatura,
    ...t.pytania.flatMap((p) => [p.q, p.a]),
  ];
  return teksty.join(" ").split(/\s+/).filter(Boolean).length;
}

export function schematFaq(pytania: PytanieArtykulu[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: pytania.map((p) => ({
      "@type": "Question",
      name: p.q,
      acceptedAnswer: { "@type": "Answer", text: p.a },
    })),
  };
}
