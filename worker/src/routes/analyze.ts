import { Env } from "../index";
import { SYSTEM_PROMPT, SYSTEM_PROMPT_WITH_PISMO, buildUserPrompt } from "../prompts/legal";
import { callClaude, parseClaudeOutput, estimateCost, LIMIT_ODPOWIEDZI, type ClaudeModel } from "../lib/claude";
import { trybSilnika, zlecSilnikCli, zapiszPorownanie, nieudaneBiegiCli } from "../lib/silnik-cli";
import { wyslijPoczte } from "../lib/resend";
import { templateWynikGotowy, templateAnalizaNieudana, templateAlertNieudanejAnalizy, templateAlertOperatora } from "../lib/email-templates";
import { plikiSprawy } from "../lib/pliki";
import { kontekstRodzica } from "./zamowienia";
import { danePismaSprawy, dlaSilnika } from "../lib/dane-pisma";
import { zapiszZdarzenie, blad as bladDziennika } from "../lib/dziennik";

/**
 * Klient dostaje wiadomosc, gdy wynik jest gotowy. Do 04.09.2026 jedyna droga do
 * wyniku bylo trzymanie otwartej karty przegladarki; analiza trwa do kilkunastu minut.
 */
export async function powiadomOWyniku(caseId: string, env: Env, ctx?: { waitUntil(p: Promise<unknown>): void }): Promise<void> {
  try {
    const row = await env.DB.prepare(
      "SELECT email, access_token, result FROM cases WHERE id = ?"
    ).bind(caseId).first<{ email: string; access_token: string | null; result: string | null }>();
    if (!row?.email) return;
    const baza = env.FRONTEND_URL || "https://e-kancelaria.app";
    const token = row.access_token ? `?token=${encodeURIComponent(row.access_token)}` : "";
    const link = `${baza}/wynik/${caseId}${token}`;
    // PDF raportu i pisma składa witryna (generator dokumentów); odsyłacz składa plik przy
    // pobraniu, jeśli przygotowanie poniżej jeszcze się nie skończyło.
    const dostep = `id=${encodeURIComponent(caseId)}${row.access_token ? `&token=${encodeURIComponent(row.access_token)}` : ""}`;
    const pdf = { raport: `${baza}/api/raport?${dostep}`, pismo: wynikMaPismo(row.result) ? `${baza}/api/pismo?${dostep}` : null };
    const przygotowanie = przygotujDokumentyPdf(`${baza}/api/dokumenty?${dostep}`, caseId, env);
    if (ctx) ctx.waitUntil(przygotowanie);
    // Rozbudowa analizy i rozszerzenia dokupowane są „przez link w e-mailu z wynikami” (cennik).
    const tpl = templateWynikGotowy(row.email, link, `${baza}/rozbudowa/${caseId}${token}`, pdf);
    await wyslijPoczte(env, "wynik-gotowy", { to: row.email, subject: tpl.subject, html: tpl.html });
    if (!ctx) await przygotowanie;
  } catch (e) {
    await bladDziennika(env, "powiadomienie_wyniku", e, { sprawa: caseId });
  }
}

export function wynikMaPismo(wynik: string | null): boolean {
  try {
    const p = wynik ? (JSON.parse(wynik) as { pismo?: { petitum?: unknown; uzasadnienie?: unknown } | null }).pismo : null;
    return !!p && (typeof p.petitum === "string" || typeof p.uzasadnienie === "string");
  } catch {
    return false;
  }
}

/** Zamawia skład PDF w witrynie zaraz po zakończeniu analizy; błąd nie zatrzymuje powiadomienia. */
async function przygotujDokumentyPdf(adres: string, caseId: string, env: Env): Promise<void> {
  try {
    const res = await fetch(adres, { signal: AbortSignal.timeout(240_000) });
    if (!res.ok) await zapiszZdarzenie(env, "blad.dokumenty_pdf", { sprawa: caseId, kod: String(res.status) }, "error");
  } catch (e) {
    await bladDziennika(env, "dokumenty_pdf", e, { sprawa: caseId });
  }
}

const KOMUNIKAT_NIEPOWODZENIA =
  "Analiza nie zakończyła się powodzeniem. Wysłaliśmy Ci e-mail z dalszymi krokami; " +
  "możesz też napisać na support@e-kancelaria.app — przysługuje Ci pełny zwrot.";
const OPERATOR_DOMYSLNY = "dnaharnowicz@danaco-group.pl";
/** Tyle prób wysyłki wiadomości o niepowodzeniu (pierwsza od razu, kolejne w cronie co 15 min). */
export const PROBY_POWIADOMIENIA = 5;
/** Próba, która nie zapisała wyniku (przerwany Worker), wraca do kolejki po tym czasie. */
const PORZUCONA_PROBA_MS = 30 * 60 * 1000;

export type StanPowiadomienia = "wyslane" | "oczekuje" | "nieudane" | "brak_adresu" | "pominiete";

const adresOperatora = (env: Env) => env.OPERATOR_EMAIL || OPERATOR_DOMYSLNY;

/**
 * Ostateczne niepowodzenie sprawy: status 'error', mail do klienta z dalszym
 * krokiem i alert do operatora. Warunek w UPDATE sprawia, że powiadomienia
 * wychodzą raz, nawet gdy straznik i oddzwonienie zbiegną się w czasie.
 * Stan wiadomości do klienta (pole `powiadomienie` w `result`) pozwala cronowi
 * ponowić wysyłkę, która się nie udała, bez wysyłania jej drugi raz.
 */
export async function zakonczNiepowodzeniem(caseId: string, env: Env, powod: string, raw?: string): Promise<void> {
  const zmiana = await env.DB.prepare(
    "UPDATE cases SET status = 'error', result = ?, updated_at = ? WHERE id = ? AND status NOT IN ('error', 'completed')"
  ).bind(
    JSON.stringify({
      error: powod.slice(0, 500), komunikat: KOMUNIKAT_NIEPOWODZENIA, ...(raw ? { raw } : {}),
      powiadomienie: "oczekuje", powiadomienie_proby: 0,
    }),
    Date.now(),
    caseId,
  ).run();
  if (!zmiana.meta?.changes) return;

  const sprawa = await env.DB.prepare(
    "SELECT plan, category, created_at FROM cases WHERE id = ?"
  ).bind(caseId).first<{ plan: string | null; category: string | null; created_at: number | null }>();
  await zapiszZdarzenie(env, "wynik.niepowodzenie", { sprawa: caseId, plan: sprawa?.plan ?? null, kod: powod }, "error");
  const mail = await powiadomONiepowodzeniu(caseId, env);
  const mailKlienta = {
    wyslane: "wysłany",
    oczekuje: `nieudany (${mail.blad ?? "?"}); cron ponowi wysyłkę, najwyżej ${PROBY_POWIADOMIENIA} prób`,
    nieudane: `nieudany (${mail.blad ?? "?"})`,
    brak_adresu: "brak adresu",
    pominiete: "w toku w innym przebiegu",
  }[mail.stan];
  const biegi = await env.DB.prepare(
    "SELECT kod FROM analizy_cli WHERE case_id = ? ORDER BY created_at DESC LIMIT 5"
  ).bind(caseId).all<{ kod: string | null }>().catch(() => ({ results: [] as Array<{ kod: string | null }> }));
  const alert = templateAlertNieudanejAnalizy(caseId, powod, {
    pakiet: sprawa?.plan ?? null,
    kategoria: sprawa?.category ?? null,
    zalozona: sprawa?.created_at ? new Date(sprawa.created_at).toISOString() : null,
    "ostatnie biegi CLI": (biegi.results ?? []).map((b) => b.kod || "?").join(", ") || "brak",
    "mail do klienta": mailKlienta,
  }, mail.stan === "wyslane");
  await wyslijPoczte(env, "alert-operatora", {
    to: adresOperatora(env), subject: alert.subject, html: alert.html,
  });
}

/**
 * Jedna próba wysłania klientowi wiadomości o niepowodzeniu analizy. Próbę zajmuje
 * warunkowy UPDATE na polu `powiadomienie`, więc równoległy przebieg crona albo
 * ponowne wywołanie nie wyśle drugiej wiadomości.
 */
export async function powiadomONiepowodzeniu(
  caseId: string,
  env: Env,
): Promise<{ stan: StanPowiadomienia; proby: number; blad?: string }> {
  const teraz = Date.now();
  const zajecie = await env.DB.prepare(
    `UPDATE cases SET result = json_set(result, '$.powiadomienie', 'w_toku', '$.powiadomienie_od', ?)
     WHERE id = ? AND status = 'error' AND json_valid(result)
       AND (json_extract(result, '$.powiadomienie') = 'oczekuje'
         OR (json_extract(result, '$.powiadomienie') = 'w_toku' AND json_extract(result, '$.powiadomienie_od') < ?))`
  ).bind(teraz, caseId, teraz - PORZUCONA_PROBA_MS).run();
  if (!zajecie.meta?.changes) return { stan: "pominiete", proby: 0 };

  const wiersz = await env.DB.prepare(
    "SELECT email, json_extract(result, '$.powiadomienie_proby') AS proby FROM cases WHERE id = ?"
  ).bind(caseId).first<{ email: string | null; proby: number | null }>();
  const proby = Number(wiersz?.proby || 0) + 1;
  const zapisz = (stan: string) => env.DB.prepare(
    `UPDATE cases SET result = json_set(result, '$.powiadomienie', ?, '$.powiadomienie_proby', ?, '$.powiadomienie_at', ?)
     WHERE id = ? AND status = 'error'`
  ).bind(stan, proby, Date.now(), caseId).run();

  if (!wiersz?.email) {
    await zapisz("brak_adresu");
    await zapiszZdarzenie(env, "powiadomienie.niepowodzenie", { sprawa: caseId, kod: "brak_adresu" }, "error");
    return { stan: "brak_adresu", proby };
  }
  const tpl = templateAnalizaNieudana(wiersz.email, caseId.slice(0, 8).toUpperCase());
  const wynik = await wyslijPoczte(env, "analiza-nieudana", {
    to: wiersz.email, subject: tpl.subject, html: tpl.html, replyTo: "support@e-kancelaria.app",
  });
  if (wynik.ok) {
    await zapisz("wyslane");
    return { stan: "wyslane", proby };
  }
  const stan = proby >= PROBY_POWIADOMIENIA ? "nieudane" : "oczekuje";
  await zapisz(stan);
  await zapiszZdarzenie(env, "powiadomienie.niepowodzenie", { sprawa: caseId, kod: stan, proba: proby }, stan === "nieudane" ? "error" : "warn");
  return { stan, proby, blad: wynik.error.slice(0, 120) };
}

/**
 * Cron co 15 minut: ponawia wiadomości o niepowodzeniu, których wysyłka się nie udała albo
 * została przerwana. Po ostatniej nieudanej próbie operator dostaje alert, bo klient
 * nie wie o niepowodzeniu opłaconej analizy.
 */
export async function ponowPowiadomieniaONiepowodzeniu(env: Env): Promise<number> {
  const czekajace = await env.DB.prepare(
    `SELECT id FROM cases WHERE status = 'error' AND json_valid(result)
       AND json_extract(result, '$.powiadomienie') IN ('oczekuje', 'w_toku')
     ORDER BY updated_at LIMIT 10`
  ).all<{ id: string }>();
  let wyslane = 0;
  for (const { id } of czekajace.results ?? []) {
    const wynik = await powiadomONiepowodzeniu(id, env);
    if (wynik.stan === "wyslane") wyslane++;
    if (wynik.stan === "nieudane") {
      const alert = templateAlertOperatora("Klient nie został powiadomiony o nieudanej analizie", {
        sprawa: id,
        prob: wynik.proby,
        "ostatni błąd": wynik.blad ?? "—",
        "co zrobić": "skontaktuj się z klientem (adres w sprawie); ponowienie: POST /internal/ponow, zwrot w panelu Stripe",
      });
      await wyslijPoczte(env, "alert-operatora", { to: adresOperatora(env), subject: alert.subject, html: alert.html });
    }
  }
  return wyslane;
}

export async function analyzeCase(caseId: string, env: Env, pomijajCli = false): Promise<void> {
  try {
    await _analyzeCase(caseId, env, pomijajCli);
  } catch (err) {
    // Zawsze zapisz błąd — nigdy nie zostawiaj statusu "analyzing" na zawsze
    await bladDziennika(env, "analiza", err, { sprawa: caseId });
    try {
      await zakonczNiepowodzeniem(caseId, env, err instanceof Error ? err.message : String(err));
    } catch (e) {
      await bladDziennika(env, "zakoncz_niepowodzeniem", e, { sprawa: caseId });
    }
  }
}

async function _analyzeCase(caseId: string, env: Env, pomijajCli = false): Promise<void> {
  // Pobierz sprawę z D1
  const caseRow = await env.DB.prepare(
    "SELECT * FROM cases WHERE id = ?"
  ).bind(caseId).first();

  if (!caseRow) throw new Error("Sprawa nie znaleziona");

  // Klucz API sprawdzany dopiero przed sciezka API: w trybie "wylacznie" API
  // jest nieaktywne, a wczesniejsza kontrola odrzucala sprawe przed silnikiem CLI.
  const tryb = trybSilnika(env);
  if (tryb === "wylacznie" && pomijajCli) {
    throw new Error("Silnik CLI nie dostarczyl wyniku po trzech biegach");
  }

  // Zaktualizuj status
  await env.DB.prepare(
    "UPDATE cases SET status = 'analyzing', updated_at = ? WHERE id = ?"
  ).bind(Date.now(), caseId).run();

  const answers = JSON.parse((caseRow.answers as string) || "{}");
  const category = caseRow.category as string;
  const subtype = caseRow.subtype as string | null;
  const plan = (caseRow.plan as string) || "basic";
  const addons: string[] = JSON.parse((caseRow.addons as string) || "[]");
  // Rozbudowa analizy i dodatek dokupiony po wyniku: silnik dostaje pakiet, dodatki,
  // wynik i odpowiedzi sprawy macierzystej („platforma pamięta kontekst”).
  const rodzicId = (caseRow.parent_case_id as string | null) || null;
  const { rodzic } = rodzicId ? await kontekstRodzica(env, rodzicId) : { rodzic: null };

  // Ten sam model dla wszystkich pakietow, co w silniku CLI: opus 5.
  // Sonnet zostaje wylacznie jako model zapasowy w MODEL_MAP.
  const model: ClaudeModel = "opus";

  // Jeden limit odpowiedzi dla wszystkich pakietow. Wczesniejsze 8000
  // tokenow dlawilo pakiety, ktorych produktem jest pismo procesowe.
  const maxTokens = LIMIT_ODPOWIEDZI;

  // Wybierz system prompt — rozszerzony dla planów z pismem lub Lex Boost+
  // Lex Boost+ nie obejmuje pisma (cennik) — pismo tylko w pakietach z pismem.
  const hasPismo = ["pro", "pakiet-sprawy", "konsultacja-ekspercka"].includes(plan);
  const systemPrompt = hasPismo
    ? SYSTEM_PROMPT_WITH_PISMO
    : SYSTEM_PROMPT;

  // Wbudujmy user prompt
  const userPrompt = buildUserPrompt(category, subtype, answers, "", plan, addons);

  // Timestamp aktualności bazy prawa
  const legalDataDate = await getLegalDataDate(env);

  // Wywołanie Claude z prompt cachingiem
  // Silnik Code CLI jako droga podstawowa (decyzja Operatora 02.09.2026).
  // Zlecenie konczy sie od razu — gotowy wynik most odsyla na /wynik-cli/<sprawa>.
  // Kazde niepowodzenie zlecenia oznacza natychmiastowe przejscie na sciezke API.
  // Tryb "wylacznie" (07.10.2026): API Anthropic nieaktywne, analiza liczy sie
  // tylko w silniku CLI. Nieudane zlecenie ponawiamy zamiast przechodzic na API.
  if (!pomijajCli && (tryb === "wylacznie" || tryb === "pierwszy")) {
    // Bez kontekstu z Vectorize: zamrożony seed opisany jako „źródła LEX” zawężał
    // analizę; prawo pochodzi z pełnej bazy Danaco LEX przez wtyczkę silnika.
    const pliki = await plikiSprawy(caseId, caseRow.file_keys, env);
    // Dane stron od klienta do komparycji pisma i nagłówka sprawy. PESEL zostaje w D1
    // i trafia tylko do generatora PDF — model go nie dostaje.
    const daneStron = dlaSilnika(await danePismaSprawy(env, caseRow));
    const zadanie = {
      sprawa_id: caseId,
      kategoria: category,
      podtyp: subtype,
      odpowiedzi: rodzic ? { ...rodzic.odpowiedzi, ...answers } : answers,
      plan,
      dodatki: addons,
      ...(pliki.length ? { pliki } : {}),
      ...(daneStron ? { dane_stron: daneStron } : {}),
      rodzic: rodzic ?? undefined,
    };
    const proby = tryb === "wylacznie" ? 3 : 1;
    let zlecone = await zlecSilnikCli(zadanie, env);
    let probyWykonane = 1;
    for (let proba = 2; !zlecone.ok && proba <= proby; proba++) {
      await zapiszZdarzenie(env, "zlecenie.nieudane", { sprawa: caseId, kod: zlecone.kod, proba: proba - 1, z: proby }, "warn");
      // Krotko: waitUntil po odpowiedzi HTTP zyje okolo 30 s.
      await new Promise((r) => setTimeout(r, proba * 2000));
      zlecone = await zlecSilnikCli(zadanie, env);
      probyWykonane = proba;
    }

    if (zlecone.ok) {
      await zapiszZdarzenie(env, "zlecenie.wyslane", {
        sprawa: caseId, plan, kod: "przyjete", proba: probyWykonane, dodatki: addons.length, pliki: pliki.length, rodzic: !!rodzic,
      });
      return;
    }
    try { await zapiszPorownanie(caseId, zlecone, env); } catch { /* diagnostyka nie przerywa sprawy */ }
    if (tryb === "wylacznie") {
      // Sprawa zostaje w 'analyzing': straznik ponowi bieg po 35 min,
      // a po trzech nieudanych biegach zakonczy ja bledem.
      if (await nieudaneBiegiCli(caseId, env) < 3) {
        await zapiszZdarzenie(env, "zlecenie.nieudane", { sprawa: caseId, kod: zlecone.kod, plan, ponowi: "straznik" }, "warn");
        return;
      }
      throw new Error(`Silnik CLI nieosiagalny (${zlecone.kod})`);
    }
    await zapiszZdarzenie(env, "zlecenie.nieudane", { sprawa: caseId, kod: zlecone.kod, plan, ponowi: "api" }, "warn");
  }

  // Sciezka API jest nieaktywna w trybie "wylacznie" (decyzja wlasciciela 07.10.2026).
  // Do tego miejsca tryb wylacznie nie dochodzi (zlecenie konczy sie return albo throw),
  // ale ten warunek czyni to niezmiennikiem: kontekst RAG z zamrozonego seeda nie wroci
  // do analizy ani przy przyszlej zmianie przeplywu powyzej.
  if (tryb === "wylacznie") {
    throw new Error("Sciezka API jest nieaktywna w trybie wylacznie");
  }
  if (!env.ANTHROPIC_API_KEY) {
    throw new Error("ANTHROPIC_API_KEY nie jest skonfigurowany");
  }

  // Kontekst RAG tylko dla ścieżki API (tryby inne niż "wylacznie").
  const useFullRag = ["pro", "enterprise", "pakiet-sprawy"].includes(plan) ||
    addons.includes("lex-boost-plus") || addons.includes("lex-boost");
  const ragContext = await buildRagContext(
    `${category} ${subtype || ""} ${Object.values(answers).join(" ")}`,
    env,
    useFullRag ? 12 : 6,
  );

  const response = await callClaude(env.ANTHROPIC_API_KEY, {
    model,
    systemPrompt,
    ragContext: ragContext || undefined,
    userPrompt,
    maxTokens,
  });

  // Ponowienie z podwojonym limitem usuniete: przy 50 000 tokenow urwanie
  // odpowiedzi swiadczy o problemie z trescia, a nie o ciasnym limicie,
  // wiec druga generacja tylko podwajala koszt bez zmiany wyniku.
  if (response.stop_reason === "max_tokens") {
    console.warn(`Case ${caseId}: odpowiedz ucieta na suficie max_tokens=${maxTokens}`);
  }

  // Log kosztu (do audytu)
  const costUsd = estimateCost(model, response.usage);
  console.log(`Case ${caseId}: model=${model} cost=$${costUsd.toFixed(4)} tokens_in=${response.usage.input_tokens} tokens_out=${response.usage.output_tokens} cache_read=${response.usage.cache_read_input_tokens ?? 0}`);

  // Parsuj wynik
  let content = response.content;
  // Usuń tagi <think>...</think> (rzadko ale defensywnie)
  content = content.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();

  const parsed = parseClaudeOutput<Record<string, unknown>>(content);

  let result: Record<string, unknown>;
  if (parsed && typeof parsed === "object") {
    const knownFields = ["findings", "action", "layers", "rulings", "pismo", "raw"];
    const hasKnownField = Object.keys(parsed).some(k => knownFields.includes(k));
    result = hasKnownField ? parsed : { raw: content || "Brak odpowiedzi modelu" };
  } else {
    result = { raw: content || "Brak odpowiedzi modelu" };
  }

  // Wynik bez ustalen jest dla klienta pusta strona. Lepiej jawny blad niz
  // zaplacona analiza bez tresci — status 'error' widzi klient i straznik stanu.
  const bezTresci = !Array.isArray(result.findings) && !result.action && !result.pismo;
  if (bezTresci) {
    await zapiszZdarzenie(env, "blad.wynik_do_sparsowania", { sprawa: caseId, kod: response.stop_reason, dlugosc: content.length }, "error");
    await zakonczNiepowodzeniem(caseId, env, `Wynik API nie do sparsowania (stop_reason=${response.stop_reason})`, content);
    return;
  }

  // Dodaj metadane do wyniku — data aktualności bazy + model + koszt (dla audytu)
  result._meta = {
    legalDataDate,
    model,
    generatedAt: new Date().toISOString(),
    hasRag: ragContext.length > 0,
    // Cost i tokens NIE są ujawniane w frontend — to tylko dla logów serwerowych
  };

  // Confidence scoring — jeśli nie było RAG + output krótki = niska pewność
  const lowConfidence = !ragContext || ragContext.length === 0 || content.length < 500;
  if (lowConfidence) {
    result._meta = {
      ...result._meta as Record<string, unknown>,
      confidence: "low",
      confidenceNote: "Zalecamy weryfikację z prawnikiem — wykryto ograniczony dostęp do orzecznictwa lub niestandardową sprawę.",
    };
  }

  // Zapisz wynik
  await env.DB.prepare(
    "UPDATE cases SET status = 'completed', result = ?, updated_at = ? WHERE id = ?"
  ).bind(JSON.stringify(result), Date.now(), caseId).run();
  await powiadomOWyniku(caseId, env);
}

/**
 * Buduje kontekst RAG z Vectorize — zawiera teksty ustaw + orzeczenia.
 * Zwraca sformatowany string gotowy do wstrzyknięcia w prompt.
 */
async function buildRagContext(query: string, env: Env, topK: number): Promise<string> {
  try {
    // Utwórz embedding zapytania (bge-m3 — multilingual, wspiera polski)
    const embeddingResponse = await env.AI.run("@cf/baai/bge-m3", { text: query });
    const embedding = (embeddingResponse as { data: number[][] }).data[0];

    if (!embedding) return "";

    // Szukaj w Vectorize
    const results = await env.VECTORIZE.query(embedding, {
      topK,
      returnMetadata: "all",
    });

    if (!results.matches || results.matches.length === 0) return "";

    // Rozdziel na ustawy (tekst prawa) i orzeczenia
    const ustawy: string[] = [];
    const orzeczenia: string[] = [];

    for (const m of results.matches) {
      if (m.score < 0.4) continue; // filtruj słabe dopasowania
      const meta = m.metadata as Record<string, string>;
      const type = meta.type || "orzeczenie";

      if (type === "ustawa") {
        ustawy.push(
          `[${meta.kodeks} ${meta.artykul}] ${meta.text}`
        );
      } else {
        orzeczenia.push(
          `[${meta.signature}] ${meta.court} (${meta.date})\nTEZA: ${meta.thesis}`
        );
      }
    }

    const parts: string[] = [];
    if (ustawy.length > 0) {
      parts.push("AKTUALNE PRZEPISY PRAWA:\n\n" + ustawy.join("\n\n"));
    }
    if (orzeczenia.length > 0) {
      parts.push("AKTUALNE ORZECZNICTWO:\n\n" + orzeczenia.join("\n\n"));
    }

    return parts.join("\n\n---\n\n");
  } catch (err) {
    await bladDziennika(env, "rag", err);
    return "";
  }
}

/**
 * Pobiera datę ostatniego update bazy prawnej z D1.
 * Używane do disclaimera na wyniku analizy.
 */
async function getLegalDataDate(env: Env): Promise<string> {
  try {
    const row = await env.DB.prepare(
      "SELECT value FROM meta WHERE key = 'legal_data_updated_at'"
    ).first();
    if (row?.value) return String(row.value);
  } catch { /* tabela może nie istnieć, fallback poniżej */ }
  // Fallback — dzisiejsza data
  return new Date().toISOString().slice(0, 10);
}

/**
 * Przyjecie wyniku odeslanego przez most po zakonczeniu pracy silnika CLI.
 * Wynik bez tresci albo blad silnika uruchamia sciezke API jako zapasowa,
 * a w trybie "wylacznie" ponowny bieg CLI (najwyzej trzy biegi).
 */
export async function przyjmijWynikCli(
  caseId: string,
  request: Request,
  env: Env,
  ctx: ExecutionContext,
): Promise<Response> {
  const naglowki = { "Content-Type": "application/json" };
  let dane: {
    ok?: boolean; kod?: string; wynik?: Record<string, unknown>;
    czas_ms?: number; czas_mostu_ms?: number; model?: string; konto?: string;
  };
  try {
    dane = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Nieprawidlowy JSON" }), { status: 400, headers: naglowki });
  }

  const w = dane.wynik;
  const maTresc = !!w && (Array.isArray(w.findings) || !!w.action || !!w.pismo);
  // Straznik po 20 minutach mogl juz zakonczyc sprawe sciezka API. Spozniony wynik
  // z silnika nie nadpisuje wyniku, ktory klient mogl juz czytac, i nie wysyla
  // drugiego powiadomienia.
  const stan = await env.DB.prepare("SELECT status FROM cases WHERE id = ?")
    .bind(caseId).first<{ status: string }>();
  if (stan?.status === "completed") {
    await zapiszZdarzenie(env, "wynik.pominiety", { sprawa: caseId, kod: "juz_zakonczona", czas_ms: dane.czas_ms ?? null }, "warn");
    return new Response(JSON.stringify({ ok: true, pominiete: "juz_zakonczona" }), { headers: naglowki });
  }
  if (dane.ok && maTresc) {
    await env.DB.prepare(
      "UPDATE cases SET status = 'completed', result = ?, updated_at = ? WHERE id = ?"
    ).bind(JSON.stringify(w), Date.now(), caseId).run();
    await zapiszZdarzenie(env, "wynik.ok", { sprawa: caseId, czas_ms: dane.czas_ms ?? null, model: dane.model ?? null });
    await powiadomOWyniku(caseId, env, ctx);
    // Udany bieg tez zostawia slad — inaczej rejestr pokazuje same awarie
    // i nie wiadomo, ile analiza trwa ani na ktorym koncie sie liczyla.
    try {
      await zapiszPorownanie(caseId, {
        ok: true,
        czas_ms: dane.czas_ms,
        czas_mostu_ms: dane.czas_mostu_ms,
        model: dane.model,
        konto: dane.konto,
      }, env);
    } catch { /* diagnostyka nie przerywa sprawy */ }
    return new Response(JSON.stringify({ ok: true }), { headers: naglowki });
  }

  try {
    await zapiszPorownanie(caseId, { ok: false, kod: dane.kod, czas_ms: dane.czas_ms, czas_mostu_ms: dane.czas_mostu_ms }, env);
  } catch { /* diagnostyka nie przerywa sprawy */ }
  if (trybSilnika(env) === "wylacznie") {
    // Bez API zostaje ponowny bieg silnika (inne konto z rotacji). Po trzecim
    // nieudanym biegu sprawa konczy sie bledem zamiast krazyc bez konca.
    if (await nieudaneBiegiCli(caseId, env) < 3) {
      await zapiszZdarzenie(env, "wynik.blad_silnika", { sprawa: caseId, kod: dane.kod ?? "brak_tresci", czas_ms: dane.czas_ms ?? null, ponowienie: true }, "warn");
      ctx.waitUntil(analyzeCase(caseId, env));
      return new Response(JSON.stringify({ ok: true, ponowienie: true }), { headers: naglowki });
    }
    await zapiszZdarzenie(env, "wynik.blad_silnika", { sprawa: caseId, kod: dane.kod ?? "brak_tresci", czas_ms: dane.czas_ms ?? null, ostatni: true }, "error");
    ctx.waitUntil(analyzeCase(caseId, env, true));
    return new Response(JSON.stringify({ ok: true, blad: true }), { headers: naglowki });
  }
  await zapiszZdarzenie(env, "wynik.blad_silnika", { sprawa: caseId, kod: dane.kod ?? "brak_tresci", czas_ms: dane.czas_ms ?? null, ponowi: "api" }, "warn");
  ctx.waitUntil(analyzeCase(caseId, env, true));
  return new Response(JSON.stringify({ ok: true, zapasowa: true }), { headers: naglowki });
}
