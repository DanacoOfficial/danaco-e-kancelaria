import { useCallback, useId, useRef, useState } from "react";

export interface FileDropProps {
  maksPlikow?: number;
  maksMB?: number;
  typy?: string[];
  etykieta?: string;
  onZmiana?: (pliki: File[]) => void;
}

const DOMYSLNE_TYPY = ["application/pdf", "image/jpeg", "image/png"];

// Odnośnik "wybierz z dysku" leży wewnątrz zdania i korzysta z wyłączenia dla celów
// osadzonych w tekście (WCAG 2.5.8). Oznaczenie data-pole-inline czyni je jawnym w kontroli.

function opisTypow(typy: string[]): string {
  return typy.map((t) => t.split("/")[1].toUpperCase().replace("JPEG", "JPG")).join(" · ");
}

function rozmiar(bajty: number): string {
  return bajty >= 1_048_576
    ? `${(bajty / 1_048_576).toFixed(1).replace(".", ",")} MB`
    : `${Math.max(1, Math.round(bajty / 1024))} kB`;
}

export function FileDrop({
  maksPlikow = 10,
  maksMB = 20,
  typy = DOMYSLNE_TYPY,
  etykieta = "Wgraj dokumenty",
  onZmiana,
}: FileDropProps) {
  const [pliki, setPliki] = useState<File[]>([]);
  const [blad, setBlad] = useState<string | null>(null);
  const [nadPolem, setNadPolem] = useState(false);
  const wejscie = useRef<HTMLInputElement>(null);
  const id = useId();

  const przyjmij = useCallback(
    (nowe: FileList | null) => {
      if (!nowe) return;
      const lista = Array.from(nowe);
      const zlyTyp = lista.find((p) => !typy.includes(p.type));
      if (zlyTyp) {
        setBlad(`Plik ${zlyTyp.name} ma nieobsługiwany format. Przyjmujemy ${opisTypow(typy)}.`);
        return;
      }
      const zaDuzy = lista.find((p) => p.size > maksMB * 1_048_576);
      if (zaDuzy) {
        setBlad(`Plik ${zaDuzy.name} przekracza ${maksMB} MB. Podziel go albo zmniejsz rozdzielczość skanu.`);
        return;
      }
      const razem = [...pliki, ...lista].slice(0, maksPlikow);
      if (pliki.length + lista.length > maksPlikow) {
        setBlad(`Możesz wgrać najwyżej ${maksPlikow} plików. Przyjęliśmy pierwsze ${maksPlikow}.`);
      } else {
        setBlad(null);
      }
      setPliki(razem);
      onZmiana?.(razem);
    },
    [pliki, typy, maksMB, maksPlikow, onZmiana],
  );

  const usun = (i: number) => {
    const razem = pliki.filter((_, j) => j !== i);
    setPliki(razem);
    setBlad(null);
    onZmiana?.(razem);
  };

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold">
        {etykieta}
      </label>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setNadPolem(true);
        }}
        onDragLeave={() => setNadPolem(false)}
        onDrop={(e) => {
          e.preventDefault();
          setNadPolem(false);
          przyjmij(e.dataTransfer.files);
        }}
        className={`mt-2 rounded-[var(--promien-przycisku)] border-2 border-dashed p-6 text-center transition-colors duration-[var(--czas-2)] ${
          nadPolem
            ? "border-[var(--marka)] bg-[var(--tlo-marka-subtelne)]"
            : "border-[var(--obramowanie-pola)] bg-[var(--tlo-powierzchni-2)]"
        }`}
      >
        <input
          ref={wejscie}
          id={id}
          type="file"
          multiple
          accept={typy.join(",")}
          className="sr-only"
          onChange={(e) => przyjmij(e.target.files)}
          aria-describedby={`${id}-opis`}
        />
        <p className="text-sm text-[var(--tekst-uzupelniajacy)]">
          Przeciągnij pliki albo{" "}
          <button
            type="button"
            data-pole-inline="true"
            onClick={() => wejscie.current?.click()}
            className="font-semibold text-[var(--marka-mocna)] underline underline-offset-2 focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_var(--tlo-powierzchni),0_0_0_4px_var(--marka)]"
          >
            wybierz z dysku
          </button>
        </p>
        <p id={`${id}-opis`} className="mt-1 font-mono text-[11px] text-[var(--tekst-etykiety)]">
          {opisTypow(typy)} · do {maksPlikow} plików · maks. {maksMB} MB każdy
        </p>
      </div>

      <p aria-live="polite" className="sr-only">
        {pliki.length === 0 ? "Nie wybrano plików" : `Wybrano ${pliki.length} z ${maksPlikow}`}
      </p>

      {blad && (
        <p role="alert" className="mt-2 text-sm text-[var(--stan-blad)]">
          {blad}
        </p>
      )}

      {pliki.length > 0 && (
        <ul className="mt-3 divide-y divide-[var(--obramowanie-subtelne)] border-t border-[var(--obramowanie-subtelne)]">
          {pliki.map((p, i) => (
            <li key={`${p.name}-${i}`} className="flex items-center justify-between gap-3 py-2.5">
              <span className="min-w-0 truncate text-sm">{p.name}</span>
              <span className="shrink-0 font-mono text-[11px] text-[var(--tekst-etykiety)]">{rozmiar(p.size)}</span>
              <button
                type="button"
                onClick={() => usun(i)}
                aria-label={`Usuń plik ${p.name}`}
                className="min-h-[44px] shrink-0 px-2 text-sm text-[var(--marka-mocna)] underline underline-offset-2 focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_var(--tlo-powierzchni),0_0_0_4px_var(--marka)]"
              >
                Usuń
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
