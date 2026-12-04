// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/** Kwota w walucie płatności Stripe (kod ISO małymi literami, np. „pln”, „eur”). */
export function kwota(n: number, waluta = "pln", miejsc = 0): string {
  const kod = /^[a-z]{3}$/i.test(waluta) ? waluta.toUpperCase() : "PLN";
  return n.toLocaleString("pl-PL", { style: "currency", currency: kod, maximumFractionDigits: miejsc });
}

/** Wpływy z rozbiciem na waluty: kwoty w EUR nie są doliczane do złotych. */
export function wplywy(zl: number, eur: number | undefined): string {
  return eur ? `${kwota(zl)} + ${kwota(eur, "eur")}` : kwota(zl);
}
