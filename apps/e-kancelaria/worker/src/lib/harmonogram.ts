// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Wyzwalacze z wrangler.toml (dzień tygodnia 1 w Cloudflare = niedziela). Poza src/index.ts, bo workerd odrzuca eksporty niebędące obsługą.
export const CRON_TYGODNIOWY = "0 3 * * 1";
export const CRON_CO_15_MIN = "*/15 * * * *";
export const CRON_RETENCJI = "30 2 * * *";

export const rateBuckets = new Map<string, { count: number; resetAt: number }>();
