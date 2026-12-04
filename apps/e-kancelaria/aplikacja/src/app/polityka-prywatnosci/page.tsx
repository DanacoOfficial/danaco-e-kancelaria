// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import LegalDocPage, { legalPageMetadata } from "@/components/legal/LegalDocPage";

export const metadata = legalPageMetadata("polityka-prywatnosci");

export default function Page() {
  return <LegalDocPage slug="polityka-prywatnosci" />;
}
