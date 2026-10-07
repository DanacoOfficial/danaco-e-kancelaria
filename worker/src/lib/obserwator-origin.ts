import type { Env } from "../index";
import { alertOperatora } from "./alert-operatora";

/**
 * Niezależny obserwator serwera (INFRA-4). Worker działa na Cloudflare, nie na danaco-server, a poczta
 * idzie przez Resend, więc o awarii całego serwera, sieci albo lokalnego Stalwarta (kanał strażnika
 * ekancelaria-alarm.py) da znać także wtedy, gdy sam serwer milczy. Cron co 15 minut sprawdza tę samą drogę,
 * którą idzie klient: Cloudflare -> Caddy -> aplikacja i most silnika.
 *
 * Alarm po dwóch kolejnych błędnych przebiegach (ok. 15-30 min), potem najwyżej raz na 6 h; po powrocie
 * jedna wiadomość „wróciło". Stan w tabeli kontrola_origin (migracja 2026-10-07-infra-obserwator.sql);
 * bez tabeli obserwator tylko zapisuje błąd w dzienniku Workera i niczego nie wysyła.
 */
export const PUNKTY_KONTROLI = [
  { nazwa: "strona (api/health)", adres: "https://e-kancelaria.app/api/health" },
  { nazwa: "brama silnika (silnik/stan)", adres: "https://e-kancelaria.app/silnik/stan" },
] as const;

export const PROG_KOLEJNYCH_BLEDOW = 2;
export const CISZA_ALARMU_MS = 6 * 60 * 60 * 1000;
const LIMIT_ODPOWIEDZI_MS = 15_000;

type Pobierz = (adres: string, opcje: RequestInit) => Promise<Response>;

interface StanPunktu {
  bledy: number;
  od: number | null;
  ostatni_alarm: number | null;
}

async function sprawdz(adres: string, pobierz: Pobierz): Promise<{ ok: boolean; opis: string }> {
  try {
    const odp = await pobierz(adres, {
      headers: { "User-Agent": "ekancelaria-obserwator", "Cache-Control": "no-cache" },
      signal: AbortSignal.timeout(LIMIT_ODPOWIEDZI_MS),
    });
    return { ok: odp.status === 200, opis: `HTTP ${odp.status}` };
  } catch (blad) {
    return { ok: false, opis: blad instanceof Error ? blad.message.slice(0, 120) : "brak odpowiedzi" };
  }
}

export async function kontrolaOriginu(
  env: Env,
  teraz: number = Date.now(),
  pobierz: Pobierz = (adres, opcje) => fetch(adres, opcje),
): Promise<void> {
  const nowe: Array<{ nazwa: string; adres: string; od: number; bledy: number; opis: string }> = [];
  const wrocily: string[] = [];

  for (const punkt of PUNKTY_KONTROLI) {
    const wynik = await sprawdz(punkt.adres, pobierz);
    try {
      const stan = await env.DB
        .prepare("SELECT bledy, od, ostatni_alarm FROM kontrola_origin WHERE nazwa = ?")
        .bind(punkt.nazwa)
        .first<StanPunktu>();

      if (wynik.ok) {
        if (stan && stan.bledy >= PROG_KOLEJNYCH_BLEDOW && stan.ostatni_alarm) wrocily.push(punkt.nazwa);
        if (stan && (stan.bledy > 0 || stan.ostatni_alarm)) {
          await env.DB
            .prepare("UPDATE kontrola_origin SET bledy = 0, od = NULL, ostatni_alarm = NULL WHERE nazwa = ?")
            .bind(punkt.nazwa)
            .run();
        }
        continue;
      }

      const bledy = (stan?.bledy ?? 0) + 1;
      const od = stan && stan.bledy > 0 && stan.od ? stan.od : teraz;
      const alarmowac = bledy >= PROG_KOLEJNYCH_BLEDOW
        && (!stan?.ostatni_alarm || teraz - stan.ostatni_alarm > CISZA_ALARMU_MS);
      await env.DB
        .prepare(
          `INSERT INTO kontrola_origin (nazwa, bledy, od, ostatni_alarm) VALUES (?, ?, ?, ?)
           ON CONFLICT(nazwa) DO UPDATE SET bledy = excluded.bledy, od = excluded.od, ostatni_alarm = excluded.ostatni_alarm`,
        )
        .bind(punkt.nazwa, bledy, od, alarmowac ? teraz : stan?.ostatni_alarm ?? null)
        .run();
      if (alarmowac) nowe.push({ nazwa: punkt.nazwa, adres: punkt.adres, od, bledy, opis: wynik.opis });
    } catch (blad) {
      console.error("kontrolaOriginu: stan w D1 niedostępny (migracja infra-obserwator wykonana?)", blad);
    }
  }

  if (nowe.length) {
    await alertOperatora(env, `Serwer e-kancelaria.app nie odpowiada (${nowe.map((n) => n.nazwa).join(", ")})`, {
      "punkty": nowe.map((n) => `${n.nazwa}: ${n.opis}`).join("; "),
      "błędne kontrole z rzędu": Math.max(...nowe.map((n) => n.bledy)),
      "od": new Date(Math.min(...nowe.map((n) => n.od))).toISOString(),
      "źródło": "obserwator Workera (Cloudflare), niezależny od danaco-server i jego poczty",
      "co sprawdzić": "ssh danaco-server; systemctl status danaco-caddy e-kancelaria ekancelaria-most; journalctl -u danaco-caddy",
    });
  }
  if (wrocily.length) {
    await alertOperatora(env, `Serwer e-kancelaria.app odpowiada ponownie (${wrocily.join(", ")})`, {
      "źródło": "obserwator Workera (Cloudflare)",
    });
  }
}
