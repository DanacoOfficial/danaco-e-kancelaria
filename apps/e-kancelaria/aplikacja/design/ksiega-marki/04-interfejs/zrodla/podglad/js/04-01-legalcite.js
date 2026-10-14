import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
// Każde twierdzenie w analizie ma źródło; ten komponent jest jedynym sposobem jego zapisu.
export function LegalCite({ przepis, orzeczenie, sad, data, sygnatura, teza }) {
    const zrodlo = [sad, data, sygnatura].filter(Boolean).join(", ");
    return (_jsxs("cite", { className: "block not-italic border-l-2 border-[var(--akcent-dzialanie)] pl-4", children: [przepis && _jsx("span", { className: "block font-mono text-[13px] text-[var(--tekst-podstawowy)]", children: przepis }), (orzeczenie || zrodlo) && (_jsxs("span", { className: "mt-1 block font-mono text-[12px] text-[var(--tekst-uzupelniajacy)]", children: [orzeczenie ? `${orzeczenie} ` : "", zrodlo] })), teza && _jsx("span", { className: "mt-2 block text-sm text-[var(--tekst-uzupelniajacy)]", children: teza })] }));
}
