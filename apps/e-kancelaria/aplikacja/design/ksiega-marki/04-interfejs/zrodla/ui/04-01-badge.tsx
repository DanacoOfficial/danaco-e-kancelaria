import type { HTMLAttributes } from "react";

type Barwa = "neutralna" | "marka" | "akcent" | "blad" | "informacja";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  barwa?: Barwa;
}

const BAZA =
  "inline-flex items-center rounded-full px-2.5 py-1 " +
  "text-[11px] font-bold uppercase tracking-[0.05em] leading-none whitespace-nowrap";

const BARWY: Record<Barwa, string> = {
  neutralna: "bg-[var(--tlo-powierzchni-2)] text-[var(--tekst-uzupelniajacy)] border border-[var(--obramowanie-subtelne)]",
  marka: "bg-[var(--tlo-marka-subtelne)] text-[var(--marka-mocna)]",
  akcent: "bg-[var(--tlo-akcent-subtelne)] text-[var(--akcent-tekst-na-jasnym)]",
  blad: "bg-[var(--tlo-blad-subtelne)] text-[var(--plakietka-blad-etykieta)]",
  informacja: "bg-[var(--tlo-informacja-subtelne)] text-[var(--marka-mocna)]",
};

// Barwa nie niesie znaczenia samodzielnie — etykieta tekstowa jest wymagana (WCAG 1.4.1).
export function Badge({ barwa = "neutralna", className = "", children, ...reszta }: BadgeProps) {
  return (
    <span className={`${BAZA} ${BARWY[barwa]} ${className}`} {...reszta}>
      {children}
    </span>
  );
}
