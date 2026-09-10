import type { SecurityFeature } from "@/types";

export const trustBarItems: string[] = [
  "Szyfrowanie AES-256",
  "Serwery w UE",
  "Połączenie TLS 1.3",
  "Usunięcie danych na żądanie",
  "Brak dostępu osób trzecich",
];

export const securityFeatures: SecurityFeature[] = [
  {
    emoji: "\ud83d\udd10",
    title: "Szyfrowanie end-to-end",
    desc: "AES-256 w trakcie przesyłania (TLS 1.3) i przechowywania (at rest)",
  },
  {
    emoji: "\ud83c\uddea\ud83c\uddfa",
    title: "Infrastruktura w UE",
    desc: "Serwery w centrach danych UE. Pełna zgodność RODO/GDPR",
  },
  {
    emoji: "\ud83d\uddd1\ufe0f",
    title: "Prawo do usunięcia",
    desc: "Na żądanie usuwamy wszystkie dane. Art. 17 RODO",
  },
  {
    emoji: "\ud83d\udeab",
    title: "Zero dostępu osób trzecich",
    desc: "Brak reklam, brak profilowania, brak sprzedaży danych",
  },
  {
    emoji: "\ud83d\udd27",
    title: "Automatyczne czyszczenie",
    desc: "Dokumenty przechowywane tylko na czas realizacji usługi",
  },
  {
    emoji: "\ud83d\udcdc",
    title: "Transparentna polityka",
    desc: "Pełna dokumentacja przetwarzania. Bez ukrytych klauzul",
  },
];
