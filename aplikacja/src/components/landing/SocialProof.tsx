import Link from "next/link";
import { testimonials } from "@/data/social-proof";
import { Star } from "lucide-react";

const stats = [
  { value: "3,1 mln", label: "orzeczeń w bazie prawa" },
  { value: "6", label: "kodeksów w bazie przepisów" },
  { value: "24/7", label: "dostępność" },
];

export default function SocialProof() {
  return (
    <section className="py-24 bg-[var(--color-bg-surface-2)]">
      <div className="mx-auto max-w-[var(--container-wide)] px-6">
        <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-12 lg:gap-20">
          {/* Left */}
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-px bg-[var(--color-brand-gold)]" />
              <span className="text-base font-semibold uppercase tracking-[0.1em] text-[var(--color-brand-gold-ink)]">Zaufanie użytkowników</span>
            </div>
            <h2 className="text-5xl md:text-6xl font-bold font-display leading-[1.1] mb-5">
              Sprawy, które pomogliśmy wygrać
            </h2>
            <p className="text-xl text-[var(--color-text-secondary)] leading-relaxed mb-10">
              Konkretne wyniki dla konkretnych ludzi.
            </p>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
              {stats.map((s) => (
                <div key={s.label} className="text-center p-4 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)]">
                  <p className="text-xl font-bold text-[var(--color-brand-primary)] mb-1.5">
                    {s.value}
                  </p>
                  <p className="text-[13px] text-[var(--color-text-muted)] leading-tight">{s.label}</p>
                </div>
              ))}
            </div>

            {/* CTA pod statystykami */}
            <div className="mt-8 flex flex-col sm:flex-row items-start sm:items-center justify-start gap-3">
              <Link
                href="/zgloszenie"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold text-sm hover:bg-[var(--color-brand-primary-hover)] transition-colors shadow-md"
              >
                Rozpocznij — 149 zł analiza · 399 zł z pismem
              </Link>
              <Link
                href="/przyklad-analizy"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-[var(--radius-button)] border-2 border-[var(--color-brand-gold)]/50 text-[var(--color-brand-gold)] font-semibold text-sm hover:bg-[var(--color-brand-gold)]/10 transition-colors"
              >
                Zobacz przykład analizy
              </Link>
            </div>
          </div>

          {/* Right — testimonials */}
          <div className="space-y-4">
            {testimonials.map((t) => (
              <div
                key={t.author}
                className="group p-6 rounded-2xl bg-[var(--color-bg-surface)] border border-[var(--color-border-subtle)] transition-all duration-500 hover:shadow-xl hover:-translate-y-1 hover:border-[var(--color-brand-gold)]/30 relative overflow-hidden"
              >
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none bg-gradient-to-br from-[var(--color-brand-gold)]/5 via-transparent to-transparent" />

                {/* Role + stars */}
                <div className="relative z-10 flex items-center justify-between mb-3">
                  {t.role && (
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[var(--color-brand-primary)]/[0.07] text-[var(--color-brand-primary)]">
                      {t.role}
                    </span>
                  )}
                  {t.stars && (
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: t.stars }).map((_, i) => (
                        <Star key={i} size={12} className="fill-[var(--color-brand-gold)] text-[var(--color-brand-gold)]" />
                      ))}
                    </div>
                  )}
                </div>

                <p className="relative z-10 text-sm text-[var(--color-text-secondary)] mb-4 leading-relaxed italic">
                  &ldquo;{t.text}&rdquo;
                </p>
                <p className="relative z-10 text-xs text-[var(--color-brand-gold)] font-semibold">— {t.author}</p>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}
