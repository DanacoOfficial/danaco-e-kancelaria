"use client";

import { useState, useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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

  const headline = headlines[currentIndex];

  return (
    <div className="min-h-[280px] md:min-h-[360px]">
      {/* initial={false}: pierwszy nagłówek jest widoczny już w HTML (bez JS i w pomiarze LCP), animowane są dopiero zmiany. */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={currentIndex}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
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
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
