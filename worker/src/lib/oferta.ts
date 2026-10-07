// Odpowiada aplikacja/src/data/plans.ts (BASE_PLANS, PREMIUM_PLAN, ADDONS).
export const PLANY_DOZWOLONE = [
  "basic",
  "standard",
  "pro",
  "enterprise",
  "pakiet-sprawy",
  "konsultacja-ekspercka",
] as const;

export const DODATKI_DOZWOLONE: readonly string[] = [];

export function planDozwolony(plan: unknown): plan is string {
  return typeof plan === "string" && (PLANY_DOZWOLONE as readonly string[]).includes(plan);
}

export function dodatkiZMetadanych(wartosc: unknown): string[] {
  if (typeof wartosc !== "string" || !wartosc.trim()) return [];
  const lista = wartosc
    .split(",")
    .map((d) => d.trim())
    .filter((d) => DODATKI_DOZWOLONE.includes(d));
  return [...new Set(lista)];
}
