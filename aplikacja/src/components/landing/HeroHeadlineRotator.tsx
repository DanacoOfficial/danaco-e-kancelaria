"use client";

import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { headlines } from "@/data/hero-headlines";

export default function HeroHeadlineRotator() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const timeout = setTimeout(() => {
      const interval = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % headlines.length);
      }, 5000);
      return () => clearInterval(interval);
    }, 3000);
    return () => clearTimeout(timeout);
  }, []);

  const headline = headlines[currentIndex];

  return (
    <div className="min-h-[280px] md:min-h-[360px]">
      <AnimatePresence mode="wait">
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
