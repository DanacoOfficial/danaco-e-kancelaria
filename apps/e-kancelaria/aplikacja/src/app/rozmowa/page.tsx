import { permanentRedirect } from "next/navigation";

// Rozmowa z asystentem wyszukiwarki jest częścią samej wyszukiwarki: okno
// rozmowy stoi nad wynikami pod /przepisy/szukaj. Osobny adres prowadzi więc
// tam, a nie do drugiego okna rozmowy obok tamtego.
export const dynamic = "force-dynamic";

export default async function WejscieDoRozmowy({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const fraza = (q || "").slice(0, 300).trim();
  permanentRedirect(fraza ? `/przepisy/szukaj?q=${encodeURIComponent(fraza)}` : "/przepisy/szukaj");
}
