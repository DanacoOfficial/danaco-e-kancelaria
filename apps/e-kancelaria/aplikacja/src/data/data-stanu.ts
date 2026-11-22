// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Data stanu tresci witryny — jedno zrodlo dla obu map witryny.
 *
 * Trafia do pola <lastmod> w /sitemap/[id].xml i /sitemap-index.xml.
 * Podawanie tam chwili zadania sprawialo, ze przy kazdym pobraniu mapy
 * wszystkie adresy wygladaly na zmienione. Stala wpisana osobno w kazdym
 * z dwoch plikow rozjezdzala sie przy wydaniu.
 *
 * Podnosic przy wydaniu, ktore zmienia tresc stron.
 */
export const DATA_STANU = "2026-09-04T00:00:00.000Z";
