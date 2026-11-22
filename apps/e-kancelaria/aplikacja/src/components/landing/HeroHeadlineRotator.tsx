// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState, useEffect } from "react";
import { useReducedMotion } from "framer-motion";
import { headlines } from "@/data/hero-headlines";

/** Rotacja po 3 s, potem co 5 s; zwrócona funkcja zatrzymuje oba zegary, także po starcie interwału. */
export function zaplanujRotacje(nastepny: () => void, opoznienieMs = 3000, odstepMs = 5000): () => void {
  let interval: ReturnType<typeof setInterval> | undefined;
  const timeout = setTimeout(() => {
    interval = setInterval(nastepny, odstepMs);
  }, opoznienieMs);
  return () => {
    clearTimeout(timeout);
    if (interval !== undefined) clearInterval(interval);
  };
}

export default function HeroHeadlineRotator() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const ograniczonyRuch = useReducedMotion();

  // Przy ograniczonym ruchu (prefers-reduced-motion) nagłówek się nie zmienia sam.
  useEffect(() => {
    if (ograniczonyRuch) return;
    return zaplanujRotacje(() => setCurrentIndex((prev) => (prev + 1) % headlines.length));
  }, [ograniczonyRuch]);

  return (
    // Wszystkie nagłówki leżą w jednej komórce siatki, więc wysokość wyznacza najdłuższy (bez min-h i skoku układu).
    <div className="grid">
      {headlines.map((headline, i) => {
        const aktywny = i === currentIndex;
        return (
          <div
            key={headline.main}
            aria-hidden={aktywny ? undefined : true}
            className={`[grid-area:1/1] transition-opacity duration-[600ms] ease-out ${aktywny ? "opacity-100" : "opacity-0 pointer-events-none select-none"}`}
          >
            {/* Rotating visual hook — NOT an h1 (the stable SEO h1 lives in HeroSection).
                Uses <p> so Google sees one canonical H1 and isn't confused by a rotating one. */}
            <p
              aria-hidden="true"
              className="text-5xl md:text-7xl lg:text-[5.5rem] font-bold leading-[1.05] mb-6 font-display"
            >
              <span className="block text-[var(--color-text-light)]">
                {headline.main}
              </span>
              <span className="block text-[var(--color-brand-gold)]">
                {headline.accent}
              </span>
            </p>
            <p className="text-lg md:text-xl lg:text-2xl text-[var(--color-text-light-secondary)] max-w-3xl leading-relaxed">
              {headline.desc}
            </p>
          </div>
        );
      })}
    </div>
  );
}
