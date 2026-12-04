// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { KROTKO_CZAS_ANALIZY } from "@/data/czas-realizacji";

const objections = [
  "Bez rejestracji",
  "Płatność jednorazowa",
  "Zwrot przy błędzie merytorycznym",
];

export default function FinalCTA() {
  return (
    <section className="py-28 bg-[var(--color-bg-page)]">
      <div className="mx-auto max-w-[var(--container-wide)] px-6 text-center">
        <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display mb-4">
          Rozpocznij analizę teraz —{" "}
          <span className="text-[var(--color-brand-gold-ink)]">wynik {KROTKO_CZAS_ANALIZY}.</span>
        </h2>
        <p className="text-[var(--color-text-secondary)] mb-10 max-w-xl mx-auto text-lg">
          Opisz sprawę, wgraj dokumenty, zapłać raz. Analiza prawna, strategia i gotowe pismo trafiają na Twój email.
        </p>

        <Link
          href="/zgloszenie"
          className="inline-flex items-center gap-2 px-10 py-4 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-lg font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors shadow-lg"
        >
          Rozpocznij analizę
          <ArrowRight size={20} />
        </Link>

        {/* Objection busters */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mt-6">
          {objections.map((o) => (
            <div key={o} className="flex items-center gap-1.5 text-sm text-[var(--color-text-muted)]">
              <CheckCircle2 size={14} className="text-[var(--color-brand-primary)] shrink-0" />
              {o}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
