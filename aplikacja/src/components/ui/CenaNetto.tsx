export function DopisekNetto({ className = "" }: { className?: string }) {
  return (
    <small className={`ml-1 align-baseline text-[0.62em] font-normal leading-none whitespace-nowrap opacity-75 ${className}`}>
      cena netto
    </small>
  );
}

interface Props {
  kwota: string;
  className?: string;
  /** Atrybut `data-gold` stylów modułowych. */
  zlota?: boolean;
}

/** Kwota z cennika z dopiskiem „cena netto”; VAT i brutto pokazuje koszyk. */
export default function CenaNetto({ kwota, className = "", zlota }: Props) {
  return (
    <span className={className} data-gold={zlota === undefined ? undefined : String(zlota)}>
      {kwota}
      <DopisekNetto />
    </span>
  );
}
