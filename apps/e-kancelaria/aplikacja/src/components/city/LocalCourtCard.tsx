// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { Scale, MapPin, Phone, ExternalLink } from "lucide-react";
import type { CityCourt } from "@/data/cities";

interface Props {
  court: CityCourt;
  /** Label: "Sąd właściwy miejscowo" or similar */
  label: string;
  /** Zastrzeżenie o właściwości — nie każdy adres trafia do tego sądu. */
  uwaga?: string;
}

/**
 * Renders an authoritative local-court card — this is the **key differentiator**
 * that keeps each city×topic page from looking like a doorway page.
 * The data inside MUST be real and sourced from Ministerstwo Sprawiedliwości.
 */
/** Identyfikator nagłówka karty: strona miasta ma kilka kart, a stały identyfikator dublował id i etykiety. */
export function idKartySadu(nazwa: string): string {
  return `karta-sadu-${nazwa.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/ł/g, "l").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

export default function LocalCourtCard({ court, label, uwaga }: Props) {
  const idTytulu = idKartySadu(court.name);
  return (
    <aside
      className="rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-card)] p-6 md:p-8"
      aria-labelledby={idTytulu}
    >
      <div className="flex items-center gap-2 mb-2">
        <Scale size={16} className="text-[var(--color-brand-primary)]" />
        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-brand-primary)]">
          {label}
        </span>
      </div>

      <h3
        id={idTytulu}
        className="text-xl md:text-2xl font-bold text-[var(--color-text-primary)] mb-4 font-display"
      >
        {court.name}
      </h3>

      <dl className="space-y-2 text-sm text-[var(--color-text-secondary)]">
        <div className="flex items-start gap-2">
          <MapPin size={14} className="mt-0.5 shrink-0 opacity-60" />
          <dd>
            {court.address}
            <br />
            {court.postalCode}
          </dd>
        </div>

        {court.phone && (
          <div className="flex items-center gap-2">
            <Phone size={14} className="shrink-0 opacity-60" />
            <dd>
              <a
                href={`tel:${court.phone.replace(/\s/g, "")}`}
                className="hover:text-[var(--color-brand-primary)]"
              >
                {court.phone}
              </a>
            </dd>
          </div>
        )}

        {court.website && (
          <div className="flex items-center gap-2">
            <ExternalLink size={14} className="shrink-0 opacity-60" />
            <dd>
              <a
                href={court.website}
                target="_blank"
                rel="noopener nofollow"
                className="hover:text-[var(--color-brand-primary)] break-all"
              >
                {court.website.replace(/^https?:\/\//, "")}
              </a>
            </dd>
          </div>
        )}
      </dl>

      {uwaga && (
        <p className="mt-4 pt-4 border-t border-[var(--color-border-subtle)] text-xs text-[var(--color-text-muted)]">
          {uwaga}
        </p>
      )}

      <p className="mt-5 text-xs text-[var(--color-text-muted)] leading-relaxed">
        Dane sądu pochodzą z publicznego rejestru Ministerstwa Sprawiedliwości.
        e-kancelaria.app nie jest związana z sądem.
      </p>
    </aside>
  );
}
