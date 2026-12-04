// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export interface SprawaAdmin {
  id: string;
  status: string;
  pakiet: string;
  kategoria: string;
  podtyp: string | null;
  utworzona: number;
  zmieniona: number;
  oplacona: boolean;
}

/** Wykaz spraw dla administracji. Sekret nigdy nie opuszcza serwera. */
export async function pobierzSprawy(
  filtr: { status?: string; pakiet?: string; limit?: number } = {},
): Promise<SprawaAdmin[] | null> {
  const sekret = process.env.WORKER_SECRET;
  if (!sekret) return null;
  const p = new URLSearchParams();
  if (filtr.status) p.set("status", filtr.status);
  if (filtr.pakiet) p.set("pakiet", filtr.pakiet);
  p.set("limit", String(filtr.limit ?? 50));
  try {
    const res = await fetch(`${WORKER_URL}/internal/sprawy?${p}`, {
      headers: { "X-Worker-Secret": sekret },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) return null;
    const d = (await res.json()) as { ok?: boolean; sprawy?: SprawaAdmin[] };
    return d.ok ? (d.sprawy ?? []) : null;
  } catch {
    return null;
  }
}
