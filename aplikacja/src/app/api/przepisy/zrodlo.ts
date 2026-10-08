import { pochodzenieWitryny } from "@/lib/strefa-klienta";

/**
 * Kontrola nagłówka Origin tras strefy prawa. Porównanie dokładne: dopasowanie prefiksu
 * przepuszczało domenę „https://e-kancelaria.app.obca.pl”. Brak nagłówka (żądanie z tej samej
 * karty bez CORS, narzędzia serwerowe) nie jest odrzucany — o dostępie rozstrzyga sesja.
 */
export function zrodloDozwolone(origin: string | null | undefined): boolean {
  return !origin || pochodzenieWitryny(origin);
}
