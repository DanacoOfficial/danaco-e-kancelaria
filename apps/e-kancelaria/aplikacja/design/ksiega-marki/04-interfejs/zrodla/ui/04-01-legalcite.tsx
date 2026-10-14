export interface LegalCiteProps {
  przepis?: string;
  orzeczenie?: string;
  sad?: string;
  data?: string;
  sygnatura?: string;
  teza?: string;
}

// Każde twierdzenie w analizie ma źródło; ten komponent jest jedynym sposobem jego zapisu.
export function LegalCite({ przepis, orzeczenie, sad, data, sygnatura, teza }: LegalCiteProps) {
  const zrodlo = [sad, data, sygnatura].filter(Boolean).join(", ");
  return (
    <cite className="block not-italic border-l-2 border-[var(--akcent-dzialanie)] pl-4">
      {przepis && <span className="block font-mono text-[13px] text-[var(--tekst-podstawowy)]">{przepis}</span>}
      {(orzeczenie || zrodlo) && (
        <span className="mt-1 block font-mono text-[12px] text-[var(--tekst-uzupelniajacy)]">
          {orzeczenie ? `${orzeczenie} ` : ""}
          {zrodlo}
        </span>
      )}
      {teza && <span className="mt-2 block text-sm text-[var(--tekst-uzupelniajacy)]">{teza}</span>}
    </cite>
  );
}
