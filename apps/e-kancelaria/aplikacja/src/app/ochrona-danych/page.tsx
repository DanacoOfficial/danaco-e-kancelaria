import LegalDocPage, { legalPageMetadata } from "@/components/legal/LegalDocPage";

export const metadata = legalPageMetadata("ochrona-danych");

export default function Page() {
  return <LegalDocPage slug="ochrona-danych" />;
}
