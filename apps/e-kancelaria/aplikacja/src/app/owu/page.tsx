import LegalDocPage, { legalPageMetadata } from "@/components/legal/LegalDocPage";

export const metadata = legalPageMetadata("owu");

export default function Page() {
  return <LegalDocPage slug="owu" />;
}
