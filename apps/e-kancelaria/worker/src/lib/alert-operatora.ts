// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Env } from "../index";
import { wyslijPoczte } from "./resend";
import { templateAlertOperatora } from "./email-templates";

// Zdarzenie płatnicze wymagające działania obsługi; błąd wysyłki trafia do poczta_dziennik.
// Zwraca, czy wiadomość wyszła: znacznik „przypomniano” zapisuje się tylko po udanej wysyłce.
export async function alertOperatora(
  env: Env,
  temat: string,
  szczegoly: Record<string, unknown>,
): Promise<boolean> {
  const adres = env.ALERT_EMAIL || "support@e-kancelaria.app";
  const tpl = templateAlertOperatora(temat, szczegoly);
  try {
    const wynik = await wyslijPoczte(env, "alert-operatora", {
      to: adres,
      subject: tpl.subject,
      html: tpl.html,
    });
    return wynik.ok;
  } catch (e) {
    console.error(`alertOperatora (${temat}):`, e);
    return false;
  }
}
