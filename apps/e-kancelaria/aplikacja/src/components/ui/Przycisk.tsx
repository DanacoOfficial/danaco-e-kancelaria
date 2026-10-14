import type { ButtonHTMLAttributes, ReactNode } from "react";

/**
 * Jeden przycisk zamiast 53 lancuchow klas rozsianych po widokach (ksiega marki,
 * migracja 4). Trzy odmiany w trzech rozmiarach; reszta widokow przechodzi na
 * ten komponent przy okazji dotykania plikow, nie osobnym zadaniem.
 */
type Odmiana = "glowny" | "kontur" | "cichy";
type Rozmiar = "maly" | "sredni" | "duzy";

const ODMIANY: Record<Odmiana, string> = {
  glowny:
    "bg-[var(--color-brand-primary)] text-white hover:bg-[var(--color-brand-primary-hover)]",
  kontur:
    "border-2 border-[var(--color-brand-primary)] text-[var(--color-brand-primary)] hover:bg-[var(--color-bg-page)]",
  cichy:
    "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-2)]",
};

const ROZMIARY: Record<Rozmiar, string> = {
  maly: "px-3 py-1.5 text-xs",
  sredni: "px-4 py-2 text-sm",
  duzy: "px-5 py-3 text-sm",
};

export interface PrzyciskProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  odmiana?: Odmiana;
  rozmiar?: Rozmiar;
  children: ReactNode;
}

export default function Przycisk({
  odmiana = "glowny",
  rozmiar = "sredni",
  className = "",
  type = "button",
  children,
  ...reszta
}: PrzyciskProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 rounded-[var(--radius-button)] font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${ODMIANY[odmiana]} ${ROZMIARY[rozmiar]} ${className}`}
      {...reszta}
    >
      {children}
    </button>
  );
}
