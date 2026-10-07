import type { Env } from "../index";
import { wyslijPoczte } from "./resend";
import { templateAlertOperatora } from "./email-templates";

// Zdarzenie płatnicze wymagające działania obsługi; błąd wysyłki trafia do poczta_dziennik.
export async function alertOperatora(
  env: Env,
  temat: string,
  szczegoly: Record<string, unknown>,
): Promise<void> {
  const adres = env.ALERT_EMAIL || "support@e-kancelaria.app";
  const tpl = templateAlertOperatora(temat, szczegoly);
  try {
    await wyslijPoczte(env, "alert-operatora", {
      to: adres,
      subject: tpl.subject,
      html: tpl.html,
    });
  } catch (e) {
    console.error(`alertOperatora (${temat}):`, e);
  }
}
