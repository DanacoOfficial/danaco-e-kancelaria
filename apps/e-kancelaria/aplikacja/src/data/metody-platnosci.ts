// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Metody widoczne w kasie dla PLN (sesja live 07.10.2026: card, blik, link, klarna,
 * revolut_pay; Apple Pay i Google Pay to portfele kart). MobilePay nie obsługuje PLN.
 */
export const METODY_PLATNOSCI_PASEK = "Karta · BLIK · Google Pay · Apple Pay · Klarna · Revolut Pay · Link";

export const METODY_PLATNOSCI_ZDANIE =
  "karta płatnicza (Visa, Mastercard), BLIK, Google Pay, Apple Pay, Klarna, Revolut Pay oraz Link";

export function opisMetodPlatnosci(zWielkiejLitery = false): string {
  return zWielkiejLitery
    ? METODY_PLATNOSCI_ZDANIE.charAt(0).toUpperCase() + METODY_PLATNOSCI_ZDANIE.slice(1)
    : METODY_PLATNOSCI_ZDANIE;
}
