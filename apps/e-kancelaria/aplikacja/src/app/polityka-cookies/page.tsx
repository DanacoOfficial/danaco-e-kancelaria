import LegalDocPage, { legalPageMetadata } from "@/components/legal/LegalDocPage";

export const metadata = legalPageMetadata("polityka-cookies");

export default function Page() {
  return <LegalDocPage slug="polityka-cookies" />;
}
