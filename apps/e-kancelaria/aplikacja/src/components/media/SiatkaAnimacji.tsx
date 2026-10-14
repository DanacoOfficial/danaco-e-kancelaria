import AnimacjaMarki from "@/components/media/AnimacjaMarki";
import type { Animacja } from "@/data/media";

// Kilka animacji obok siebie (2 kolumny od md); każda ładowana dopiero w obszarze widoku.
export default function SiatkaAnimacji({
  animacje,
  naglowek,
  tlo = "var(--color-bg-page)",
}: {
  animacje: Animacja[];
  naglowek?: string;
  tlo?: string;
}) {
  return (
    <section className="py-12" style={{ background: tlo }}>
      <div className="mx-auto max-w-6xl px-6">
        {naglowek && (
          <h2 className="mb-2 font-serif text-2xl md:text-3xl text-[var(--color-text-primary)]">{naglowek}</h2>
        )}
        <div className="grid gap-x-8 md:grid-cols-2">
          {animacje.map((a) => (
            <AnimacjaMarki key={a.plik} animacja={a} />
          ))}
        </div>
      </div>
    </section>
  );
}
