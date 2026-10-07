"use client";

import { useSyncExternalStore } from "react";

// Parametr ?powrot= czytany z adresu okna, bez useSearchParams: tamten hak
// wymaga granicy zawieszenia przy budowie strony. Serwer i hydratacja widzą null.

function subskrybuj(powiadom: () => void): () => void {
  window.addEventListener("popstate", powiadom);
  return () => window.removeEventListener("popstate", powiadom);
}

function odczytaj(): string | null {
  const p = new URLSearchParams(window.location.search).get("powrot");
  // Tylko ścieżka wewnętrzna — „//host” byłoby przekierowaniem na obcy adres.
  return p && p.startsWith("/") && !p.startsWith("//") ? p : null;
}

export function useSciezkaPowrotu(): string | null {
  return useSyncExternalStore(subskrybuj, odczytaj, () => null);
}
