import { permanentRedirect } from "next/navigation";

// Wejście skrócone do wyszukiwarki bazy (postać pełna nazwy). Wyszukiwarka mieszka pod
// /przepisy/szukaj i ma być jedna — drugi egzemplarz rozjechałby się z nią
// przy pierwszej zmianie. Fraza z adresu idzie dalej.
export const dynamic = "force-dynamic";

export default async function Skrot({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const fraza = (q || "").slice(0, 300).trim();
  permanentRedirect(fraza ? `/przepisy/szukaj?q=${encodeURIComponent(fraza)}` : "/przepisy/szukaj");
}
