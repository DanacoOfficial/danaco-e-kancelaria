// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { breadcrumbSchema, jsonLdString, type BreadcrumbItem } from "@/lib/schema";

interface BreadcrumbJsonLdProps {
  elementy: BreadcrumbItem[];
}

export default function BreadcrumbJsonLd({ elementy }: BreadcrumbJsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbSchema([{ name: "Start", url: "/" }, ...elementy])) }}
    />
  );
}
