/**
 * Kontrola nagłówka Origin tras strefy prawa. Porównanie dokładne: dopasowanie prefiksu
 * przepuszczało domenę „https://e-kancelaria.app.obca.pl”. Brak nagłówka (żądanie z tej samej
 * karty bez CORS, narzędzia serwerowe) nie jest odrzucany — o dostępie rozstrzyga sesja.
 */
export function zrodloDozwolone(origin: string | null | undefined): boolean {
  if (!origin) return true;
  const wlasny = (process.env.NEXT_PUBLIC_SITE_URL || "https://e-kancelaria.app").replace(/\/+$/, "");
  return origin === wlasny || origin === "https://www.e-kancelaria.app";
}
