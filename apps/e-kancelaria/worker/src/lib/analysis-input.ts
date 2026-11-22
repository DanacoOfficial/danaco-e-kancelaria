// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Opis sprawy jest w kreatorze zalecany, nie wymagany (polecenie Danaco Official 27.10.2026). Bez opisu engine
// dostaje jawną wskazówkę zamiast pustego pola i opiera analizę na odpowiedziach i dokumentach.
export const MISSING_DESCRIPTION = "Klient nie podał opisu; oprzyj analizę na odpowiedziach i dokumentach";

export function withDefaultDescription<T extends Record<string, unknown>>(answers: T): T {
  const description = typeof answers.opis === "string" ? answers.opis.trim() : "";
  return description ? answers : { ...answers, opis: MISSING_DESCRIPTION };
}
