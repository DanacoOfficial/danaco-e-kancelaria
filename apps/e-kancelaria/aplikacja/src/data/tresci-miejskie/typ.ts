// Kontrakt treści stron miasto×temat (plan N-11). Każda para temat×miasto ma własną treść;
// fakty wyłącznie z repozytorium instytucji, bazy Danaco LEX i ustaw (zasada budowy treści prawnych).
import type { Cytat } from "@/data/przepisy-zrodla/typ";

export type SadWlasciwy = {
  instancja: "pierwsza" | "druga";
  nazwa: string;
  wydzial?: string;
  adres?: string;
  /** Ścieżka w repozytorium instytucji, np. "/instytucje/jednostka/2482". */
  sciezka?: string;
};

export type SekcjaMiejska = {
  naglowek: string;
  akapity: string[];
  cytaty?: Cytat[];
  /** Odnośniki do stron przepisów z listy jawnej, np. "/przepisy/kodeks-rodzinny-i-opiekunczy/art-56". */
  przepisy?: string[];
};

export type PytanieLokalne = { pytanie: string; odpowiedz: string; zrodlo?: Cytat["zrodlo"] };

export type TrescMiejska = {
  /** ≤ 60 znaków — szablon dokleja „ | e-kancelaria.app”. */
  tytul: string;
  /** 120–155 znaków. */
  opis: string;
  h1: string;
  wstep: string;
  sady: SadWlasciwy[];
  sekcje: SekcjaMiejska[];
  faq?: PytanieLokalne[];
  /** RRRR-MM-DD — data ostatniej zmiany treści (widok i mapa witryny). */
  aktualizacja: string;
};

/** Klucz: slug miasta z src/data/cities.ts. */
export type TresciTematu = Record<string, TrescMiejska>;
