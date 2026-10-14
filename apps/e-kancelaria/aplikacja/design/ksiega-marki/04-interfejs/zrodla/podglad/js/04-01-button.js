import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { forwardRef } from "react";
const BAZA = "inline-flex items-center justify-center gap-2 font-semibold leading-none " +
    "rounded-[var(--promien-przycisku)] border " +
    "transition-colors duration-[var(--czas-2)] ease-[var(--krzywa-domyslna)] " +
    "focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_var(--tlo-powierzchni),0_0_0_4px_var(--marka)] " +
    "disabled:cursor-not-allowed disabled:bg-[var(--neutral-300)] " +
    "disabled:text-[var(--neutral-600)] disabled:!border-transparent";
// Etykieta na złocie bazowym daje 3,23 : 1. Wariant primary używa stopnia 700 (4,74 : 1).
const WARIANTY = {
    primary: "border-transparent bg-[var(--przycisk-glowny-tlo)] text-[var(--przycisk-glowny-etykieta)] " +
        "hover:bg-[var(--przycisk-glowny-tlo-hover)]",
    secondary: "bg-transparent border-[var(--przycisk-drugorzedny-obramowanie)] " +
        "text-[var(--przycisk-drugorzedny-etykieta)] hover:bg-[var(--tlo-marka-subtelne)]",
    ghost: "border-transparent bg-transparent text-[var(--marka-mocna)] " +
        "hover:text-[var(--marka-hover)] hover:underline",
};
// Wysokość każdego rozmiaru >= 44 px — wymóg WCAG 2.5.5.
const ROZMIARY = {
    sm: "min-h-[44px] px-4 text-sm",
    md: "min-h-[48px] px-5 text-base",
    lg: "min-h-[56px] px-7 text-lg",
};
export const Button = forwardRef(function Button({ wariant = "secondary", rozmiar = "md", ikona, wTrakcie = false, disabled, children, className = "", ...reszta }, ref) {
    return (_jsxs("button", { ref: ref, type: reszta.type ?? "button", disabled: disabled || wTrakcie, "aria-busy": wTrakcie || undefined, className: `${BAZA} ${WARIANTY[wariant]} ${ROZMIARY[rozmiar]} ${className}`, ...reszta, children: [wTrakcie ? _jsx(Wskaznik, {}) : ikona, children] }));
});
function Wskaznik() {
    return (_jsx("span", { "aria-hidden": "true", className: "h-4 w-4 shrink-0 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" }));
}
