import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Badge } from "./Badge.js";
const STANY = {
    przyjeta: { etykieta: "Przyjęta", barwa: "neutralna" },
    "w-toku": { etykieta: "W toku", barwa: "informacja" },
    gotowa: { etykieta: "Gotowa", barwa: "marka" },
    zamknieta: { etykieta: "Zamknięta", barwa: "neutralna" },
};
// Termin nie jest ozdobą karty — decyduje o kolejności działania, więc ma własną hierarchię.
function pilnosc(dni) {
    if (dni <= 3)
        return { klasa: "text-[var(--stan-blad)]", opis: "termin krytyczny" };
    if (dni <= 7)
        return { klasa: "text-[var(--akcent-tekst-na-jasnym)]", opis: "termin bliski" };
    return { klasa: "text-[var(--marka-mocna)]", opis: "termin odległy" };
}
export function CaseCard({ sygnatura, tytul, sad, stan, terminDni, dataTerminu, akcja }) {
    const s = STANY[stan];
    const p = terminDni !== undefined ? pilnosc(terminDni) : null;
    return (_jsxs("article", { className: "rounded-[var(--promien-karty)] border border-[var(--karta-obramowanie)] bg-[var(--karta-tlo)] p-6", children: [_jsxs("div", { className: "flex items-start justify-between gap-4", children: [_jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: "font-mono text-[11px] tracking-[0.1em] text-[var(--tekst-etykiety)]", children: sygnatura }), _jsx("h3", { className: "mt-1.5 font-display text-xl font-semibold", children: tytul }), sad && _jsx("p", { className: "mt-1 text-sm text-[var(--tekst-uzupelniajacy)]", children: sad })] }), _jsx(Badge, { barwa: s.barwa, children: s.etykieta })] }), p && terminDni !== undefined && (_jsxs("div", { className: "mt-5 flex items-baseline gap-3 border-t border-[var(--obramowanie-subtelne)] pt-4", children: [_jsxs("span", { className: `font-display text-3xl font-semibold leading-none ${p.klasa}`, children: [terminDni, " dni"] }), _jsxs("span", { className: "text-sm text-[var(--tekst-uzupelniajacy)]", children: [p.opis, dataTerminu ? ` · do ${dataTerminu}` : ""] })] })), akcja && _jsx("div", { className: "mt-5", children: akcja })] }));
}
