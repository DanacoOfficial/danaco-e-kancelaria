import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useCallback, useId, useRef, useState } from "react";
const DOMYSLNE_TYPY = ["application/pdf", "image/jpeg", "image/png"];
// Odnośnik "wybierz z dysku" leży wewnątrz zdania i korzysta z wyłączenia dla celów
// osadzonych w tekście (WCAG 2.5.8). Oznaczenie data-pole-inline czyni je jawnym w kontroli.
function opisTypow(typy) {
    return typy.map((t) => t.split("/")[1].toUpperCase().replace("JPEG", "JPG")).join(" · ");
}
function rozmiar(bajty) {
    return bajty >= 1048576
        ? `${(bajty / 1048576).toFixed(1).replace(".", ",")} MB`
        : `${Math.max(1, Math.round(bajty / 1024))} kB`;
}
export function FileDrop({ maksPlikow = 10, maksMB = 20, typy = DOMYSLNE_TYPY, etykieta = "Wgraj dokumenty", onZmiana, }) {
    const [pliki, setPliki] = useState([]);
    const [blad, setBlad] = useState(null);
    const [nadPolem, setNadPolem] = useState(false);
    const wejscie = useRef(null);
    const id = useId();
    const przyjmij = useCallback((nowe) => {
        if (!nowe)
            return;
        const lista = Array.from(nowe);
        const zlyTyp = lista.find((p) => !typy.includes(p.type));
        if (zlyTyp) {
            setBlad(`Plik ${zlyTyp.name} ma nieobsługiwany format. Przyjmujemy ${opisTypow(typy)}.`);
            return;
        }
        const zaDuzy = lista.find((p) => p.size > maksMB * 1048576);
        if (zaDuzy) {
            setBlad(`Plik ${zaDuzy.name} przekracza ${maksMB} MB. Podziel go albo zmniejsz rozdzielczość skanu.`);
            return;
        }
        const razem = [...pliki, ...lista].slice(0, maksPlikow);
        if (pliki.length + lista.length > maksPlikow) {
            setBlad(`Możesz wgrać najwyżej ${maksPlikow} plików. Przyjęliśmy pierwsze ${maksPlikow}.`);
        }
        else {
            setBlad(null);
        }
        setPliki(razem);
        onZmiana?.(razem);
    }, [pliki, typy, maksMB, maksPlikow, onZmiana]);
    const usun = (i) => {
        const razem = pliki.filter((_, j) => j !== i);
        setPliki(razem);
        setBlad(null);
        onZmiana?.(razem);
    };
    return (_jsxs("div", { children: [_jsx("label", { htmlFor: id, className: "block text-sm font-semibold", children: etykieta }), _jsxs("div", { onDragOver: (e) => {
                    e.preventDefault();
                    setNadPolem(true);
                }, onDragLeave: () => setNadPolem(false), onDrop: (e) => {
                    e.preventDefault();
                    setNadPolem(false);
                    przyjmij(e.dataTransfer.files);
                }, className: `mt-2 rounded-[var(--promien-przycisku)] border-2 border-dashed p-6 text-center transition-colors duration-[var(--czas-2)] ${nadPolem
                    ? "border-[var(--marka)] bg-[var(--tlo-marka-subtelne)]"
                    : "border-[var(--obramowanie-pola)] bg-[var(--tlo-powierzchni-2)]"}`, children: [_jsx("input", { ref: wejscie, id: id, type: "file", multiple: true, accept: typy.join(","), className: "sr-only", onChange: (e) => przyjmij(e.target.files), "aria-describedby": `${id}-opis` }), _jsxs("p", { className: "text-sm text-[var(--tekst-uzupelniajacy)]", children: ["Przeci\u0105gnij pliki albo", " ", _jsx("button", { type: "button", "data-pole-inline": "true", onClick: () => wejscie.current?.click(), className: "font-semibold text-[var(--marka-mocna)] underline underline-offset-2 focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_var(--tlo-powierzchni),0_0_0_4px_var(--marka)]", children: "wybierz z dysku" })] }), _jsxs("p", { id: `${id}-opis`, className: "mt-1 font-mono text-[11px] text-[var(--tekst-etykiety)]", children: [opisTypow(typy), " \u00B7 do ", maksPlikow, " plik\u00F3w \u00B7 maks. ", maksMB, " MB ka\u017Cdy"] })] }), _jsx("p", { "aria-live": "polite", className: "sr-only", children: pliki.length === 0 ? "Nie wybrano plików" : `Wybrano ${pliki.length} z ${maksPlikow}` }), blad && (_jsx("p", { role: "alert", className: "mt-2 text-sm text-[var(--stan-blad)]", children: blad })), pliki.length > 0 && (_jsx("ul", { className: "mt-3 divide-y divide-[var(--obramowanie-subtelne)] border-t border-[var(--obramowanie-subtelne)]", children: pliki.map((p, i) => (_jsxs("li", { className: "flex items-center justify-between gap-3 py-2.5", children: [_jsx("span", { className: "min-w-0 truncate text-sm", children: p.name }), _jsx("span", { className: "shrink-0 font-mono text-[11px] text-[var(--tekst-etykiety)]", children: rozmiar(p.size) }), _jsx("button", { type: "button", onClick: () => usun(i), "aria-label": `Usuń plik ${p.name}`, className: "min-h-[44px] shrink-0 px-2 text-sm text-[var(--marka-mocna)] underline underline-offset-2 focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_var(--tlo-powierzchni),0_0_0_4px_var(--marka)]", children: "Usu\u0144" })] }, `${p.name}-${i}`))) }))] }));
}
