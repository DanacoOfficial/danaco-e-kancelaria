// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Strefa klienta (logowanie, rejestracja, potwierdzenie adresu, panel) działa pod login.e-kancelaria.app.

export const HOST_STREFY_KLIENTA = "login.e-kancelaria.app";
export const HOSTY_SERWISU: readonly string[] = ["e-kancelaria.app", "www.e-kancelaria.app"];

const bezUkosnika = (adres: string) => adres.replace(/\/+$/, "");

export const ADRES_STREFY_KLIENTA = bezUkosnika(process.env.NEXT_PUBLIC_LOGIN_URL || `https://${HOST_STREFY_KLIENTA}`);
export const ADRES_SERWISU = "https://e-kancelaria.app";

const TRASY_STREFY = ["panel", "zaloguj", "rejestracja", "potwierdz-email"] as const;

export function sciezkaStrefyKlienta(sciezka: string): boolean {
  const segment = sciezka.split("/")[1] ?? "";
  return (TRASY_STREFY as readonly string[]).includes(segment);
}

export function adresStrefy(sciezka = "/"): string {
  return `${ADRES_STREFY_KLIENTA}${sciezka.startsWith("/") ? sciezka : `/${sciezka}`}`;
}

export function adresSerwisu(sciezka = "/"): string {
  return `${ADRES_SERWISU}${sciezka.startsWith("/") ? sciezka : `/${sciezka}`}`;
}

export function pochodzeniaWitryny(): string[] {
  const lista = new Set([
    "https://e-kancelaria.app",
    "https://www.e-kancelaria.app",
    `https://${HOST_STREFY_KLIENTA}`,
    ADRES_STREFY_KLIENTA,
  ]);
  if (process.env.NEXT_PUBLIC_SITE_URL) lista.add(bezUkosnika(process.env.NEXT_PUBLIC_SITE_URL));
  if (process.env.NODE_ENV === "development") lista.add("http://localhost:3000");
  return [...lista];
}

/** Porównanie dokładne: dopasowanie prefiksu przepuszczało „https://e-kancelaria.app.obca.pl”. */
export function pochodzenieWitryny(origin: string | null | undefined): boolean {
  return !!origin && pochodzeniaWitryny().includes(origin);
}

export type DecyzjaHosta =
  | { typ: "dalej" }
  | { typ: "przekieruj"; adres: string; status: 307 | 308 };

function zasobTechniczny(sciezka: string): boolean {
  if (sciezka.startsWith("/api/") || sciezka.startsWith("/_next/") || sciezka.startsWith("/__nextjs")) return true;
  if (sciezka === "/apple-icon" || sciezka === "/icon" || sciezka === "/manifest.webmanifest") return true;
  const ostatni = sciezka.slice(sciezka.lastIndexOf("/") + 1);
  return ostatni.includes(".");
}

/**
 * Subdomena: `/` do panelu albo logowania, reszta serwisu wraca na apex; apex: trasy strefy 308 na subdomenę.
 * `/` z sesją przekierowuje zamiast przepisywać: za Caddy (X-Forwarded-Proto: https) przepisanie Next traktował
 * jak zewnętrzne pośredniczenie do https://localhost i zwracał 500 (produkcja 09.10.2026).
 */
export function decyzjaHosta(host: string | null, sciezka: string, zapytanie: string, maSesje: boolean): DecyzjaHosta {
  const nazwa = (host ?? "").toLowerCase().replace(/:\d+$/, "");
  if (nazwa === HOST_STREFY_KLIENTA) {
    if (sciezka === "/") {
      return { typ: "przekieruj", adres: adresStrefy(maSesje ? "/panel" : "/zaloguj"), status: 307 };
    }
    if (sciezkaStrefyKlienta(sciezka) || zasobTechniczny(sciezka)) return { typ: "dalej" };
    return { typ: "przekieruj", adres: adresSerwisu(`${sciezka}${zapytanie}`), status: 308 };
  }
  if (HOSTY_SERWISU.includes(nazwa) && sciezkaStrefyKlienta(sciezka)) {
    return { typ: "przekieruj", adres: adresStrefy(`${sciezka}${zapytanie}`), status: 308 };
  }
  return { typ: "dalej" };
}
