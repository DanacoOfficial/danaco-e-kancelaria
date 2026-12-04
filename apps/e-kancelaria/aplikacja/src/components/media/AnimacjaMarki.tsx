// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useEffect, useRef, useState } from "react";
import { adresMedium, type Animacja } from "@/data/media";

// Animacja ładowana dopiero w obszarze widoku; przy ograniczonym ruchu zostaje sam poster.
export default function AnimacjaMarki({ animacja, className = "" }: { animacja: Animacja; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [aktywna, setAktywna] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const obs = new IntersectionObserver(
      ([w]) => {
        if (w.isIntersecting) {
          setAktywna(true);
          el.play().catch(() => {});
        } else {
          el.pause();
        }
      },
      { rootMargin: "200px 0px" },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <figure className={`my-10 ${className}`}>
      <div className="relative w-full overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-brand-900)] aspect-video">
        <video
          ref={ref}
          className="absolute inset-0 h-full w-full object-cover"
          poster={adresMedium(animacja.plik, "jpg")}
          muted
          loop
          playsInline
          preload="none"
          aria-label={animacja.opis}
        >
          {aktywna && <source src={adresMedium(animacja.plik, "webm")} type="video/webm" />}
          {aktywna && <source src={adresMedium(animacja.plik, "mp4")} type="video/mp4" />}
        </video>
      </div>
      <figcaption className="mt-3 text-sm text-[var(--color-text-secondary)]">{animacja.podpis}</figcaption>
    </figure>
  );
}
