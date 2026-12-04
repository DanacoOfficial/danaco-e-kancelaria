// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
import { adresMedium, type Film } from "@/data/media";

// Film poradnika w treści artykułu: kontrolki, bez autoodtwarzania, wczytywany dopiero po kliknięciu; napisy są też wypalone w obrazie.
export default function FilmPoradnika({ film, className = "my-10" }: { film: Film; className?: string }) {
  const minuty = Math.floor(film.sekundy / 60);
  const sekundy = film.sekundy % 60;
  return (
    <figure className={className}>
      <div className="relative w-full overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-brand-900)] aspect-video">
        <video
          className="absolute inset-0 h-full w-full"
          controls
          playsInline
          preload="none"
          poster={adresMedium(film.plik, "jpg")}
          aria-label={film.opis}
        >
          <source src={adresMedium(film.plik, "mp4")} type="video/mp4" />
          <track kind="captions" src={adresMedium(film.plik, "vtt")} srcLang="pl" label="Polski" />
        </video>
      </div>
      <figcaption className="mt-3 text-sm text-[var(--color-text-secondary)]">
        {film.podpis} ({minuty} min {sekundy} s, lektor i napisy).      </figcaption>
    </figure>
  );
}
