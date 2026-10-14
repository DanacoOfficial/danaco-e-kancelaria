"use client";

import { useSyncExternalStore } from "react";

// Parametr adresu czytany z okna, bez useSearchParams (jak useSciezkaPowrotu): serwer i hydratacja widzą null.

function subskrybuj(powiadom: () => void): () => void {
  window.addEventListener("popstate", powiadom);
  return () => window.removeEventListener("popstate", powiadom);
}

export function useParametrAdresu(nazwa: string): string | null {
  return useSyncExternalStore(
    subskrybuj,
    () => new URLSearchParams(window.location.search).get(nazwa),
    () => null,
  );
}
