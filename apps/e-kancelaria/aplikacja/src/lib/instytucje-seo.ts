// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Tytuł strony jednostki do 60 znaków i adres skrytki ePUAP bez wiodącego „/” (Googlebot pobierał „/KS_…/ezbiegi” jako adres).

export const LIMIT_TYTULU = 60;

type DaneTytulu = {
  nazwa: string;
  rodzaj?: string | null;
  miejscowosc?: string | null;
  komornik?: Record<string, string | number | null> | null;
};

function przytnij(tekst: string, limit = LIMIT_TYTULU): string {
  if (tekst.length <= limit) return tekst;
  const ciecie = tekst.slice(0, limit - 1);
  const spacja = ciecie.lastIndexOf(" ");
  return `${(spacja > limit / 2 ? ciecie.slice(0, spacja) : ciecie).replace(/[\s,;–—-]+$/, "")}…`;
}

export function tytulJednostki(j: DaneTytulu): string {
  const nazwa = j.nazwa.replace(/\s+/g, " ").trim();
  const osoba = String(j.komornik?.imie_nazwisko ?? "").trim();
  if (j.rodzaj === "kancelaria_komornicza" && osoba) {
    const miasto = (j.miejscowosc ?? "").trim();
    const nr = String(j.komornik?.numer_kancelarii ?? "").trim();
    const warianty = [
      `Komornik ${osoba}, ${miasto} — kancelaria nr ${nr}`,
      `Komornik ${osoba} — ${miasto}`,
      `Komornik ${osoba}`,
    ].filter((t) => !/(, —| — $|nr $)/.test(t));
    const pasujacy = warianty.find((t) => t.length <= LIMIT_TYTULU);
    if (pasujacy) return pasujacy;
  }
  return przytnij(nazwa);
}

export function adresSkrytkiEpuap(epuap: string | null | undefined): string | null {
  const t = (epuap ?? "").trim().replace(/^\/+/, "");
  return t || null;
}
