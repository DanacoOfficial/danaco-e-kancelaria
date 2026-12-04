// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { MapPin } from "lucide-react";
import { cities } from "@/data/cities";
import { topics } from "@/data/topics";

/**
 * Kierunek odwrotny do PoradnikKategorii: z artykulu do stron miejskich
 * tej samej kategorii. Artykul bez przypisanej kategorii nie renderuje nic.
 */
export default function PomocPrawnaWMiescie({
  kategoria,
  liczbaMiast = 6,
}: {
  kategoria?: string;
  liczbaMiast?: number;
}) {
  if (!kategoria) return null;
  const topic = topics.find((t) => t.slug === kategoria);
  if (!topic) return null;

  const wybrane = cities.slice(0, liczbaMiast);

  return (
    <section className="mx-auto max-w-[var(--container-text)] px-6 py-10">
      <div className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6">
        <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)] mb-3">
          Pomoc prawna w Twoim mieście
        </p>
        <ul className="flex flex-wrap gap-2">
          {wybrane.map((city) => (
            <li key={city.slug}>
              <Link
                href={`/${topic.slug}/${city.slug}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm rounded-full border border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)] hover:bg-[var(--color-bg-card)] transition-colors"
              >
                <MapPin size={13} className="text-[var(--color-brand-primary)] opacity-70" />
                {topic.shortName} {city.nameLocative}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
