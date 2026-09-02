import LegalDocPage, { legalPageMetadata } from "@/components/legal/LegalDocPage";

export const metadata = legalPageMetadata("prawa-autorskie");

export default function Page() {
  return <LegalDocPage slug="prawa-autorskie" />;
}
