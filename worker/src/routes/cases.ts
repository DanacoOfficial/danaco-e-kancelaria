import { Env } from "../index";
import { authenticate, rowneStalyCzas, sha256Hex } from "../lib/auth";
import { kluczePlikow, MAX_PLIKOW, MAX_ROZMIAR_LACZNIE, MAX_ROZMIAR_PLIKU } from "../lib/pliki";
import { planDozwolony } from "../lib/oferta";
import { danePismaSprawy, walidujDanePisma } from "../lib/dane-pisma";
import { zapiszZdarzenie, blad as bladDziennika } from "../lib/dziennik";
import { zapiszZdarzenieLejka, zapiszZdarzenieRazNaSprawe } from "../lib/lejek";
import { zPrzegladarkiKlienta } from "../lib/pochodzenie";

export const VALID_CATEGORIES = [
  "pismo-sad", "umowa-podpis", "sprawa-umowa", "rozwod", "windykacja",
  "wyrok-odwolanie", "podejrzany", "praca", "firma", "inne",
] as const;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,63}$/;

const MAKS_BODY_B = 1_048_576;
const MAKS_ODPOWIEDZI = 200;
const MAKS_DLUGOSC_ODPOWIEDZI = 50_000;
const KLUCZ_ODPOWIEDZI = /^[A-Za-z0-9_.:-]{1,80}$/;

/**
 * Odpowiedzi z kreatora: obiekt tekstow. Liczby i wartosci logiczne zamieniamy na tekst,
 * tablice i obiekty odrzucamy — silnik i raport zakladaja tekst, a dowolna struktura
 * pozwalala wpisac do sprawy cokolwiek (tez bardzo gleboko zagniezdzonego).
 */
export type WynikOdpowiedzi = { ok: true; odpowiedzi: Record<string, string> } | { ok: false; blad: string; status: number };

export function oczyscOdpowiedzi(surowe: unknown): WynikOdpowiedzi {
  if (surowe === undefined || surowe === null) return { ok: true, odpowiedzi: {} };
  if (typeof surowe !== "object" || Array.isArray(surowe)) return { ok: false, blad: "Nieprawidłowe odpowiedzi formularza", status: 400 };
  const wpisy = Object.entries(surowe as Record<string, unknown>);
  if (wpisy.length > MAKS_ODPOWIEDZI) return { ok: false, blad: "Za dużo odpowiedzi w formularzu", status: 400 };
  const wynik: Record<string, string> = {};
  for (const [klucz, wartosc] of wpisy) {
    if (!KLUCZ_ODPOWIEDZI.test(klucz)) return { ok: false, blad: "Nieprawidłowy identyfikator pytania", status: 400 };
    let tekst: string;
    if (typeof wartosc === "string") tekst = wartosc;
    else if (typeof wartosc === "number" && Number.isFinite(wartosc)) tekst = String(wartosc);
    else if (typeof wartosc === "boolean") tekst = String(wartosc);
    else if (wartosc === null || wartosc === undefined) continue;
    else return { ok: false, blad: "Nieprawidłowa odpowiedź formularza", status: 400 };
    if (tekst.length > MAKS_DLUGOSC_ODPOWIEDZI) return { ok: false, blad: "Odpowiedź w formularzu jest zbyt długa", status: 413 };
    wynik[klucz] = tekst;
  }
  return { ok: true, odpowiedzi: wynik };
}

export async function handleCreateCase(request: Request, env: Env): Promise<Response> {
  try {
    // Limit rozmiaru liczony na faktycznie odczytanym ciele (naglowek Content-Length
    // bywa pominiety albo zanizony, wiec sam nie wystarcza).
    const deklarowany = parseInt(request.headers.get("content-length") || "0", 10);
    if (deklarowany > MAKS_BODY_B) {
      return json({ error: "Zbyt duże żądanie" }, 413);
    }
    const surowe = await request.text();
    if (new TextEncoder().encode(surowe).length > MAKS_BODY_B) {
      return json({ error: "Zbyt duże żądanie" }, 413);
    }
    let body: {
      email: string;
      category: string;
      subtype?: string;
      answers?: Record<string, string>;
      fileKeys?: string[];
      plan?: string;
      addons?: string[];
      fingerprint?: string;
      zgody?: Record<string, unknown>;
      danePisma?: unknown;
    };
    try {
      body = JSON.parse(surowe);
    } catch {
      return json({ error: "Nieprawidłowy JSON" }, 400);
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return json({ error: "Brakuje wymaganych danych" }, 400);
    }

    // Walidacja wymaganych pól
    if (typeof body.email !== "string" || !body.email.trim() || typeof body.category !== "string" || !body.category) {
      return json({ error: "Brakuje wymaganych danych" }, 400);
    }
    body.email = body.email.trim();

    // Walidacja emaila
    if (!EMAIL_RE.test(body.email) || body.email.length > 254) {
      return json({ error: "Nieprawidłowy adres email" }, 400);
    }

    // Walidacja kategorii — musi być z dozwolonej listy
    if (!VALID_CATEGORIES.includes(body.category as typeof VALID_CATEGORIES[number])) {
      return json({ error: "Nieprawidłowa kategoria" }, 400);
    }

    // Walidacja opcjonalnych pól
    // Podtyp jest slugiem z formularza. Wzorzec odrzuca prozę i próby
    // wstrzyknięcia polecenia, przepuszcza każdą prawidłową wartość.
    if (body.subtype && (typeof body.subtype !== "string" || !/^[a-z0-9][a-z0-9-]{0,59}$/.test(body.subtype))) {
      return json({ error: "Nieprawidłowy podtyp" }, 400);
    }
    if (body.fileKeys && (!Array.isArray(body.fileKeys) || body.fileKeys.length > 10)) {
      return json({ error: "Za dużo plików" }, 400);
    }
    if (body.plan !== undefined && body.plan !== "demo" && !planDozwolony(body.plan)) {
      return json({ error: "Nieznany pakiet", kod: "nieznany_pakiet" }, 400);
    }
    const czyste = oczyscOdpowiedzi(body.answers);
    if (!czyste.ok) return json({ error: czyste.blad }, czyste.status);
    const odpowiedzi = czyste.odpowiedzi;
    const zgody = odczytajZgody(body.zgody);
    if (!zgody) {
      return json({
        error: "Zaznacz wymagane zgody i oświadczenia przed przejściem do płatności.",
        kod: "brak_zgod",
      }, 400);
    }

    // Dane stron do komparycji pisma: opcjonalne, ale gdy są, muszą być poprawne (np. suma kontrolna PESEL).
    const dane = walidujDanePisma(body.danePisma);
    if (!dane.ok) {
      return json({ error: dane.blad, kod: "nieprawidlowe_dane_pisma", pole: dane.pole }, 400);
    }

    // Demo przysluguje raz na uzytkownika: blokuje trafienie w adres e-mail albo
    // odcisk urzadzenia. Sam adres IP nie blokuje — za CGNAT operatora komorkowego
    // jeden adres dzieli tysiace osob — liczy sie dopiero jako naduzycie od 3 Demo
    // z jednego adresu w dobie.
    const emailLc = body.email.trim().toLowerCase();
    const ip = request.headers.get("cf-connecting-ip") || "";
    const fp = typeof body.fingerprint === "string" ? body.fingerprint.slice(0, 128) : "";
    // Pakiet Demo wycofany 04.09.2026 (plan prac, e24): witryna go nie oferuje,
    // a bezposrednie zadanie do API nie moze uruchamiac bezplatnej analizy.
    if (body.plan === "demo") {
      return json({ error: "Pakiet Demo został wycofany. Wybierz pakiet płatny.", kod: "demo_wycofany" }, 400);
    }
    if ((body.plan || "basic") === "demo") {
      const warunki: string[] = ["email = ?"];
      const wartosci: string[] = [emailLc];
      if (fp) { warunki.push("fingerprint = ?"); wartosci.push(fp); }
      const juz = await env.DB.prepare(
        `SELECT 1 FROM demo_uzycia WHERE ${warunki.join(" OR ")} LIMIT 1`
      ).bind(...wartosci).first();
      if (juz) {
        return json({ error: "Bezpłatne Demo zostało już wykorzystane. Wybierz pakiet płatny.", kod: "demo_wykorzystane" }, 409);
      }
      if (ip) {
        const zAdresu = await env.DB.prepare(
          "SELECT COUNT(*) AS n FROM demo_uzycia WHERE ip = ? AND created_at > ?"
        ).bind(ip, Date.now() - 24 * 60 * 60 * 1000).first<{ n: number }>();
        if ((zAdresu?.n ?? 0) >= 3) {
          return json({ error: "Z tego adresu skorzystano już z Demo kilka razy. Wybierz pakiet płatny.", kod: "demo_wykorzystane" }, 409);
        }
      }
    }

    const id = crypto.randomUUID();
    // 32-bytowy access token dla zabezpieczenia GET /cases/:id
    const tokenBytes = new Uint8Array(32);
    crypto.getRandomValues(tokenBytes);
    const accessToken = Array.from(tokenBytes).map(b => b.toString(16).padStart(2, "0")).join("");
    const now = Date.now();

    // Dodatki zapisuje dopiero webhook z opłaconej sesji Stripe — wartość od klienta
    // pozwalała włączyć zakres „z pismem” bez dopłaty.
    const ipSkrot = ip ? (await sha256Hex(`zgody|${ip}`)).slice(0, 16) : null;
    const zapisZgod = JSON.stringify({ ...zgody, ip_skrot: ipSkrot, czas: now });
    await env.DB.prepare(`
      INSERT INTO cases (id, access_token, email, category, subtype, answers, file_keys, plan, addons, status,
                         zgody, zgody_wersja, zgody_at, dane_pisma, dane_pisma_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      id,
      accessToken,
      emailLc,
      body.category,
      body.subtype || null,
      JSON.stringify(odpowiedzi),
      // Klucze plików dopisuje wyłącznie /files — klient nie wskazuje obiektów R2.
      "[]",
      body.plan || "basic",
      "[]",
      zapisZgod,
      zgody.wersja,
      now,
      dane.dane ? JSON.stringify(dane.dane) : null,
      dane.dane ? now : null,
      now,
      now
    ).run();

    if ((body.plan || "basic") === "demo") {
      await env.DB.prepare(
        "INSERT INTO demo_uzycia (email, ip, fingerprint, case_id, created_at) VALUES (?, ?, ?, ?, ?)"
      ).bind(emailLc, ip || null, fp || null, id, now).run();
    }

    await zapiszZdarzenie(env, "sprawa.zalozona", {
      sprawa: id, plan: body.plan || "basic", kategoria: body.category, podtyp: body.subtype ?? null,
    });
    await zapiszZdarzenieLejka(env, "case_created", id, { plan: body.plan || "basic", kategoria: body.category });
    return json({ caseId: id, accessToken });
  } catch (err) {
    await bladDziennika(env, "sprawa_zaloz", err);
    return json({ error: "Błąd serwera" }, 500);
  }
}

export async function handleGetCase(sessionId: string, env: Env, request?: Request): Promise<Response> {
  try {
    // Walidacja formatu ID — UUID lub Stripe session ID
    if (!/^[a-zA-Z0-9_-]{8,128}$/.test(sessionId)) {
      return json({ error: "Nieprawidłowy identyfikator" }, 400);
    }

    // Szukaj po stripe_session_id LUB po caseId (id)
    let row = await env.DB.prepare(
      "SELECT * FROM cases WHERE stripe_session_id = ?"
    ).bind(sessionId).first();

    if (!row) {
      row = await env.DB.prepare(
        "SELECT * FROM cases WHERE id = ?"
      ).bind(sessionId).first();
    }

    if (!row) {
      return json({ error: "Nie znaleziono sprawy" }, 404);
    }

    // Weryfikacja access token — wymagany tylko dla dostępu do wyniku
    // (status i progress można sprawdzić bez tokenu)
    if (row.status === "completed" && row.result) {
      // Access token przekazywany przez query param ?token= lub header X-Access-Token
      const url = request ? new URL(request.url) : null;
      const providedToken = url?.searchParams.get("token") || request?.headers.get("X-Access-Token");
      const storedToken = row.access_token as string | null;

      // Właściciel zalogowany sesją ma dostęp bez tokenu — token żyje tylko
      // w przeglądarce, która składała zamówienie.
      let sesjaWlasciciela = false;
      const wlasciciel = row.user_id as string | null;
      if (wlasciciel && request) {
        const sesja = await authenticate(request, env.JWT_SECRET, env.DB);
        sesjaWlasciciela = !!sesja && sesja.sub === wlasciciel;
      }

      // Wynik oddaje tylko sesja właściciela albo token dostępu. Sprawy bez tokenu (stare wpisy z kwietnia 2026)
      // nie są już dostępne po samym identyfikatorze (BEZ-8); właściciel konta widzi je po zalogowaniu.
      if (!sesjaWlasciciela) {
        if (!storedToken) {
          return json({ error: "Wymagane logowanie albo access token" }, 401);
        }
        if (!providedToken) {
          return json({ error: "Wymagany access token" }, 401);
        }
        // Porównanie stałoczasowe
        if (providedToken.length !== storedToken.length) {
          return json({ error: "Nieprawidłowy token" }, 403);
        }
        let mismatch = 0;
        for (let i = 0; i < storedToken.length; i++) {
          mismatch |= providedToken.charCodeAt(i) ^ storedToken.charCodeAt(i);
        }
        if (mismatch !== 0) {
          return json({ error: "Nieprawidłowy token" }, 403);
        }
      }

      // Tylko odczyt ze strony klienta (Origin): serwer witryny sklada z tego wyniku PDF zaraz
      // po analizie, zanim ktokolwiek otworzy strone, i nie jest to wyswietlenie wyniku.
      if (zPrzegladarkiKlienta(request)) {
        await zapiszZdarzenieRazNaSprawe(env, "result_viewed", row.id as string, { plan: row.plan });
      }
      return json({
        status: "completed",
        result: zaslonMeta(JSON.parse(row.result as string)),
        // Dane stron podane przez klienta (z PESEL, tylko dla właściciela po tokenie): do formularza
        // „Dane do pisma” i do generatora PDF, który składa z nich komparycję.
        danePisma: await danePismaSprawy(env, row),
      });
    }

    if (row.status === "error") {
      return json({ status: "error", error: komunikatBledu(row.result) });
    }

    // Treść sprawy usuwa retencja po 30 dniach od dostarczenia; strona wyniku pokazuje ten komunikat zamiast czekać.
    if (row.status === "completed" && !row.result) {
      return json({ status: "error", error: "Wynik tej sprawy został usunięty po upływie okresu przechowywania (30 dni od dostarczenia). Zamów analizę ponownie albo napisz na support@e-kancelaria.app." });
    }

    return json({ status: row.status });
  } catch (err) {
    await bladDziennika(env, "sprawa_odczyt", err, { sprawa: sessionId });
    return json({ error: "Błąd serwera" }, 500);
  }
}

function rownyStaly(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let roznica = 0;
  for (let i = 0; i < a.length; i++) roznica |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return roznica === 0;
}

/**
 * POST /cases/:id/dane-pisma — klient uzupełnia albo poprawia dane stron po zamówieniu
 * (strona wyniku). Dostęp jak do wyniku: token sprawy albo sesja właściciela; sama
 * znajomość identyfikatora nie wystarcza. Puste dane kasują zapis.
 */
export async function handleZapiszDanePisma(sessionId: string, request: Request, env: Env): Promise<Response> {
  try {
    if (!/^[a-zA-Z0-9_-]{8,128}$/.test(sessionId)) return json({ error: "Nieprawidłowy identyfikator" }, 400);
    const dlugosc = parseInt(request.headers.get("content-length") || "0", 10);
    if (dlugosc > 8_192) return json({ error: "Zbyt duże żądanie" }, 413);

    let body: { danePisma?: unknown };
    try {
      body = (await request.json()) as { danePisma?: unknown };
    } catch {
      return json({ error: "Nieprawidłowy JSON" }, 400);
    }
    const dane = walidujDanePisma(body?.danePisma);
    if (!dane.ok) return json({ error: dane.blad, kod: "nieprawidlowe_dane_pisma", pole: dane.pole }, 400);

    let row = await env.DB.prepare("SELECT id, access_token, user_id FROM cases WHERE stripe_session_id = ?")
      .bind(sessionId).first<{ id: string; access_token: string | null; user_id: string | null }>();
    if (!row) {
      row = await env.DB.prepare("SELECT id, access_token, user_id FROM cases WHERE id = ?")
        .bind(sessionId).first<{ id: string; access_token: string | null; user_id: string | null }>();
    }
    if (!row) return json({ error: "Nie znaleziono sprawy" }, 404);

    const url = new URL(request.url);
    const podany = url.searchParams.get("token") || request.headers.get("X-Access-Token") || "";
    let wlasciciel = false;
    if (row.user_id) {
      const sesja = await authenticate(request, env.JWT_SECRET, env.DB);
      wlasciciel = !!sesja && sesja.sub === row.user_id;
    }
    const tokenZgodny = !!row.access_token && rownyStaly(podany, row.access_token);
    if (!wlasciciel && !tokenZgodny) {
      return json({ error: podany ? "Nieprawidłowy token" : "Wymagany access token" }, podany ? 403 : 401);
    }

    const teraz = Date.now();
    await env.DB.prepare("UPDATE cases SET dane_pisma = ?, dane_pisma_at = ?, updated_at = ? WHERE id = ?")
      .bind(dane.dane ? JSON.stringify(dane.dane) : null, dane.dane ? teraz : null, teraz, row.id).run();
    return json({ ok: true, danePisma: dane.dane });
  } catch (err) {
    console.error("handleZapiszDanePisma error:", err);
    return json({ error: "Błąd serwera" }, 500);
  }
}

const MAX_FILE_SIZE = MAX_ROZMIAR_PLIKU; // 20 MB — zgodne z limitem kreatora

/** Poczatek pliku danego typu; typ deklaruje klient, wiec zawartosc musi go potwierdzic. */
const SYGNATURY_PLIKOW: Record<string, readonly (readonly number[])[]> = {
  "application/pdf": [[0x25, 0x50, 0x44, 0x46, 0x2d]],                       // %PDF-
  "image/png": [[0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]],
  "image/jpeg": [[0xff, 0xd8, 0xff]],
  "application/msword": [[0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]],  // OLE2 (.doc)
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [[0x50, 0x4b, 0x03, 0x04]], // ZIP (.docx)
};

function zaczynaSie(poczatek: Uint8Array, wzorzec: readonly number[], od = 0): boolean {
  return wzorzec.length + od <= poczatek.length && wzorzec.every((b, i) => poczatek[od + i] === b);
}

export function zawartoscZgodnaZTypem(typ: string, poczatek: Uint8Array): boolean {
  const wzorce = SYGNATURY_PLIKOW[typ];
  if (!wzorce) return false;
  // PDF moze miec przed naglowkiem %PDF- smiecie (BOM, znaki nowej linii z drukarki):
  // czytniki szukaja go w pierwszym kilobajcie, wiec robimy tak samo.
  if (typ === "application/pdf") {
    for (let od = 0; od < poczatek.length; od++) if (wzorce.some((w) => zaczynaSie(poczatek, w, od))) return true;
    return false;
  }
  return wzorce.some((w) => zaczynaSie(poczatek, w));
}
const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

export async function handleUploadFile(request: Request, env: Env): Promise<Response> {
  try {
    const formData = await request.formData();
    const rawFile = formData.get("file");
    const caseId = formData.get("caseId") as string;

    // W Cloudflare Workers, formData.get() zwraca File (Blob subclass)
    if (!rawFile || typeof rawFile === "string" || !caseId) {
      return json({ error: "Brakuje pliku lub caseId" }, 400);
    }
    const file = rawFile as unknown as { name: string; type: string; size: number; stream(): ReadableStream };

    // Walidacja rozmiaru
    if (file.size > MAX_FILE_SIZE) {
      return json({ error: `Plik zbyt duży. Maksymalny rozmiar: ${MAX_FILE_SIZE / 1024 / 1024}MB` }, 413);
    }

    if (file.size === 0) {
      return json({ error: "Plik jest pusty" }, 400);
    }

    // Walidacja typu MIME
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return json({ error: "Niedozwolony typ pliku. Akceptowane: PDF, JPEG, PNG, DOC, DOCX" }, 400);
    }

    const poczatek = new Uint8Array(await (file as unknown as Blob).slice(0, 1024).arrayBuffer());
    if (!zawartoscZgodnaZTypem(file.type, poczatek)) {
      return json({ error: "Zawartość pliku nie odpowiada jego typowi (PDF, JPEG, PNG, DOC lub DOCX)" }, 400);
    }

    // Walidacja caseId — format UUID
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(caseId)) {
      return json({ error: "Nieprawidłowy identyfikator sprawy" }, 400);
    }

    // Sprawa musi istnieć. Bez tego dowolny poprawny UUID pozwalał zapisywać do R2.
    const sprawa = await env.DB.prepare("SELECT id, access_token, status, file_keys FROM cases WHERE id = ?")
      .bind(caseId).first<{ id: string; access_token: string | null; status: string; file_keys: string | null }>();
    if (!sprawa) {
      return json({ error: "Nie znaleziono sprawy" }, 404);
    }
    // Sam identyfikator sprawy nie moze wystarczac do dolozenia pliku. Wymog
    // tokenu wlacza PLIKI_WYMAGAJA_TOKENU=1 — dopiero gdy witryna go wysyla,
    // inaczej wgrywanie padloby u wszystkich (procedura wdrozenia, pulapka 4).
    if (env.PLIKI_WYMAGAJA_TOKENU === "1" && sprawa.access_token) {
      const token = formData.get("accessToken");
      if (typeof token !== "string" || !(await rowneStalyCzas(token, sprawa.access_token))) {
        return json({ error: "Brak uprawnień do tej sprawy" }, 403);
      }
    }

    // Dokumenty przyjmujemy do startu analizy; później nie trafiłyby już do silnika.
    if (sprawa.status !== "pending" && sprawa.status !== "paid") {
      return json({ error: "Analiza tej sprawy już ruszyła. Dokument prześlij na support@e-kancelaria.app." }, 409);
    }
    const obecne = kluczePlikow(sprawa.file_keys);
    if (obecne.length >= MAX_PLIKOW) {
      return json({ error: `Do sprawy można dołączyć najwyżej ${MAX_PLIKOW} plików` }, 409);
    }
    let lacznie = file.size;
    for (const k of obecne) lacznie += (await env.FILES.head(k))?.size ?? 0;
    if (lacznie > MAX_ROZMIAR_LACZNIE) {
      return json({ error: `Łączny rozmiar dokumentów sprawy przekracza ${MAX_ROZMIAR_LACZNIE / 1024 / 1024} MB` }, 413);
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100);
    const key = `${caseId}/${crypto.randomUUID()}-${safeName}`;
    const opis = formData.get("opis");
    await env.FILES.put(key, file.stream(), {
      httpMetadata: { contentType: file.type },
      customMetadata: {
        nazwa: encodeURIComponent(file.name.slice(0, 200)),
        ...(typeof opis === "string" && opis.trim() ? { opis: encodeURIComponent(opis.trim().slice(0, 300)) } : {}),
      },
    });

    // Warunek w UPDATE pilnuje limitu także przy równoległych wysyłkach.
    const dopisane = await env.DB.prepare(
      `UPDATE cases SET file_keys = json_insert(COALESCE(NULLIF(file_keys, ''), '[]'), '$[#]', ?), updated_at = ?
       WHERE id = ? AND status IN ('pending', 'paid') AND json_array_length(COALESCE(NULLIF(file_keys, ''), '[]')) < ?`
    ).bind(key, Date.now(), caseId, MAX_PLIKOW).run();
    if (!dopisane.meta?.changes) {
      await env.FILES.delete(key);
      return json({ error: "Nie udało się dołączyć pliku do sprawy" }, 409);
    }

    return json({ key });
  } catch (err) {
    await bladDziennika(env, "plik_wgranie", err);
    return json({ error: "Błąd przesyłania pliku" }, 500);
  }
}

const KOMUNIKAT_BLEDU =
  "Analiza nie zakończyła się powodzeniem. Wysłaliśmy Ci e-mail z dalszymi krokami; " +
  "możesz też napisać na support@e-kancelaria.app — przysługuje Ci pełny zwrot.";

// Klient widzi komunikat przygotowany dla niego, nigdy techniczny opis błędu.
function komunikatBledu(wynik: unknown): string {
  try {
    const w = JSON.parse(String(wynik || "{}")) as { komunikat?: unknown };
    return typeof w.komunikat === "string" && w.komunikat ? w.komunikat : KOMUNIKAT_BLEDU;
  } catch {
    return KOMUNIKAT_BLEDU;
  }
}

const WYMAGANE_ZGODY = ["regulamin", "owu", "rodo", "zadanieSwiadczenia", "utrataOdstapienia"] as const;

interface Zgody {
  regulamin: true;
  owu: true;
  rodo: true;
  zadanieSwiadczenia: true;
  utrataOdstapienia: true;
  newsletter: boolean;
  wersja: string;
}

// Zgody z formularza zamówienia (art. 38 pkt 13 u.p.k., Regulamin § 11): każda
// wymagana musi być jawnie true, wersja dokumentów w formacie nazwa:RRRR-MM-DD;…
export function odczytajZgody(z: Record<string, unknown> | undefined): Zgody | null {
  if (!z || typeof z !== "object") return null;
  for (const k of WYMAGANE_ZGODY) if (z[k] !== true) return null;
  const wersja = typeof z.wersja === "string" ? z.wersja : "";
  if (!/^[a-z-]+:\d{4}-\d{2}-\d{2}(;[a-z-]+:\d{4}-\d{2}-\d{2}){0,9}$/.test(wersja)) return null;
  return {
    regulamin: true,
    owu: true,
    rodo: true,
    zadanieSwiadczenia: true,
    utrataOdstapienia: true,
    newsletter: z.newsletter === true,
    wersja,
  };
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}


// Zdejmuje z wyniku wewnetrzne dane audytowe (_meta) przed wydaniem klientowi.
// Nazwa modelu, konto, silnik i sesja to informacje serwerowe, nie dla klienta.
export function zaslonMeta(wynik: unknown): unknown {
  if (!wynik || typeof wynik !== "object") return wynik;
  const w = wynik as Record<string, unknown>;
  const meta = w._meta as Record<string, unknown> | undefined;
  if (!meta) return w;
  const bezpieczne: Record<string, unknown> = {};
  for (const k of ["legalDataDate", "generatedAt", "hasRag", "confidence", "confidenceNote"]) {
    if (meta[k] !== undefined) bezpieczne[k] = meta[k];
  }
  return { ...w, _meta: bezpieczne };
}
