// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import type { Env } from "../index";

// Dokumenty klienta: klucze w cases.file_keys, treść w R2 (FILES). Engine dostaje
// je przez proxy, który pobiera każdy plik z /internal/plik/<klucz>.
// Limit 20 MB na plik jest w rejestrze decyzji właściciela (§ 4 pkt 2) i zostaje.
// Limitu liczby plików ani sumy rozmiarów zgłoszenia nie ma (rejestr § 14 pkt 1);
// ogranicza je wyłącznie przestrzeń konta zgodnie z planem (lib/plan-konta.ts).
export const MAX_ROZMIAR_PLIKU = 20 * 1024 * 1024;

const WZOR_KLUCZA = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f-]{36}-[A-Za-z0-9._-]{1,100}$/i;

export interface PlikSprawy {
  klucz: string;
  nazwa: string;
  typ: string;
  rozmiar: number;
  opis?: string;
}

export function kluczePlikow(wartosc: unknown): string[] {
  try {
    const lista = JSON.parse(typeof wartosc === "string" && wartosc ? wartosc : "[]");
    return Array.isArray(lista) ? lista.filter((k): k is string => typeof k === "string") : [];
  } catch {
    return [];
  }
}

export function kluczPoprawny(klucz: string, caseId: string): boolean {
  return WZOR_KLUCZA.test(klucz) && klucz.startsWith(`${caseId}/`);
}

function odkoduj(wartosc: string | undefined): string {
  if (!wartosc) return "";
  try {
    return decodeURIComponent(wartosc);
  } catch {
    return wartosc;
  }
}

/** Metadane plików sprawy z R2 (bez treści). Brakujące obiekty są pomijane. */
export async function plikiSprawy(caseId: string, fileKeys: unknown, env: Env): Promise<PlikSprawy[]> {
  const wynik: PlikSprawy[] = [];
  for (const klucz of kluczePlikow(fileKeys)) {
    if (!kluczPoprawny(klucz, caseId)) continue;
    const obiekt = await env.FILES.head(klucz);
    if (!obiekt) continue;
    const meta = obiekt.customMetadata ?? {};
    wynik.push({
      klucz,
      nazwa: odkoduj(meta.nazwa) || klucz.slice(caseId.length + 38),
      typ: obiekt.httpMetadata?.contentType || "application/octet-stream",
      rozmiar: obiekt.size,
      ...(meta.opis ? { opis: odkoduj(meta.opis) } : {}),
    });
  }
  return wynik;
}

function stalyCzas(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let roznica = 0;
  for (let i = 0; i < a.length; i++) roznica |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return roznica === 0;
}

/**
 * GET /internal/plik/<klucz> — treść dokumentu dla proxy engine. Wymaga sekretu
 * i wydaje wyłącznie plik zapisany przy sprawie, która jest w trakcie analizy.
 */
export async function handlePlikWewnetrzny(request: Request, klucz: string, env: Env): Promise<Response> {
  const naglowki = { "Content-Type": "application/json" };
  const podany = request.headers.get("X-Worker-Secret") || "";
  if (!env.WORKER_SECRET || !stalyCzas(podany, env.WORKER_SECRET)) {
    return new Response(JSON.stringify({ error: "Nieautoryzowany" }), { status: 401, headers: naglowki });
  }
  const caseId = klucz.split("/")[0] || "";
  if (!kluczPoprawny(klucz, caseId)) {
    return new Response(JSON.stringify({ error: "Nieprawidłowy klucz" }), { status: 400, headers: naglowki });
  }
  const sprawa = await env.DB.prepare("SELECT status, file_keys FROM cases WHERE id = ?")
    .bind(caseId).first<{ status: string; file_keys: string | null }>();
  if (!sprawa || sprawa.status !== "analyzing" || !kluczePlikow(sprawa.file_keys).includes(klucz)) {
    return new Response(JSON.stringify({ error: "Nie znaleziono pliku" }), { status: 404, headers: naglowki });
  }
  const obiekt = await env.FILES.get(klucz);
  if (!obiekt) {
    return new Response(JSON.stringify({ error: "Nie znaleziono pliku" }), { status: 404, headers: naglowki });
  }
  return new Response(obiekt.body, {
    headers: {
      "Content-Type": obiekt.httpMetadata?.contentType || "application/octet-stream",
      "Cache-Control": "no-store",
    },
  });
}
