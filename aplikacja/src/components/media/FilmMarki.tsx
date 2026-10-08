import type { Film } from "@/data/media";

// Film z kontrolkami i napisami; bez autoodtwarzania, wczytywany dopiero po kliknięciu.
export default function FilmMarki({ film, naglowek }: { film: Film; naglowek?: string }) {
  return (
    <section className="py-16" aria-label={film.opis}>
      <div className="mx-auto max-w-4xl px-6">
        {naglowek && (
          <h2 className="mb-6 font-serif text-2xl md:text-3xl text-[var(--color-text-primary,#0C1F14)]">{naglowek}</h2>
        )}
        <figure>
          <div className="relative w-full overflow-hidden rounded-2xl bg-[#0C1F14] aspect-video">
            <video
              className="absolute inset-0 h-full w-full"
              controls
              playsInline
              preload="none"
              poster={`${film.plik}.jpg`}
              aria-label={film.opis}
            >
              <source src={`${film.plik}.webm`} type="video/webm" />
              <source src={`${film.plik}.mp4`} type="video/mp4" />
              <track kind="captions" src={`${film.plik}.vtt`} srcLang="pl" label="Polski" default />
            </video>
          </div>
          <figcaption className="mt-3 text-sm text-[var(--color-text-secondary,#5b6159)]">
            {film.podpis} ({film.sekundy} s, z napisami)
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
