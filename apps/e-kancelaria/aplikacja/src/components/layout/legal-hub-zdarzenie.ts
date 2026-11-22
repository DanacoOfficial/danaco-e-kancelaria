// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { legalPanels } from "@/data/legal-hub-panels";

/** Nadawcy wołają `otworzDokumentPrawny`; odbiorca: HomeLegalHubController. */
export const ZDARZENIE_LEGAL_HUB = "legal-hub:open";

export interface SzczegolyLegalHub {
  panel: string;
}

export function panelIstnieje(panel: unknown): panel is string {
  return typeof panel === "string" && legalPanels.some((p) => p.id === panel);
}

/** Przyjmuje `{ panel }` i, dla zgodności, tekstowy `detail`. */
export function panelZeZdarzenia(detail: unknown): string | null {
  const panel = typeof detail === "string" ? detail : (detail as Partial<SzczegolyLegalHub> | null)?.panel;
  return panelIstnieje(panel) ? panel : null;
}

export function otworzDokumentPrawny(panel: string): void {
  window.dispatchEvent(new CustomEvent<SzczegolyLegalHub>(ZDARZENIE_LEGAL_HUB, { detail: { panel } }));
}
