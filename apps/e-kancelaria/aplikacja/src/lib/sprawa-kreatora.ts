// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Decyzja kreatora, czy przy płatności użyć sprawy zapisanej w sessionStorage, czy założyć nową.
// Kasa (/api/stripe/checkout) weryfikuje w Workerze token i e-mail sprawy, więc sprawa zapisana
// z innym adresem niż bieżący w formularzu zawsze kończyłaby się odmową „Nie znaleziono zgłoszenia”.

export interface ZapisanaSprawa {
  caseId: string | null;
  accessToken: string | null;
  /** E-mail, z którym sprawę zapisano; null dla wpisów sprzed jego zapamiętywania. */
  email: string | null;
}

export type DecyzjaSprawy = "nowa" | "wznow" | "brak_tokenu";

export function normalizujEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function decyzjaSprawy(zapisana: ZapisanaSprawa, email: string): DecyzjaSprawy {
  if (!zapisana.caseId) return "nowa";
  if (zapisana.email !== null && normalizujEmail(zapisana.email) !== normalizujEmail(email)) return "nowa";
  if (!zapisana.accessToken) return "brak_tokenu";
  return "wznow";
}

export const kluczEmailuSprawy = (caseId: string) => `lexai_case_email_${caseId}`;
