import LegalDocPage, { legalPageMetadata } from "@/components/legal/LegalDocPage";

export const metadata = legalPageMetadata("reklamacje");

export default function Page() {
  return <LegalDocPage slug="reklamacje" />;
}
