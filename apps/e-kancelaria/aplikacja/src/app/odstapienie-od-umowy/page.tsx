import LegalDocPage, { legalPageMetadata } from "@/components/legal/LegalDocPage";

export const metadata = legalPageMetadata("odstapienie-od-umowy");

export default function Page() {
  return <LegalDocPage slug="odstapienie-od-umowy" />;
}
