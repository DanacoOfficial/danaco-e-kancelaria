import { WORKER_URL } from "@/lib/produkty";

export type WynikPotwierdzenia = "potwierdzona" | "nieprawidlowy" | "blad";

/** Potwierdzenie zapisu na listę LexArena przyciskiem (POST do Workera); otwarcie odsyłacza niczego nie zmienia. */
export async function potwierdzZapisListy(token: string, wywolaj: typeof fetch = fetch): Promise<WynikPotwierdzenia> {
  if (!/^[0-9a-f]{64}$/.test(token)) return "nieprawidlowy";
  try {
    const res = await wywolaj(`${WORKER_URL}/lexarena/lista/potwierdz`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    });
    if (res.ok) return "potwierdzona";
    return res.status === 400 || res.status === 404 ? "nieprawidlowy" : "blad";
  } catch {
    return "blad";
  }
}
