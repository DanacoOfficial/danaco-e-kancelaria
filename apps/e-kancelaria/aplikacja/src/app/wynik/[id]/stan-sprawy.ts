// Stany sprawy z Workera, w których analiza już nie ruszy: strona wyniku kończy odpytywanie komunikatem.

const KOMUNIKATY_KONCOWE: Record<string, string> = {
  refunded: "Płatność za tę sprawę została zwrócona, więc analiza nie zostanie wykonana. "
    + "W razie pytań napisz na support@e-kancelaria.app.",
};

/** Komunikat dla stanu końcowego bez wyniku albo null, gdy analiza trwa lub czeka na płatność. */
export function komunikatStanuKoncowego(status: string): string | null {
  return KOMUNIKATY_KONCOWE[status] ?? null;
}
