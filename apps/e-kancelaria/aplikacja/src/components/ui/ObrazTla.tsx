// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Tło sekcji jako <picture> zamiast background-image z JPEG 270 KB (LCP 4,8 s na telefonie,
// audyt 07.10.2026). Warianty AVIF/WebP w public/tla: poziome 960–1920 px i pionowe kadry
// 540/810 px dla ekranów w orientacji pionowej. Nazwy z wersją — przy zmianie zdjęcia nowa wersja.

const KATALOG = "/tla/tlo-v1";

const POZIOME = [960, 1280, 1920];
const PIONOWE = [540, 810];

const zestaw = (szerokosci: number[], przedrostek: string, format: "avif" | "webp") =>
  szerokosci.map((w) => `${KATALOG}-${przedrostek}${w}.${format} ${w}w`).join(", ");

type Wlasciwosci = {
  /** Obraz będący elementem LCP: ładowany od razu i z wysokim priorytetem. */
  priorytet?: boolean;
  /** Wartość object-position, np. "center 60%". */
  pozycja?: string;
  /** Rozmiar wyświetlania dla poziomych wariantów (atrybut sizes). */
  rozmiary?: string;
};

export default function ObrazTla({ priorytet = false, pozycja = "center", rozmiary = "100vw" }: Wlasciwosci) {
  const pion = "(max-width: 767px) and (orientation: portrait)";
  return (
    <picture>
      <source media={pion} type="image/avif" srcSet={zestaw(PIONOWE, "p", "avif")} sizes="100vw" />
      <source media={pion} type="image/webp" srcSet={zestaw(PIONOWE, "p", "webp")} sizes="100vw" />
      <source type="image/avif" srcSet={zestaw(POZIOME, "", "avif")} sizes={rozmiary} />
      <source type="image/webp" srcSet={zestaw(POZIOME, "", "webp")} sizes={rozmiary} />
      <img
        src={`${KATALOG}-1280.webp`}
        alt=""
        aria-hidden="true"
        width={1920}
        height={1280}
        loading={priorytet ? "eager" : "lazy"}
        fetchPriority={priorytet ? "high" : "auto"}
        decoding={priorytet ? "sync" : "async"}
        className="absolute inset-0 h-full w-full object-cover"
        style={{ objectPosition: pozycja }}
      />
    </picture>
  );
}
