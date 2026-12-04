// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
const MARKA = " | e-kancelaria.app";

/**
 * Końcowy tytuł porady: z marką, jeśli całość mieści się w 60 znakach, inaczej sam tytuł.
 * Używany z `title: { absolute: ... }`, żeby szablon layoutu nie wydłużał tytułu ponad limit SERP.
 */
export const tytulZMarka = (tytul: string): string => (tytul.length + MARKA.length <= 60 ? tytul + MARKA : tytul);
