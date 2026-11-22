// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Wiadomości do zamówień produktów spoza kreatora: abonamenty B2B, Pakiet rodzinny, LexArena, analiza VIP,
 * plany konta i kredyty wyszukiwarki AI.
 * Układ i kolory te same co w pozostałej poczcie serwisu (email-templates.ts).
 */
import { BRAND_PRIMARY, TEXT_MUTED, esc, layout } from "./email-templates";
import { opisKwoty, rozbicieCenyDoKasy, type Produkt, type Waluta } from "./produkty";
import { ADRES_STREFY_KLIENTA } from "./pochodzenie";

const FRONTEND = "https://e-kancelaria.app";

export interface DanePotwierdzeniaProduktu {
  zamowienieId: string;
  produkt: Produkt;
  kwotaGr: number;
  waluta: Waluta;
  rabat: string | null;
  zgodyAt: number | null;
  wersjaDokumentow: string | null;
  /** Odsyłacz do strony zamówienia (stan, dostęp). */
  link: string;
  /** Do kiedy trwa dostęp (LexArena); znacznik czasu w ms. */
  dostepDo?: number | null;
  /** Odsyłacz do sprawy VIP (wynik analizy). */
  linkSprawy?: string | null;
}

function dataPl(ts: number): string {
  return new Date(ts).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw", day: "numeric", month: "long", year: "numeric" });
}

/** Kwota z rozbiciem netto + VAT = brutto i okresem płatności („/ miesiąc”, „/ rok”) dla abonamentu. */
export function kwotaZOkresem(kwotaGr: number, waluta: Waluta, p: Produkt): string {
  const kwota = rozbicieCenyDoKasy(p, kwotaGr, waluta) ?? opisKwoty(kwotaGr, waluta);
  if (p.rodzaj !== "abonament") return kwota;
  return `${kwota} / ${p.okresMiesiecy === 12 ? "rok" : "miesiąc"}`;
}

function lista(pozycje: readonly string[]): string {
  return `<ul style="margin:8px 0 16px;padding-left:20px;">${pozycje.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>`;
}

/** Co klient dostaje po zakupie — dokładnie w zakresie opisu produktu na stronie. */
function coDalej(d: DanePotwierdzeniaProduktu): string {
  const p = d.produkt;
  const reczne = p.obsluga?.zadania.length
    ? `<p>Czynności po naszej stronie, które zgłosiliśmy do realizacji:</p>${lista(p.obsluga.zadania)}<p>Obsługa skontaktuje się z Tobą na adres z zamówienia.</p>`
    : "";
  if (p.konto) {
    return `<p><strong>Co dalej</strong></p>
<p>Plan ${esc(p.nazwa)} jest aktywny na Twoim koncie. Przestrzeń na pliki i limit zapytań do wyszukiwarki z asystentem bazy LEX widzisz w panelu konta: <a href="${ADRES_STREFY_KLIENTA}/panel" style="color:${BRAND_PRIMARY};">${ADRES_STREFY_KLIENTA}/panel</a>.</p>
<p>Plan odnawia się ${p.okresMiesiecy === 12 ? "co rok" : "co miesiąc"}. Zrezygnujesz z niego w panelu konta w dowolnym momencie; plan działa wtedy do końca opłaconego okresu.</p>`;
  }
  if (p.kredyty && p.grupa === "b2b") {
    return `<p><strong>Co dalej</strong></p>
<p>Kredyty zostały dopisane do Twojego konta. W sekcji „Konto B2B” panelu konta (<a href="${ADRES_STREFY_KLIENTA}/panel" style="color:${BRAND_PRIMARY};">${ADRES_STREFY_KLIENTA}/panel</a>) zlecasz analizy i pisma, widzisz saldo kredytów i generujesz klucz REST API.</p>`;
  }
  if (p.kredyty) {
    return `<p><strong>Co dalej</strong></p>
<p>Zakup został dopisany do Twojego konta. Saldo i zużycie zapytań do wyszukiwarki z asystentem bazy LEX widzisz w panelu konta: <a href="${ADRES_STREFY_KLIENTA}/panel/plan" style="color:${BRAND_PRIMARY};">${ADRES_STREFY_KLIENTA}/panel/plan</a>.</p>`;
  }
  if (p.rodzaj === "abonament" && p.abonament) {
    const limit = p.abonament.limitMiesieczny === null
      ? "bez limitu liczby analiz"
      : `do ${p.abonament.limitMiesieczny} analiz w okresie rozliczeniowym`;
    const api = p.abonament.api
      ? " Tam wygenerujesz też klucz API (dostęp przez REST API)."
      : "";
    return `<p><strong>Co dalej</strong></p>
<p>Abonament jest aktywny (${esc(limit)}). Zaloguj się na ten adres e-mail — odsyłacz logowania wyślemy ze strony <a href="${ADRES_STREFY_KLIENTA}/zaloguj" style="color:${BRAND_PRIMARY};">${ADRES_STREFY_KLIENTA}/zaloguj</a> — i otwórz zakładkę „Abonament” w panelu konta: tam zakładasz analizy w ramach abonamentu i nimi zarządzasz.${api}</p>
<p>Abonament odnawia się co miesiąc. Zrezygnujesz z niego w panelu konta w dowolnym momencie; abonament działa wtedy do końca opłaconego okresu.</p>${reczne}`;
  }
  if (p.grupa === "lexarena") {
    const l = p.lexarena;
    return `<p><strong>Co dalej</strong></p>
<p>Dostęp do symulatora rozprawy masz do ${esc(d.dostepDo ? dataPl(d.dostepDo) : "—")}${l ? ` (sesji w pakiecie: ${l.sesji}, do ${l.rund} rund pytań w sesji)` : ""}. Sesję rozpoczynasz na stronie zamówienia: opisujesz sprawę, odpowiadasz na pytania sędziego i przeciwnika w symulacji, a po zakończeniu pobierasz raport w PDF.</p>${reczne}`;
  }
  if (p.grupa === "vip") {
    return `<p><strong>Co dalej</strong></p>
<p>Analiza indywidualna VIP ruszyła od razu po płatności. Czas realizacji: do 72 godzin od zapłaty. Wynik przyślemy osobną wiadomością${d.linkSprawy ? ` i będzie dostępny pod odsyłaczem: <a href="${esc(d.linkSprawy)}" style="color:${BRAND_PRIMARY};">status i wynik sprawy</a>` : ""}.</p>${reczne}`;
  }
  return reczne;
}

export function templatePotwierdzenieProduktu(email: string, d: DanePotwierdzeniaProduktu): { subject: string; html: string } {
  const kwota = kwotaZOkresem(d.kwotaGr, d.waluta, d.produkt);
  const swiadczenie = d.produkt.konto || d.produkt.kredyty
    ? { tresc: "udostępnienia planu konta albo zakupionych kredytów i zapytań do asystenta", wykonanie: "wykorzystaniu zakupionych kredytów i zapytań albo upływie okresu planu" }
    : { tresc: "przygotowania i dostarczenia analizy", wykonanie: "udostępnieniu wyniku analizy" };
  const czas = d.zgodyAt
    ? new Date(d.zgodyAt).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" })
    : "—";
  return {
    subject: `Potwierdzenie zamówienia ${d.zamowienieId.slice(0, 8)} — e-kancelaria.app`,
    html: layout({
      preheader: "Potwierdzenie zawarcia umowy i złożonych oświadczeń.",
      title: "Potwierdzenie zamówienia",
      body: `<p>Dziękujemy za zamówienie. Płatność została przyjęta.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;margin:8px 0 16px;">
<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};">Numer zamówienia</td><td>${esc(d.zamowienieId)}</td></tr>
<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};">Produkt</td><td>${esc(d.produkt.nazwa)}</td></tr>
<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};">Kwota</td><td>${esc(kwota)}${d.rabat === "early-access" ? " (wcześniejszy dostęp: −40% na pierwszą sesję)" : ""}</td></tr>
<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};">Adres</td><td>${esc(email)}</td></tr>
</table>
<p><strong>Zakres zamówienia</strong></p>${lista(d.produkt.zakres)}
${coDalej(d)}
<p><strong>Oświadczenia złożone w formularzu zamówienia</strong> (${esc(czas)}, wersja dokumentów: ${esc(d.wersjaDokumentow ?? "—")}):</p>
<ul style="margin:8px 0 16px;padding-left:20px;">
<li>akceptacja Regulaminu i Ogólnych Warunków Umowy oraz zapoznanie się z Klauzulą RODO;</li>
<li>żądanie rozpoczęcia świadczenia (${esc(swiadczenie.tresc)}) przed upływem 14-dniowego terminu do odstąpienia od umowy;</li>
<li>przyjęcie do wiadomości, że po pełnym wykonaniu świadczenia, czyli ${esc(swiadczenie.wykonanie)}, prawo odstąpienia od umowy wygasa.</li>
</ul>
<p>Regulamin, OWU i wzór formularza odstąpienia: <a href="${FRONTEND}/regulamin" style="color:${BRAND_PRIMARY};">regulamin</a>, <a href="${FRONTEND}/owu" style="color:${BRAND_PRIMARY};">OWU</a>, <a href="${FRONTEND}/odstapienie-od-umowy" style="color:${BRAND_PRIMARY};">odstąpienie od umowy</a>.</p>`,
      ctaLabel: "Status zamówienia",
      ctaHref: d.link,
      footerNote: "Wiadomość stanowi potwierdzenie zawarcia umowy na trwałym nośniku. Zachowaj ją.",
    }),
  };
}

export interface DaneOperatoraProduktu {
  zamowienieId: string;
  produkt: Produkt;
  kwotaGr: number;
  waluta: Waluta;
  email: string;
  dane: Record<string, unknown>;
  terminDo?: number | null;
}

export function templateOperatorProdukt(d: DaneOperatoraProduktu): { subject: string; html: string } {
  const wiersze: Array<[string, string]> = [
    ["Zamówienie", d.zamowienieId],
    ["Produkt", d.produkt.nazwa],
    ["Kwota", kwotaZOkresem(d.kwotaGr, d.waluta, d.produkt)],
    ["Klient", d.email],
    ...Object.entries(d.dane).filter(([, v]) => typeof v === "string" && v).map(([k, v]) => [k, String(v).slice(0, 300)] as [string, string]),
  ];
  if (d.terminDo) wiersze.push(["Termin realizacji do", new Date(d.terminDo).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" })]);
  const zadania = d.produkt.obsluga?.zadania.length
    ? `<p><strong>Do zrealizowania ręcznie:</strong></p>${lista(d.produkt.obsluga.zadania)}`
    : "<p>Zamówienie nie wymaga czynności ręcznych — dostęp uruchomiono automatycznie.</p>";
  return {
    subject: `[Zamówienie] ${d.produkt.nazwa} — ${opisKwoty(d.kwotaGr, d.waluta)}`,
    html: layout({
      title: "Nowe zamówienie produktu",
      body: `<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;margin-bottom:12px;">${wiersze
        .map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};">${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table>
${zadania}
<p style="font-size:13px;color:${TEXT_MUTED};">Wykaz: GET /internal/produkty (X-Worker-Secret). Zmiana stanu obsługi: POST /internal/produkty/${esc(d.zamowienieId)}/obsluga z akcją w_realizacji albo zrealizowane.</p>`,
    }),
  };
}

export function templateAbonamentRezygnacja(email: string, nazwa: string, doKiedy: number | null): { subject: string; html: string } {
  return {
    subject: "Rezygnacja z abonamentu przyjęta — e-kancelaria.app",
    html: layout({
      preheader: "Abonament działa do końca opłaconego okresu.",
      title: "Rezygnacja z abonamentu",
      body: `<p>Przyjęliśmy rezygnację z abonamentu <strong>${esc(nazwa)}</strong> (konto ${esc(email)}).</p>
<p>Abonament działa do końca opłaconego okresu${doKiedy ? ` (do ${esc(dataPl(doKiedy))})` : ""}. Kolejna opłata nie zostanie pobrana. Jeśli zmienisz zdanie przed końcem okresu, napisz na <a href="mailto:support@e-kancelaria.app" style="color:${BRAND_PRIMARY};">support@e-kancelaria.app</a>.</p>`,
    }),
  };
}

export function templateAbonamentZalegly(email: string, nazwa: string): { subject: string; html: string } {
  return {
    subject: "Nie udało się pobrać opłaty za abonament — e-kancelaria.app",
    html: layout({
      preheader: "Płatność za abonament nie powiodła się.",
      title: "Płatność za abonament nie powiodła się",
      body: `<p>Nie udało się pobrać opłaty za abonament <strong>${esc(nazwa)}</strong> (konto ${esc(email)}). Operator płatności ponowi próbę automatycznie.</p>
<p>Jeśli karta wygasła albo została zmieniona, napisz na <a href="mailto:support@e-kancelaria.app" style="color:${BRAND_PRIMARY};">support@e-kancelaria.app</a> — pomożemy zaktualizować metodę płatności. Do czasu zapłaty dostęp do abonamentu jest wstrzymany; po opłaceniu zaległości wraca automatycznie. Treści zapisane w koncie zostają przez 30 dni od dnia, w którym opłata była wymagana.</p>`,
    }),
  };
}

export function templateAbonamentZakonczony(email: string, nazwa: string, planKonta = false): { subject: string; html: string } {
  if (planKonta) {
    return {
      subject: "Plan konta zakończony — e-kancelaria.app",
      html: layout({
        preheader: "Konto wróciło do planu bezpłatnego.",
        title: "Plan konta zakończony",
        body: `<p>Plan <strong>${esc(nazwa)}</strong> (konto ${esc(email)}) został zakończony. Konto działa dalej jako bezpłatne: przestrzeń na pliki 20 MB, repozytorium bazy LEX bez opłat, a wyszukiwarka z asystentem — w ramach dokupionych zapytań i kredytów.</p>
<p>Treści zapisane w przestrzeni konta nie są usuwane. Jeśli zajmują więcej niż 20 MB, dodawanie nowych jest wstrzymane do czasu zwolnienia miejsca albo wykupienia planu.</p>`,
      }),
    };
  }
  return {
    subject: "Abonament zakończony — e-kancelaria.app",
    html: layout({
      preheader: "Abonament został zakończony.",
      title: "Abonament zakończony",
      body: `<p>Abonament <strong>${esc(nazwa)}</strong> (konto ${esc(email)}) został zakończony. Dane i wyniki dotychczasowych analiz pozostają dostępne na koncie; nowe analizy w ramach abonamentu nie są już zakładane, a klucze API przestały działać.</p>
<p>Wrócisz do abonamentu w każdej chwili, składając nowe zamówienie na stronie.</p>`,
    }),
  };
}

export function templateLexArenaPotwierdzenie(email: string, link: string): { subject: string; html: string } {
  return {
    subject: "Potwierdź zapis na listę LexArena — e-kancelaria.app",
    html: layout({
      preheader: "Jedno kliknięcie i jesteś na liście oczekujących z rabatem za wcześniejszy dostęp.",
      title: "Potwierdź zapis na listę LexArena",
      body: `<p>Ktoś (prawdopodobnie Ty) zapisał adres ${esc(email)} na listę oczekujących na LexArena. Zapis z rabatem za wcześniejszy dostęp do pierwszej sesji zacznie obowiązywać po potwierdzeniu.</p>
<p style="font-size:13px;color:${TEXT_MUTED};">Jeśli to nie Ty, zignoruj tę wiadomość — bez potwierdzenia adres nie trafi na listę.</p>`,
      ctaLabel: "Potwierdzam zapis",
      ctaHref: link,
      footerNote: "Wiadomość wysłana jednorazowo w odpowiedzi na formularz na e-kancelaria.app/lexarena.",
    }),
  };
}

export function templateLexArenaRaport(email: string, link: string): { subject: string; html: string } {
  return {
    subject: "Raport z sesji LexArena jest gotowy — e-kancelaria.app",
    html: layout({
      preheader: "Raport ze scoringiem szans i skryptem odpowiedzi.",
      title: "Raport LexArena gotowy",
      body: `<p>Raport z Twojej sesji symulacji rozprawy (scoring szans, główne ryzyka procesowe, skrypt odpowiedzi na dziesięć pytań) jest gotowy. Pobierzesz go w PDF na stronie sesji.</p>
<p style="font-size:13px;color:${TEXT_MUTED};">Odsyłacz otwiera Twój dostęp do LexArena — nie przekazuj go dalej. Wiadomość wysłana na adres ${esc(email)}.</p>`,
      ctaLabel: "Otwórz raport",
      ctaHref: link,
      footerNote: "LexArena jest narzędziem przygotowawczym.",
    }),
  };
}
