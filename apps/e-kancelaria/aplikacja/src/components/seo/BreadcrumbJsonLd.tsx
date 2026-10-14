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
