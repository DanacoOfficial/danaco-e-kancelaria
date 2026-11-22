// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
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
