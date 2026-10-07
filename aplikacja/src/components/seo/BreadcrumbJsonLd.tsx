import { breadcrumbSchema, type BreadcrumbItem } from "@/lib/schema";

interface BreadcrumbJsonLdProps {
  elementy: BreadcrumbItem[];
}

export default function BreadcrumbJsonLd({ elementy }: BreadcrumbJsonLdProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema([{ name: "Start", url: "/" }, ...elementy])) }}
    />
  );
}
