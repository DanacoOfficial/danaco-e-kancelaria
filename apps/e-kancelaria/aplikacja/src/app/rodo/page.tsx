import LegalDocPage, { legalPageMetadata } from "@/components/legal/LegalDocPage";

export const metadata = legalPageMetadata("rodo");

export default function Page() {
  return <LegalDocPage slug="rodo" />;
}
