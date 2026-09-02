// Lekki odcisk urzadzenia — do wykrywania powtornego Demo. Nie sluzy do sledzenia
// miedzy witrynami; laczy stabilne cechy przegladarki w krotki skrot. Best-effort.
export async function odciskUrzadzenia(): Promise<string> {
  if (typeof window === "undefined") return "";
  try {
    const n = window.navigator;
    const cechy = [
      n.userAgent,
      n.language,
      (n.languages || []).join(","),
      String(n.hardwareConcurrency || ""),
      String((n as Navigator & { deviceMemory?: number }).deviceMemory || ""),
      `${screen.width}x${screen.height}x${screen.colorDepth}`,
      String(new Date().getTimezoneOffset()),
      Intl.DateTimeFormat().resolvedOptions().timeZone || "",
    ];
    // Odcisk plotna — tani, stabilny w obrebie urzadzenia.
    try {
      const c = document.createElement("canvas");
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.textBaseline = "top";
        ctx.font = "14px 'Arial'";
        ctx.fillStyle = "#069";
        ctx.fillText("danaco-odcisk-§", 2, 2);
        cechy.push(c.toDataURL().slice(-64));
      }
    } catch { /* plotno moze byc zablokowane */ }

    const dane = cechy.join("|");
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(dane));
    return "fp_" + Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
  } catch {
    return "";
  }
}
