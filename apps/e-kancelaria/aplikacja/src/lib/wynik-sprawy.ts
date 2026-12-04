// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { NextRequest } from "next/server";
import type { DanePisma } from "./dane-pisma";

// Wynik sprawy czytamy z Workera tym samym dostępem co strona wyniku (token sprawy
// albo sesja właściciela), więc dokument nie złoży treści podanej z zewnątrz.
const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export const ID_SPRAWY = /^[a-zA-Z0-9_-]{8,128}$/;
export const TOKEN_SPRAWY = /^[A-Za-z0-9_-]{16,128}$/;

export type WynikSprawy = Record<string, unknown> & {
  pismo?: Record<string, unknown> | null;
  _meta?: { generatedAt?: string } | null;
};

export type OdczytWyniku =
  | { ok: true; wynik: WynikSprawy; danePisma: DanePisma | null }
  | { ok: false; status: number; error: string };

export async function pobierzWynikSprawy(req: NextRequest, id: string, token?: string | null): Promise<OdczytWyniku> {
  const naglowki: Record<string, string> = {};
  const sesja = req.cookies.get("ek_session")?.value;
  if (sesja) naglowki.Cookie = `ek_session=${sesja}`;
  const ip = req.headers.get("x-real-ip");
  if (ip && process.env.WORKER_SECRET) {
    naglowki["X-Klient-IP"] = ip;
    naglowki["X-Worker-Secret"] = process.env.WORKER_SECRET;
  }
  try {
    const adres = `${WORKER_URL}/cases/${encodeURIComponent(id)}${token ? `?token=${encodeURIComponent(token)}` : ""}`;
    const res = await fetch(adres, { headers: naglowki, cache: "no-store", signal: AbortSignal.timeout(15_000) });
    if (res.status === 401 || res.status === 403 || res.status === 404) {
      return { ok: false, status: res.status, error: "Brak dostępu do wyniku tej sprawy" };
    }
    if (!res.ok) throw new Error(`Worker ${res.status}`);
    const sprawa = (await res.json()) as { status?: string; result?: WynikSprawy; danePisma?: DanePisma | null; error?: string };
    // Analiza zakończona błędem: wyniku nie będzie, więc 410 z komunikatem Workera zamiast mylącego „jeszcze nie gotowy”.
    if (sprawa.status === "error") {
      return { ok: false, status: 410, error: sprawa.error || "Analiza tej sprawy zakończyła się błędem" };
    }
    if (sprawa.status !== "completed" || !sprawa.result) {
      return { ok: false, status: 409, error: "Wynik analizy nie jest jeszcze gotowy" };
    }
    return { ok: true, wynik: sprawa.result, danePisma: sprawa.danePisma ?? null };
  } catch (err) {
    console.error("Odczyt wyniku sprawy nieudany:", err);
    return { ok: false, status: 502, error: "Nie udało się pobrać wyniku" };
  }
}

/** Identyfikator i token z adresu (GET) albo z treści (POST); null przy niepoprawnym formacie. */
export function dostepZ(id: unknown, token: unknown): { id: string; token: string | null } | null {
  if (typeof id !== "string" || !ID_SPRAWY.test(id)) return null;
  if (token == null || token === "") return { id, token: null };
  if (typeof token !== "string" || !TOKEN_SPRAWY.test(token)) return null;
  return { id, token };
}
