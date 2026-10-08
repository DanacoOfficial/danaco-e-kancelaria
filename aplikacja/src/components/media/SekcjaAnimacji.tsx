import AnimacjaMarki from "@/components/media/AnimacjaMarki";
import type { Animacja } from "@/data/media";

// Animacja jako samodzielna sekcja strony (pełna szerokość kontenera).
export default function SekcjaAnimacji({ animacja, tlo = "var(--color-bg-page)" }: { animacja: Animacja; tlo?: string }) {
  return (
    <section className="py-12" style={{ background: tlo }}>
      <div className="mx-auto max-w-4xl px-6">
        <AnimacjaMarki animacja={animacja} className="my-0" />
      </div>
    </section>
  );
}
