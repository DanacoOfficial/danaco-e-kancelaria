import { pochodzenieWitryny } from "@/lib/strefa-klienta";

/**
 * Kontrola nagłówka Origin tras strefy prawa. Porównanie dokładne: dopasowanie prefiksu
 * przepuszczało domenę „https://e-kancelaria.app.obca.pl”. Brak nagłówka (żądanie z tej samej
 * karty bez CORS, narzędzia serwerowe) nie jest odrzucany — o dostępie rozstrzyga sesja.
 */
/**
 * Największa długość zapytania do wyszukiwarki (pole formularza ma ten sam `maxLength`).
 * Dłuższe zapytanie dostaje jawną odmowę z komunikatem, nie jest po cichu ucinane.
 */
export const MAKS_ZNAKOW_ZAPYTANIA = 300;

export function zrodloDozwolone(origin: string | null | undefined): boolean {
  return !origin || pochodzenieWitryny(origin);
}
