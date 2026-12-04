// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
/**
 * Email templates — HTML dla odsyłaczy logowania, powitań, wyników, zamówień i alertów.
 * Style inline — klienci pocztowi (Gmail/Outlook) często ignorują <style>.
 */

import { OPIS_CZASU_ANALIZY } from "./czas-realizacji";
import { bruttoZNetto, STAWKA_VAT_PROC } from "./produkty";
import { CENY_DOKUPIEN } from "./oferta";

export const BRAND_PRIMARY = "#2d6b48";
const BRAND_GOLD = "#ae8a38";
const BG = "#f3f1eb";
const TEXT = "#1a1a1a";
export const TEXT_MUTED = "#6b6b6b";

/** Adres e-mail i inne dane od klienta trafiają do HTML-a wyłącznie przez esc(). */
export function esc(v: unknown): string {
  return String(v ?? "").replace(/[&<>"']/g, (z) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[z] as string
  ));
}

interface LayoutInput {
  preheader?: string;
  title: string;
  body: string;
  ctaLabel?: string;
  ctaHref?: string;
  footerNote?: string;
}

export function layout({ preheader, title, body, ctaLabel, ctaHref, footerNote }: LayoutInput): string {
  return `<!DOCTYPE html>
<html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head>
<body style="margin:0;padding:0;background:${BG};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:${TEXT};line-height:1.55;">
${preheader ? `<div style="display:none;max-height:0;overflow:hidden;">${preheader}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};padding:32px 16px;">
  <tr><td align="center">
    <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.06);">
      <tr><td style="background:${BRAND_PRIMARY};padding:20px 32px;">
        <div style="font-size:20px;font-weight:700;color:#fff;">e-kancelaria<span style="color:${BRAND_GOLD};">.app</span></div>
      </td></tr>
      <tr><td style="padding:32px;">
        <h1 style="margin:0 0 16px;font-size:24px;font-weight:700;color:${TEXT};">${title}</h1>
        <div style="font-size:15px;color:${TEXT};">${body}</div>
        ${ctaLabel && ctaHref ? `
        <div style="margin:28px 0 12px;">
          <a href="${esc(ctaHref)}" style="display:inline-block;padding:14px 28px;background:${BRAND_PRIMARY};color:#fff;text-decoration:none;font-weight:600;border-radius:10px;">${ctaLabel}</a>
        </div>
        <p style="font-size:13px;color:${TEXT_MUTED};margin:8px 0 0;">Albo skopiuj i wklej w przeglądarce:<br><a href="${esc(ctaHref)}" style="color:${BRAND_PRIMARY};word-break:break-all;">${esc(ctaHref)}</a></p>
        ` : ""}
      </td></tr>
      <tr><td style="padding:20px 32px;background:#faf9f5;border-top:1px solid #e8e5dc;font-size:12px;color:${TEXT_MUTED};">
        ${footerNote || ""}
        <p style="margin:8px 0 0;">e-kancelaria.app · Kancelaria pomocy prawnej online · Dostępne 24/7</p>
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}

// ─── WYNIK ANALIZY ─────────────────────────────────────────────────────

export interface OdsylaczePdf { raport: string; pismo?: string | null }

export function templateWynikGotowy(email: string, link: string, linkDokupienia?: string, pdf?: OdsylaczePdf): { subject: string; html: string } {
  const dokumenty = pdf ? `
<p style="margin-top:20px;"><strong>Dokumenty PDF</strong></p>
<p><a href="${esc(pdf.raport)}" style="color:${BRAND_PRIMARY};font-weight:600;">Pobierz raport analizy (PDF)</a></p>${pdf.pismo ? `
<p><a href="${esc(pdf.pismo)}" style="color:${BRAND_PRIMARY};font-weight:600;">Pobierz propozycję pisma procesowego (PDF)</a></p>` : ""}` : "";
  const dokupienie = linkDokupienia ? `
<p style="margin-top:20px;"><strong>Rozbudowa analizy · ${CENY_DOKUPIEN["rozbudowa-analizy"]} zł netto</strong> — nowy dokument lub zmiana okoliczności: platforma aktualizuje wnioski bez zamawiania pełnej analizy od nowa. Tym samym odsyłaczem dodasz też rozszerzenie Lex Boost lub Lex Boost+ dostępne dla Twojego pakietu.</p>
<p><a href="${esc(linkDokupienia)}" style="color:${BRAND_PRIMARY};font-weight:600;">Rozbuduj analizę lub dodaj rozszerzenie</a></p>` : "";
  return {
    subject: "Twoja analiza jest gotowa — e-kancelaria.app",
    html: layout({
      preheader: "Wynik analizy czeka na Ciebie.",
      title: "Analiza gotowa",
      body: `<p>Zakończyliśmy analizę Twojej sprawy. Wynik znajdziesz pod poniższym odsyłaczem — jest dostępny także po zalogowaniu w sekcji „Moje sprawy”.</p>
<p style="font-size:13px;color:${TEXT_MUTED};">Odsyłacz otwiera wynik bez logowania, dlatego nie przekazuj go dalej. Wiadomość wysłana na adres ${esc(email)}.</p>${dokumenty}${dokupienie}`,
      ctaLabel: "Otwórz wynik analizy",
      ctaHref: link,
    }),
  };
}

export function templateAnalizaNieudana(email: string, numerSprawy: string): { subject: string; html: string } {
  const numer = esc(numerSprawy);
  return {
    subject: `Analiza sprawy ${numer} nie została ukończona — e-kancelaria.app`,
    html: layout({
      preheader: "Analiza nie zakończyła się powodzeniem z przyczyn technicznych. Zobacz, co dalej.",
      title: "Analiza nie została ukończona",
      body: `<p>Analiza Twojej sprawy (numer <strong>${numer}</strong>) nie zakończyła się powodzeniem z przyczyn technicznych po naszej stronie. Wyniku nie udostępniliśmy, bo nie powstał. Bardzo przepraszamy.</p>
<p><strong>Co dalej — wybierz jedną z dwóch możliwości:</strong></p>
<ul>
<li><strong>Ponowna analiza.</strong> Odpisz na tę wiadomość albo napisz na <a href="mailto:support@e-kancelaria.app" style="color:${BRAND_PRIMARY};">support@e-kancelaria.app</a>, podając numer sprawy — ponownie uruchomimy analizę bez dodatkowych opłat. Nie musisz składać zamówienia od nowa: Twoje odpowiedzi i dokumenty przechowujemy przez 30 dni od dnia niepowodzenia analizy.</li>
<li><strong>Zwrot płatności.</strong> Jeśli wolisz zrezygnować, napisz o tym w odpowiedzi — zwrócimy pełną kwotę na rachunek lub kartę, z których przyszła płatność.</li>
</ul>
<p>Masz też prawo złożyć reklamację na adres support@e-kancelaria.app; rozpatrujemy ją w ciągu 14 dni (§ 12 Regulaminu).</p>
<p>Jeśli w Twojej sprawie biegnie termin, napisz do nas od razu — potraktujemy ją priorytetowo.</p>`,
      footerNote: `Otrzymujesz tę wiadomość, ponieważ złożono zamówienie analizy na adres ${esc(email)}.`,
    }),
  };
}

export function templateAlertNieudanejAnalizy(
  caseId: string,
  powod: string,
  szczegoly: Record<string, string | number | null>,
  klientPowiadomiony = true,
): { subject: string; html: string } {
  const wiersze = Object.entries(szczegoly)
    .map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};">${esc(k)}</td><td>${esc(String(v ?? "—"))}</td></tr>`)
    .join("");
  const klient = klientPowiadomiony
    ? "Klient dostał wiadomość z dalszymi krokami (ponowna analiza albo zwrot)."
    : "<strong>Klient NIE dostał jeszcze wiadomości</strong> — stan wysyłki poniżej; Worker ponawia ją co 15 minut.";
  return {
    subject: `[e-kancelaria] Analiza nieudana: ${caseId.slice(0, 8)}`,
    html: layout({
      title: "Analiza zakończona błędem",
      body: `<p>Sprawa <strong>${esc(caseId)}</strong> otrzymała status <code>error</code>. ${klient}</p>
<p><strong>Powód:</strong> ${esc(powod)}</p>
<table role="presentation" style="font-size:14px;">${wiersze}</table>
<p>Ponowienie: <code>POST /internal/ponow</code> z treścią <code>{"sprawa": "${esc(caseId)}"}</code> (X-Worker-Secret); zwrot w panelu Stripe.</p>`,
    }),
  };
}

export function templateZmianaEmail(email: string, link: string): { subject: string; html: string } {
  return {
    subject: "Potwierdź nowy adres e-mail — e-kancelaria.app",
    html: layout({
      preheader: "Potwierdź zmianę adresu konta.",
      title: "Nowy adres e-mail konta",
      body: `<p>Ktoś poprosił o zmianę adresu konta w e-kancelaria.app na <strong>${esc(email)}</strong>. Jeśli to Ty, potwierdź zmianę przyciskiem poniżej — odsyłacz jest ważny 30 minut.</p>
<p style="font-size:13px;color:${TEXT_MUTED};">Jeśli ta zmiana nie była zamawiana, zignoruj tę wiadomość — adres konta pozostanie bez zmian.</p>`,
      ctaLabel: "Potwierdzam nowy adres",
      ctaHref: link,
    }),
  };
}

// ─── KONSULTACJA EKSPERCKA ─────────────────────────────────────────────

export function templateKonsultacjaKlient(email: string, link: string): { subject: string; html: string } {
  return {
    subject: "Konsultacja ekspercka opłacona — umów termin — e-kancelaria.app",
    html: layout({
      preheader: "Wybierz termin i formę konsultacji.",
      title: "Konsultacja ekspercka",
      body: `<p>Dziękujemy za zamówienie konsultacji eksperckiej. Potwierdzimy dostępność eksperta w ciągu 2 godzin.</p>
<p>Pod poniższym odsyłaczem zaproponujesz dogodne terminy i formę konsultacji. Pełna analiza w zakresie Pakietu Sprawy jest już w przygotowaniu — wynik otrzymasz osobną wiadomością; ekspert zweryfikuje go i rozszerzy. Pisemna konsultacja: odpowiedź w 24 godziny od kompletu materiałów; dodatkowe pytania możesz zadawać przez 7 dni.</p>
<p style="font-size:13px;color:${TEXT_MUTED};">Wiadomość wysłana na adres ${esc(email)}. Odsyłacz otwiera Twoją sprawę — nie przekazuj go dalej.</p>`,
      ctaLabel: "Umów termin konsultacji",
      ctaHref: link,
    }),
  };
}

export function templateKonsultacjaOperator(d: { sprawa: string; email: string; kategoria: string; zdarzenie: string }): { subject: string; html: string } {
  return {
    subject: `[Konsultacja ekspercka] ${d.zdarzenie.slice(0, 90)}`,
    html: layout({
      title: "Konsultacja ekspercka",
      body: `<p>${esc(d.zdarzenie)}</p>
<ul><li>Sprawa: ${esc(d.sprawa)}</li><li>Klient: ${esc(d.email)}</li>${d.kategoria ? `<li>Kategoria: ${esc(d.kategoria)}</li>` : ""}</ul>
<p style="font-size:13px;color:${TEXT_MUTED};">Decyzje: POST /internal/konsultacje/${esc(d.sprawa)} z nagłówkiem X-Worker-Secret i akcją potwierdz, ustal_termin (pole termin) albo zakoncz. Wykaz: GET /internal/konsultacje.</p>`,
    }),
  };
}

const FORMA_OPIS: Record<string, string> = { pisemna: "pisemna", telefon: "telefoniczna", wideo: "wideorozmowa" };

export function templateKonsultacjaTermin(email: string, termin: string, forma: string, uwagi: string): { subject: string; html: string } {
  const data = new Date(termin);
  const kiedy = Number.isNaN(data.getTime()) ? termin : data.toLocaleString("pl-PL", { timeZone: "Europe/Warsaw", dateStyle: "full", timeStyle: "short" });
  return {
    subject: "Termin konsultacji eksperckiej potwierdzony — e-kancelaria.app",
    html: layout({
      preheader: "Potwierdzenie terminu konsultacji.",
      title: "Termin konsultacji potwierdzony",
      body: `<p>Termin Twojej konsultacji eksperckiej: <strong>${esc(kiedy)}</strong>, forma: <strong>${esc(FORMA_OPIS[forma] ?? forma)}</strong>.</p>
${uwagi ? `<p>${esc(uwagi)}</p>` : ""}
<p style="font-size:13px;color:${TEXT_MUTED};">Wiadomość wysłana na adres ${esc(email)}. W razie zmiany planów odpowiedz na tę wiadomość.</p>`,
    }),
  };
}

// ─── MAGIC LINKS ───────────────────────────────────────────────────────

export function templateLoginLink(email: string, link: string): { subject: string; html: string } {
  return {
    subject: "Twój link logowania do e-kancelaria.app",
    html: layout({
      preheader: "Zaloguj się jednym klikiem.",
      title: "Zaloguj się jednym klikiem",
      body: `<p>Ktoś (prawdopodobnie Ty) poprosił o link logowania dla adresu <strong>${esc(email)}</strong>.</p>
<p>Kliknij poniżej, aby zalogować się do panelu e-kancelaria.app. Link jest ważny przez <strong>30 minut</strong>.</p>`,
      ctaLabel: "Zaloguj się",
      ctaHref: link,
      footerNote: "Nie prosiłeś o logowanie? Zignoruj ten email — nikt nie uzyska dostępu bez tego kliku.",
    }),
  };
}

/** `zakupProduktu`: konto założone przy zakupie abonamentu, LexAreny albo analizy VIP (bez zapisu czasu analizy). */
export function templateSignupVerify(email: string, link: string, zakupProduktu = false): { subject: string; html: string } {
  return {
    subject: "Potwierdź email i odbierz dostęp do panelu e-kancelaria.app",
    html: layout({
      preheader: "Kliknij aby aktywować konto i zobaczyć panel ze sprawami.",
      title: "Witaj w e-kancelaria.app",
      body: `<p>${zakupProduktu ? "Dziękujemy za zamówienie!" : "Dziękujemy za zakup analizy prawnej!"}</p>
<p>Potwierdź swój adres <strong>${esc(email)}</strong>, aby uzyskać dostęp do panelu klienta — ${zakupProduktu
        ? "zarządzisz tam zamówionym produktem i zobaczysz jego stan."
        : "zobaczysz tam historię analiz i pobierzesz wyniki w formacie PDF."}</p>
<p>Link ważny przez <strong>24 godziny</strong>.</p>`,
      ctaLabel: "Aktywuj konto",
      ctaHref: link,
      footerNote: zakupProduktu
        ? "Potwierdzenie zamówienia wysłaliśmy osobną wiadomością."
        : `Analizę sprawy otrzymasz osobnym e-mailem. ${OPIS_CZASU_ANALIZY}`,
    }),
  };
}

export function templateAbandonmentRecovery(
  email: string,
  resumeUrl: string,
  caseLabel: string | undefined,
  wypiszUrl: string,
): { subject: string; html: string } {
  const subjectSuffix = caseLabel ? ` (${caseLabel})` : "";
  return {
    subject: `Wróć do swojego zgłoszenia${subjectSuffix}`,
    html: layout({
      preheader: "Zgłoszenie na e-kancelaria.app nie zostało dokończone.",
      title: "Twoje zgłoszenie wciąż czeka",
      body: `<p>Cześć,</p>
<p>Zgłoszenie sprawy ${caseLabel ? `o ${caseLabel}` : "prawnej"} rozpoczęte na e-kancelaria.app nie zostało dokończone. Przypominamy, bo w formularzu zaznaczono zgodę na jedno przypomnienie na adres ${esc(email)}.</p>
<p>Odpowiedzi z formularza nie są przechowywane na serwerze, dlatego po otwarciu odsyłacza trzeba je podać ponownie.</p>
<p>Pytania o pakiety i przebieg analizy: <a href="mailto:support@e-kancelaria.app" style="color:${BRAND_PRIMARY};">support@e-kancelaria.app</a>.</p>`,
      ctaLabel: "Dokończ zgłoszenie",
      ctaHref: resumeUrl,
      footerNote: `To jednorazowe przypomnienie — kolejnych nie wyślemy. <a href="${esc(wypiszUrl)}" style="color:${BRAND_PRIMARY};">Usuń mój adres z przypomnień</a>.`,
    }),
  };
}

// ─── NEWSLETTER ────────────────────────────────────────────────────────

export function templateNewsletterWelcome(email: string, unsubscribeUrl: string): { subject: string; html: string } {
  return {
    subject: "Witamy w newsletterze e-kancelaria.app",
    html: layout({
      preheader: "Czego się spodziewać i jak się wypisać.",
      title: "Dzięki, że jesteś z nami",
      body: `<p>Adres ${esc(email)} został zapisany do newslettera e-kancelaria.app.</p>
<p>Będziemy pisać rzadko i tylko wtedy, gdy mamy coś konkretnego: nowy poradnik na e-kancelaria.app albo zmianę w prawie, która dotyczy spraw obsługiwanych na platformie.</p>
<p>Bez spamu i bez reklam cudzych produktów. Wypisać się można jednym kliknięciem z każdej wiadomości.</p>`,
      footerNote: `Nie chcesz newslettera? <a href="${esc(unsubscribeUrl)}" style="color:${BRAND_PRIMARY};">Wypisz się tutaj</a>.`,
    }),
  };
}

// ─── ZAMÓWIENIE I OBSŁUGA ──────────────────────────────────────────────

export interface DanePotwierdzenia {
  sprawaId: string;
  plan: string;
  kwotaGr: number | null;
  /** Cena netto z cennika; e-mail pokazuje netto, VAT i brutto, gdy kwotaGr jest jej kwotą brutto. */
  kwotaNettoGr?: number | null;
  zgodyAt: number | null;
  wersjaDokumentow: string | null;
  linkWyniku: string;
}

export function templatePotwierdzenieZamowienia(
  email: string,
  d: DanePotwierdzenia,
): { subject: string; html: string } {
  const zl = (gr: number) => `${(gr / 100).toFixed(2).replace(".", ",")} zł`;
  const wiersz = (etykieta: string, wartosc: string) =>
    `<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};">${etykieta}</td><td>${esc(wartosc)}</td></tr>`;
  // Rozbicie tylko wtedy, gdy zapłacona kwota jest ceną netto z cennika powiększoną o VAT.
  const kwota = d.kwotaGr != null && d.kwotaNettoGr != null && bruttoZNetto(d.kwotaNettoGr) === d.kwotaGr
    ? wiersz("Cena netto", zl(d.kwotaNettoGr)) + wiersz(`VAT ${STAWKA_VAT_PROC}%`, zl(d.kwotaGr - d.kwotaNettoGr))
      + wiersz("Zapłacono (brutto)", zl(d.kwotaGr))
    : wiersz("Kwota", d.kwotaGr != null ? zl(d.kwotaGr) : "—");
  const czas = d.zgodyAt
    ? new Date(d.zgodyAt).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" })
    : "—";
  return {
    subject: `Potwierdzenie zamówienia ${d.sprawaId.slice(0, 8)} — e-kancelaria.app`,
    html: layout({
      preheader: "Potwierdzenie zawarcia umowy i złożonych oświadczeń.",
      title: "Potwierdzenie zamówienia",
      body: `<p>Dziękujemy za zamówienie. Płatność została przyjęta, analiza sprawy rozpoczęła się.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;margin:8px 0 16px;">
<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};">Numer sprawy</td><td>${esc(d.sprawaId)}</td></tr>
<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};">Pakiet</td><td>${esc(d.plan)}</td></tr>
${kwota}
<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};">Adres</td><td>${esc(email)}</td></tr>
</table>
<p><strong>Oświadczenia złożone w formularzu zamówienia</strong> (${esc(czas)}, wersja dokumentów: ${esc(d.wersjaDokumentow ?? "—")}):</p>
<ul style="margin:8px 0 16px;padding-left:20px;">
<li>akceptacja Regulaminu i Ogólnych Warunków Umowy oraz zapoznanie się z Klauzulą RODO;</li>
<li>żądanie rozpoczęcia świadczenia (przygotowania i dostarczenia analizy) przed upływem 14-dniowego terminu do odstąpienia od umowy;</li>
<li>przyjęcie do wiadomości, że po pełnym wykonaniu świadczenia, czyli udostępnieniu wyniku analizy, prawo odstąpienia od umowy wygasa.</li>
</ul>
<p>Regulamin, OWU i wzór formularza odstąpienia: <a href="https://e-kancelaria.app/regulamin" style="color:${BRAND_PRIMARY};">regulamin</a>, <a href="https://e-kancelaria.app/owu" style="color:${BRAND_PRIMARY};">OWU</a>, <a href="https://e-kancelaria.app/odstapienie-od-umowy" style="color:${BRAND_PRIMARY};">odstąpienie od umowy</a>.</p>`,
      ctaLabel: "Status i wynik sprawy",
      ctaHref: d.linkWyniku,
      footerNote: "Wiadomość stanowi potwierdzenie zawarcia umowy na trwałym nośniku. Zachowaj ją.",
    }),
  };
}

/** Płatność wpłynęła, ale kwota albo pakiet nie zgadzają się z cennikiem: klient wie, że sprawdzamy to ręcznie. */
export function templatePlatnoscDoWyjasnienia(
  email: string,
  d: { sprawaId: string; kwotaGr: number | null },
): { subject: string; html: string } {
  const kwota = d.kwotaGr != null ? `${(d.kwotaGr / 100).toFixed(2).replace(".", ",")} zł` : "—";
  return {
    subject: `Twoja płatność wymaga weryfikacji ${d.sprawaId.slice(0, 8)} — e-kancelaria.app`,
    html: layout({
      preheader: "Płatność wpłynęła i wymaga ręcznej weryfikacji.",
      title: "Płatność wymaga weryfikacji",
      body: `<p>Twoja płatność wpłynęła i wymaga ręcznej weryfikacji. Odezwiemy się w ciągu 1 dnia roboczego.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;margin:8px 0 16px;">
<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};">Numer sprawy</td><td>${esc(d.sprawaId)}</td></tr>
<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};">Kwota płatności</td><td>${esc(kwota)}</td></tr>
<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};">Adres</td><td>${esc(email)}</td></tr>
</table>
<p>Do czasu weryfikacji analiza nie została uruchomiona. W razie pytań napisz na <a href="mailto:support@e-kancelaria.app" style="color:${BRAND_PRIMARY};">support@e-kancelaria.app</a>.</p>`,
      footerNote: "Wiadomość automatyczna. Zachowaj numer sprawy.",
    }),
  };
}

export function templateAlertOperatora(
  temat: string,
  szczegoly: Record<string, unknown>,
): { subject: string; html: string } {
  const wiersze = Object.entries(szczegoly)
    .map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};">${esc(k)}</td><td>${esc(v)}</td></tr>`)
    .join("");
  return {
    subject: `[e-kancelaria] ${temat}`,
    html: layout({
      title: esc(temat),
      body: `<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;">${wiersze}</table>`,
      footerNote: "Wiadomość automatyczna Workera lexai-worker (obsługa płatności).",
    }),
  };
}

// ─── ZAMÓWIENIE EKSPORTU DANYCH KONTA ──────────────────────────────────

/** Zgłoszenie odpłatnego eksportu danych konta z panelu: wiadomość do obsługi serwisu. */
export function templateZamowienieEksportu(
  email: string,
  cena: string,
  uwagi: string,
  kiedy: number,
): { subject: string; html: string } {
  const data = new Date(kiedy).toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" });
  const wiersze: Array<[string, string]> = [
    ["Adres konta", email], ["Usługa", "Eksport danych konta z serwera (kopia danych konta)"],
    ["Cena", cena], ["Zgoda na płatność", "tak"], ["Uwagi", uwagi || "-"], ["Złożono", data],
  ];
  const tabela = wiersze
    .map(([k, v]) => `<tr><td style="padding:2px 12px 2px 0;color:${TEXT_MUTED};vertical-align:top;">${esc(k)}</td><td style="white-space:pre-wrap;">${esc(v)}</td></tr>`)
    .join("");
  return {
    subject: `[e-kancelaria] Zamówienie eksportu danych konta — ${email}`,
    html: layout({
      title: "Zamówienie eksportu danych konta",
      body: `<table role="presentation" cellpadding="0" cellspacing="0" style="font-size:14px;">${tabela}</table>
<p style="font-size:13px;color:${TEXT_MUTED};">Odpowiedź na tę wiadomość trafi na adres konta. Żądanie dostępu do danych lub ich kopii na podstawie RODO jest bezpłatne i nie jest tym zamówieniem.</p>`,
      footerNote: "Wiadomość automatyczna z panelu konta (zakładka „Mój profil”).",
    }),
  };
}
