// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
type Pytanie = {
  "@type"?: string;
  name: string;
  acceptedAnswer: { "@type"?: string; text: string };
};

/**
 * Renderuje te same pytania, ktore strona deklaruje w danych strukturalnych.
 *
 * Do 02.09.2026 dziesiec stron poradnikowych wstrzykiwalo FAQPage z 36 pytaniami,
 * ktorych nie bylo nigdzie w widocznej tresci. Oznaczanie tresci niewidocznej dla
 * czytelnika jest niezgodne z wytycznymi Google, a przy okazji marnowalo gotowe
 * odpowiedzi na stronach, ktorym brakuje objetosci.
 */
export default function SekcjaFaq({ pytania }: { pytania: Pytanie[] }) {
  if (!pytania?.length) return null;

  return (
    <section className="mx-auto max-w-[var(--container-text)] px-6 py-10 scroll-mt-32" id="faq">
      <h2 className="text-2xl md:text-3xl font-bold mb-6 text-[var(--color-text-primary)] font-display">
        Najczęstsze pytania
      </h2>
      <dl className="space-y-6">
        {pytania.map((p) => (
          <div key={p.name}>
            <dt className="text-lg font-semibold text-[var(--color-text-primary)] mb-1.5">
              {p.name}
            </dt>
            <dd className="text-base leading-relaxed text-[var(--color-text-secondary)]">
              {p.acceptedAnswer.text}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
