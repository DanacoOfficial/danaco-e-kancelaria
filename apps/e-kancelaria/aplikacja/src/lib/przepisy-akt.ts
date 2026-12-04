// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { numerCzytelny, type AktPrzepisow } from "@/data/przepisy";
import { zrodlaArtykulu } from "@/data/przepisy-zrodla";
import { praktykaArtykulu } from "@/data/przepisy-praktyka";
import { PRAKTYKA_AKTOW } from "@/data/przepisy-praktyka/akty";
import type { PytanieArtykulu } from "@/data/przepisy-praktyka/typ";
import { PRZEPISY_TEMATU } from "@/data/przepisy-tematu";
import { topics } from "@/data/topics";
import { dopelniaczSadu, liczbaPl, liczebnik, dataPolska } from "@/lib/przepisy-tresc";

export type PozycjaAktu = {
  numer: string;
  etykieta: string;
  temat: string | null;
  orzeczen: number;
  komentarzy: number;
  przyklad: string | null;
};

export type PodsumowanieAktu = {
  pozycje: PozycjaAktu[];
  sumaOrzeczen: number;
  sumaKomentarzy: number;
  sprawy: { slug: string; nazwa: string; artykuly: string[] }[];
  jakCzytac: string[];
  pytania: PytanieArtykulu[];
  opis: string;
};

const male = (etykieta: string) => etykieta.replace(/^Art\./, "art.");
const ORZECZENIE: [string, string, string] = ["orzeczenie", "orzeczenia", "orzeczeń"];
const KOMENTARZ: [string, string, string] = ["komentarz", "komentarze", "komentarzy"];

export function podsumowanieAktu(akt: AktPrzepisow, nazwaDopelniacz: string): PodsumowanieAktu {
  const pozycje: PozycjaAktu[] = akt.artykuly.map((numer) => {
    const z = zrodlaArtykulu(akt.slug, numer);
    const k = z?.orzecznictwo[0];
    return {
      numer,
      etykieta: `Art. ${numerCzytelny(numer, akt.slug)} ${akt.skrot}`,
      temat: praktykaArtykulu(akt.slug, numer)?.temat ?? null,
      orzeczen: z?.baza?.liczbaOrzeczen ?? 0,
      komentarzy: z?.baza?.komentarze.length ?? 0,
      przyklad: k
        ? `${k.zrodlo.sygnatura}, ${dopelniaczSadu(k.zrodlo.organ)}${k.dataPotwierdzona ? `, ${dataPolska(k.zrodlo.data)}` : ""}`
        : null,
    };
  });
  const sumaOrzeczen = pozycje.reduce((s, p) => s + p.orzeczen, 0);
  const sumaKomentarzy = pozycje.reduce((s, p) => s + p.komentarzy, 0);
  const sprawy = topics
    .map((t) => ({
      slug: t.slug,
      nazwa: t.name,
      artykuly: (PRZEPISY_TEMATU[t.slug] ?? []).filter((p) => p.akt === akt.slug).map((p) => p.numer),
    }))
    .filter((s) => s.artykuly.length > 0);
  const najwiecej = [...pozycje].filter((p) => p.orzeczen > 0).sort((a, b) => b.orzeczen - a.orzeczen).slice(0, 3);
  const praktyka = PRAKTYKA_AKTOW[akt.slug];
  const pytania: PytanieArtykulu[] = [...(praktyka?.pytania ?? [])];
  pytania.push({
    q: `Które przepisy ${nazwaDopelniacz} omawiamy w serwisie?`,
    a: `Omawiamy ${pozycje.length} ${liczebnik(pozycje.length, ["przepis", "przepisy", "przepisów"])}: ${pozycje
      .map((p) => `${male(p.etykieta)}${p.temat ? ` (${p.temat})` : ""}`)
      .join("; ")}. Każdy ma osobną stronę z brzmieniem, praktycznym skutkiem, wybranymi orzeczeniami i najczęstszymi pytaniami.`,
  });
  pytania.push({
    q: `Ile orzeczeń i komentarzy zawiera baza Danaco LEX do omawianych przepisów ${nazwaDopelniacz}?`,
    a: `Do omawianych przepisów baza przypisuje łącznie ${liczbaPl(sumaOrzeczen)} ${liczebnik(sumaOrzeczen, ORZECZENIE)} i ${sumaKomentarzy} ${liczebnik(sumaKomentarzy, KOMENTARZ)}.${
      najwiecej.length
        ? ` Najwięcej orzeczeń ma ${najwiecej.map((p) => `${male(p.etykieta)} (${liczbaPl(p.orzeczen)})`).join(", ")}.`
        : ""
    } Liczby dotyczą rekordów przypisanych w bazie do konkretnego przepisu, a nie wszystkich orzeczeń, które go kiedykolwiek powołały.`,
  });
  const opis = `${akt.nazwa} (${akt.skrot}): ${pozycje.length} ${liczebnik(pozycje.length, ["najczęściej stosowany przepis", "najczęściej stosowane przepisy", "najczęściej stosowanych przepisów"])} — brzmienie, orzecznictwo i praktyka. Stan prawny z bazy Danaco LEX.`;
  return { pozycje, sumaOrzeczen, sumaKomentarzy, sprawy, jakCzytac: praktyka?.jakCzytac ?? [], pytania, opis };
}
