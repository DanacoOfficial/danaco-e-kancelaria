import type { HTMLAttributes, ReactNode } from "react";

type Wariant = "domyslna" | "wyrozniona" | "ciemna" | "plaska";

export interface CardProps extends HTMLAttributes<HTMLElement> {
  wariant?: Wariant;
  tytul?: ReactNode;
  nadtytul?: ReactNode;
  stopka?: ReactNode;
}

const BAZA = "rounded-[var(--promien-karty)] p-6";

const WARIANTY: Record<Wariant, string> = {
  domyslna: "bg-[var(--karta-tlo)] border border-[var(--karta-obramowanie)]",
  wyrozniona: "bg-[var(--karta-tlo)] border border-[var(--akcent-dzialanie)]",
  ciemna: "bg-[var(--tlo-hero)] text-[var(--tekst-na-ciemnym)] border border-transparent",
  plaska: "bg-[var(--tlo-powierzchni-2)] border border-transparent",
};

// Na tle ciemnym tekst uzupełniający dziedziczy barwę z wariantu, nie z tokenu tła jasnego.
const TRESC: Record<Wariant, string> = {
  domyslna: "text-[var(--tekst-uzupelniajacy)]",
  wyrozniona: "text-[var(--tekst-uzupelniajacy)]",
  ciemna: "text-[color-mix(in_srgb,var(--tekst-na-ciemnym)_80%,transparent)]",
  plaska: "text-[var(--tekst-uzupelniajacy)]",
};

export function Card({
  wariant = "domyslna",
  tytul,
  nadtytul,
  stopka,
  children,
  className = "",
  ...reszta
}: CardProps) {
  return (
    <article className={`${BAZA} ${WARIANTY[wariant]} ${className}`} {...reszta}>
      {nadtytul && (
        <p className={`font-mono text-[11px] uppercase tracking-[0.16em] ${
          wariant === "ciemna" ? "text-[var(--akcent-tekst-na-ciemnym)]" : "text-[var(--akcent-tekst-na-jasnym)]"
        }`}>
          {nadtytul}
        </p>
      )}
      {tytul && <h3 className="mt-2 font-display text-xl font-semibold">{tytul}</h3>}
      {children && <div className={`mt-2 text-sm ${TRESC[wariant]}`}>{children}</div>}
      {stopka && <div className="mt-6 border-t border-[var(--obramowanie-subtelne)] pt-4">{stopka}</div>}
    </article>
  );
}
