// Wyzwalacze z wrangler.toml (dzień tygodnia 1 w Cloudflare = niedziela). Poza src/index.ts, bo workerd odrzuca eksporty niebędące obsługą.
export const CRON_TYGODNIOWY = "0 3 * * 1";
export const CRON_CO_15_MIN = "*/15 * * * *";
export const CRON_RETENCJI = "30 2 * * *";

export const rateBuckets = new Map<string, { count: number; resetAt: number }>();
