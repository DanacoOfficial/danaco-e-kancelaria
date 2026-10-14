import LegalDocPage, { legalPageMetadata } from "@/components/legal/LegalDocPage";

export const metadata = legalPageMetadata("regulamin");

export default function Page() {
  return <LegalDocPage slug="regulamin" />;
}
