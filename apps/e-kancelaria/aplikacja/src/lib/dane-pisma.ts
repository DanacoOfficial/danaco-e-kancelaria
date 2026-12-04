// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// Dane stron do komparycji pisma procesowego (od 07.10.2026): formularz w kreatorze i na stronie wyniku.
// Wszystko opcjonalne. Reguły są te same co w Workerze (worker/src/lib/dane-pisma.ts), który waliduje ostatecznie;
// tu służą do podpowiedzi przy polach. PESEL trafia tylko do pliku PDF pisma — nie do modelu AI.

export interface DanePisma {
  klient?: { imie_nazwisko?: string; adres?: string; kod_pocztowy?: string; miejscowosc?: string; pesel?: string };
  strona_przeciwna?: { nazwa?: string; adres?: string };
  sygnatura?: string;
}

export interface FormularzDanePisma {
  imieNazwisko: string;
  adres: string;
  kodPocztowy: string;
  miejscowosc: string;
  pesel: string;
  przeciwnaNazwa: string;
  przeciwnaAdres: string;
  sygnatura: string;
}

export type PoleDanychPisma = keyof FormularzDanePisma;
export type BledyDanychPisma = Partial<Record<PoleDanychPisma, string>>;

export const PUSTY_FORMULARZ_DANYCH_PISMA: FormularzDanePisma = {
  imieNazwisko: "", adres: "", kodPocztowy: "", miejscowosc: "", pesel: "",
  przeciwnaNazwa: "", przeciwnaAdres: "", sygnatura: "",
};

const ZAKAZANE = /[<>{}[\]\\`]/;
const SYGNATURA = /^(?=.*\d)[\p{L}\p{N} ./()-]{3,60}$/u;
const MIEJSCOWOSC = /^[\p{L}][\p{L}\p{N} .'’-]{1,79}$/u;
const WAGI_PESEL = [1, 3, 7, 9, 1, 3, 7, 9, 1, 3];

export function peselPoprawny(pesel: string): boolean {
  if (!/^\d{11}$/.test(pesel)) return false;
  const suma = WAGI_PESEL.reduce((s, w, i) => s + w * Number(pesel[i]), 0);
  return (10 - (suma % 10)) % 10 === Number(pesel[10]);
}

const czysc = (t: string) => t.normalize("NFC").replace(/\s+/g, " ").trim();

function tekst(wartosc: string, opis: string, maks: number, min: number): string | undefined {
  const t = czysc(wartosc);
  if (!t) return undefined;
  if (t.length > maks) return `${opis}: najwyżej ${maks} znaków.`;
  if (t.length < min) return `${opis}: za krótkie.`;
  if (ZAKAZANE.test(t)) return `${opis}: niedozwolone znaki (< > { } [ ] \\ \`).`;
  return undefined;
}

/** Błędy pól formularza; puste pola nie są błędem. */
export function walidujFormularzDanychPisma(f: FormularzDanePisma): BledyDanychPisma {
  const bledy: BledyDanychPisma = {};
  const ustaw = (pole: PoleDanychPisma, blad: string | undefined) => { if (blad) bledy[pole] = blad; };
  ustaw("imieNazwisko", tekst(f.imieNazwisko, "Imię i nazwisko", 120, 2));
  ustaw("adres", tekst(f.adres, "Adres", 120, 3));
  ustaw("miejscowosc", tekst(f.miejscowosc, "Miejscowość", 80, 2)
    ?? (czysc(f.miejscowosc) && !MIEJSCOWOSC.test(czysc(f.miejscowosc)) ? "Nieprawidłowa nazwa miejscowości." : undefined));
  const kod = czysc(f.kodPocztowy);
  if (kod && !/^\d{2}-?\d{3}$/.test(kod)) bledy.kodPocztowy = "Kod pocztowy w formacie 00-000.";
  const pesel = czysc(f.pesel).replace(/[\s-]/g, "");
  if (pesel && !peselPoprawny(pesel)) bledy.pesel = "Nieprawidłowy numer PESEL (11 cyfr).";
  ustaw("przeciwnaNazwa", tekst(f.przeciwnaNazwa, "Nazwa strony przeciwnej", 200, 2));
  ustaw("przeciwnaAdres", tekst(f.przeciwnaAdres, "Adres strony przeciwnej", 200, 3));
  const sygnatura = czysc(f.sygnatura);
  ustaw("sygnatura", tekst(f.sygnatura, "Sygnatura akt", 60, 3)
    ?? (sygnatura && !SYGNATURA.test(sygnatura) ? "Sygnatura akt, np. VI Nc-e 1234567/26." : undefined));
  return bledy;
}

export function formularzPusty(f: FormularzDanePisma): boolean {
  return Object.values(f).every((v) => !v.trim());
}

/** Obiekt do wysłania do Workera: tylko wypełnione pola; null, gdy klient niczego nie podał. */
export function danePismaDoWyslania(f: FormularzDanePisma): DanePisma | null {
  const pole = (v: string) => czysc(v) || undefined;
  const kod = pole(f.kodPocztowy);
  const klient = bezPustych({
    imie_nazwisko: pole(f.imieNazwisko),
    adres: pole(f.adres),
    kod_pocztowy: kod && /^\d{5}$/.test(kod) ? `${kod.slice(0, 2)}-${kod.slice(2)}` : kod,
    miejscowosc: pole(f.miejscowosc),
    pesel: pole(f.pesel)?.replace(/[\s-]/g, ""),
  });
  const przeciwna = bezPustych({ nazwa: pole(f.przeciwnaNazwa), adres: pole(f.przeciwnaAdres) });
  return bezPustych({ klient, strona_przeciwna: przeciwna, sygnatura: pole(f.sygnatura) }) ?? null;
}

/** Formularz z danych zapisanych przy sprawie (np. po odczycie wyniku). */
export function formularzZDanychPisma(d: DanePisma | null | undefined): FormularzDanePisma {
  return {
    imieNazwisko: d?.klient?.imie_nazwisko ?? "",
    adres: d?.klient?.adres ?? "",
    kodPocztowy: d?.klient?.kod_pocztowy ?? "",
    miejscowosc: d?.klient?.miejscowosc ?? "",
    pesel: d?.klient?.pesel ?? "",
    przeciwnaNazwa: d?.strona_przeciwna?.nazwa ?? "",
    przeciwnaAdres: d?.strona_przeciwna?.adres ?? "",
    sygnatura: d?.sygnatura ?? "",
  };
}

function bezPustych<T extends object>(o: T): T | undefined {
  const wynik = Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ""));
  return Object.keys(wynik).length ? (wynik as T) : undefined;
}

/** Formularz bez numeru PESEL — do zapisu w pamięci przeglądarki (PESEL tam nie trafia). */
export function formularzBezPesel(f: FormularzDanePisma): Omit<FormularzDanePisma, "pesel"> {
  return Object.fromEntries(Object.entries(f).filter(([k]) => k !== "pesel")) as Omit<FormularzDanePisma, "pesel">;
}
