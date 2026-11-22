// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Ten sam wzorzec adresu e-mail co w kreatorze zgłoszenia (app/zgloszenie/Kreator.tsx).
export const WZORZEC_EMAIL = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,63}$/;

export function czyPoprawnyEmail(email: string): boolean {
  return WZORZEC_EMAIL.test(email) && email.length <= 254;
}
