import LegalDocPage, { legalPageMetadata } from "@/components/legal/LegalDocPage";

export const metadata = legalPageMetadata("kontakt");

export default function Page() {
  return <LegalDocPage slug="kontakt" />;
}
