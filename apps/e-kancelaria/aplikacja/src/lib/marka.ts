// Dane marki dla danych strukturalnych: operator, spółka nadrzędna i profile potwierdzające tożsamość organizacji.
// Do sameAs trafiają wyłącznie adresy istniejących profili marki e-kancelaria.app; na 07.10.2026 marka ich nie ma
// (grupa Danaco ma własny profil, opisany niżej jako spółka nadrzędna).

export const PROFILE_MARKI: string[] = [];

export const SPOLKA_NADRZEDNA = {
  "@type": "Organization",
  name: "Danaco Group",
  url: "https://www.danaco-group.pl/",
  sameAs: ["https://www.linkedin.com/company/danaco-group"],
};

export function danePowiazanMarki(): Record<string, unknown> {
  return {
    parentOrganization: SPOLKA_NADRZEDNA,
    ...(PROFILE_MARKI.length > 0 ? { sameAs: PROFILE_MARKI } : {}),
  };
}

export function stronaONas(url: string, nazwa: string, opis: string) {
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${url}#strona`,
    url,
    name: nazwa,
    description: opis,
    inLanguage: "pl-PL",
    isPartOf: { "@id": "https://e-kancelaria.app/#witryna" },
    about: { "@id": "https://e-kancelaria.app/#organizacja" },
    mainEntity: { "@id": "https://e-kancelaria.app/#organizacja" },
  };
}
