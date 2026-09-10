// Zastrzeżenie prawne dla stron poradnikowych (YMYL). Jeden kształt na wszystkich
// stronach — treść informacyjna, nie porada prawna, wskazanie odpowiedzialnego.
export default function ZastrzezeniePrawne() {
  return (
    <p className="max-w-3xl mx-auto px-4 mt-12 mb-4 text-xs text-[var(--color-text-muted)]">
      Artykuł ma charakter informacyjny i nie stanowi porady prawnej w indywidualnej
      sprawie. e-kancelaria.app nie jest kancelarią adwokacką ani radcowską — jest
      platformą pomocy prawnej online prowadzoną przez Danaco Holding Group Sp. z o.o.
      Stan prawny może ulec zmianie; w sprawie z terminem procesowym skonsultuj się z prawnikiem.
    </p>
  );
}
