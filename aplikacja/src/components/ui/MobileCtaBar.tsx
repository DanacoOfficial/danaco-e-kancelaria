"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { X, ArrowRight } from "lucide-react";

export default function MobileCtaBar() {
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!dismissed) setVisible(true);
    }, 2000);
    return () => clearTimeout(timer);
  }, [dismissed]);

  if (dismissed || !visible) return null;

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 animate-fade-up">
      {/* Soft shadow gradient above bar */}
      <div className="h-8 bg-gradient-to-t from-black/10 to-transparent pointer-events-none" />
      <div className="bg-[var(--color-brand-dark)] border-t border-white/10 px-4 py-3 flex items-center gap-3">
        <Link
          href="/zgloszenie"
          className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-[var(--color-brand-gold-dark)] text-white font-bold text-[15px] shadow-lg active:scale-95 transition-transform"
        >
          Rozpocznij analizę · od 149 zł
          <ArrowRight size={16} />
        </Link>
        <button
          onClick={() => { setDismissed(true); setVisible(false); }}
          aria-label="Zamknij"
          className="p-2 rounded-lg text-white/50 hover:text-white transition-colors shrink-0"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
}
