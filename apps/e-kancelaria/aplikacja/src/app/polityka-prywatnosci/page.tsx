import LegalDocPage, { legalPageMetadata } from "@/components/legal/LegalDocPage";

export const metadata = legalPageMetadata("polityka-prywatnosci");

export default function Page() {
  return <LegalDocPage slug="polityka-prywatnosci" />;
}
