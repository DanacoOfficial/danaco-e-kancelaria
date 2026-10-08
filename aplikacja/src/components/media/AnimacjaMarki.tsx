"use client";

import { useEffect, useRef, useState } from "react";
import type { Animacja } from "@/data/media";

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
      <div className="relative w-full overflow-hidden rounded-2xl border border-[var(--color-border-subtle,#e5e1d8)] bg-[#0C1F14] aspect-video">
        <video
          ref={ref}
          className="absolute inset-0 h-full w-full object-cover"
          poster={`${animacja.plik}.jpg`}
          muted
          loop
          playsInline
          preload="none"
          aria-label={animacja.opis}
        >
          {aktywna && <source src={`${animacja.plik}.webm`} type="video/webm" />}
          {aktywna && <source src={`${animacja.plik}.mp4`} type="video/mp4" />}
        </video>
      </div>
      <figcaption className="mt-3 text-sm text-[var(--color-text-secondary,#5b6159)]">{animacja.podpis}</figcaption>
    </figure>
  );
}
