import LegalDocPage, { legalPageMetadata } from "@/components/legal/LegalDocPage";

export const metadata = legalPageMetadata("licencja");

export default function Page() {
  return <LegalDocPage slug="licencja" />;
}
