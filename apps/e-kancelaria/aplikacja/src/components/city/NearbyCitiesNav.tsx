// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { nearestCities, type City } from "@/data/cities";

interface Props {
  origin: City;
  /** Topic slug to link to — builds /[topic]/[city-slug] for each nearby city */
  topicSlug: string;
  /** Topic short name shown in the link text */
  topicLabel: string;
  count?: number;
}

/**
 * Internal-linking component — links each city page to its nearest neighbors
 * within the same topic cluster. Critical for SEO: these internal links pass
 * PageRank to sibling pages and help Google discover the full city matrix.
 */
export default function NearbyCitiesNav({ origin, topicSlug, topicLabel, count = 4 }: Props) {
  const neighbors = nearestCities(origin, count);
  if (neighbors.length === 0) return null;

  return (
    <nav
      aria-label={`${topicLabel} w sąsiednich miastach`}
      className="border-t border-[var(--color-border-subtle)] pt-8"
    >
      <h2
        className="text-xl md:text-2xl font-bold text-[var(--color-text-primary)] mb-4 font-display"
      >
        {topicLabel} w sąsiednich miastach
      </h2>
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {neighbors.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/${topicSlug}/${c.slug}`}
              className="flex items-center justify-between gap-3 rounded-[var(--radius-button)] border border-[var(--color-border-subtle)] px-4 py-3 hover:border-[var(--color-brand-primary)] hover:bg-[var(--color-bg-card)] transition-colors group"
            >
              <span className="text-sm font-medium text-[var(--color-text-primary)]">
                {topicLabel} {c.nameLocative}
              </span>
              <ArrowRight
                size={14}
                className="opacity-40 group-hover:opacity-100 group-hover:text-[var(--color-brand-primary)] transition-opacity"
              />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
