// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import Script from "next/script";
import { useSyncExternalStore } from "react";
import { czyZgodaAnalityczna, ZDARZENIE_ZGODY } from "@/lib/zgoda-cookies";

function subskrybujZgode(powiadom: () => void): () => void {
  window.addEventListener(ZDARZENIE_ZGODY, powiadom);
  return () => window.removeEventListener(ZDARZENIE_ZGODY, powiadom);
}

/** Skrypt pomiaru czasu na stronie (public/_o.js) ładuje się dopiero po zgodzie na cookies analityczne. */
export default function PomiarCzasu() {
  const zgoda = useSyncExternalStore(subskrybujZgode, () => czyZgodaAnalityczna(), () => false);
  if (!zgoda) return null;
  return <Script id="pomiar-czasu" src="/_o.js" strategy="afterInteractive" />;
}
