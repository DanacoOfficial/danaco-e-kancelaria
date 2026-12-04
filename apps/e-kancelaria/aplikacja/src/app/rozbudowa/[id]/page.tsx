// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { ADDONS, PRODUKTY_DOKUPIENIA } from "@/data/plans";
import ZgodyZamowienia from "@/components/form/ZgodyZamowienia";
import { ROZSZERZENIA_PLIKOW_ZGLOSZENIA, wybierzPlikiZgloszenia } from "@/components/form/pliki-zgloszenia";
import { ZGODY_POCZATKOWE, zgodyKompletne, zgodyDoZapisu, type ZgodyFormularza } from "@/lib/zgody";
import { bruttoZNetto, kwotaZGroszami } from "@/lib/vat";
import CenaNetto from "@/components/ui/CenaNetto";
import RozbicieVat from "@/components/ui/RozbicieVat";
import { odczytajToken, parsujDokupienie, surowoDokupienie, zapiszDokupienie, zapiszToken, type UtworzoneRozszerzenie } from "./pamiec";

const bezSubskrypcji = () => () => {};

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";
const ROZBUDOWA = "rozbudowa-analizy";

interface Oferta {
  sprawa: string;
  pakiet: string;
  kategoria: string;
  produkty: { id: string; kwota: number | null }[];
}


export default function RozbudowaPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Rozbudowa />
    </Suspense>
  );
}

/** Rozbudowa analizy (cena z ROZBUDOWA_ANALIZY) i rozszerzenia Lex Boost dokupowane z linku w mailu z wynikiem. */
function Rozbudowa() {
  const params = useParams<{ id: string }>();
  const szukaj = useSearchParams();
  const tokenZAdresu = szukaj?.get("token") ?? "";
  const anulowano = szukaj?.get("anulowano") === "1";
  const sprawa = params?.id ?? "";
  // Powrót z przerwanej płatności nie niesie tokenu w adresie – bierzemy go z pamięci sesji (w efekcie i przy zamówieniu).
  const tokenRodzica = () => tokenZAdresu || odczytajToken(sprawa);
  const token = tokenZAdresu;
  const [oferta, setOferta] = useState<Oferta | null>(null);
  const [blad, setBlad] = useState<string | null>(null);
  const [wybor, setWybor] = useState(ROZBUDOWA);
  const [opis, setOpis] = useState("");
  const [pliki, setPliki] = useState<File[]>([]);
  const [wysylanie, setWysylanie] = useState(false);
  const [zgody, setZgody] = useState<ZgodyFormularza>(ZGODY_POCZATKOWE);
  // Sprawa dokupienia utworzona przed przeładowaniem wraca z pamięci sesji (klucz zawiera wybór), zamiast powstawać drugi raz.
  const [lokalne, setLokalne] = useState<{ wybor: string; nowa: UtworzoneRozszerzenie } | null>(null);
  const zapisane = useSyncExternalStore(bezSubskrypcji, () => surowoDokupienie(sprawa, wybor), () => null);
  const utworzoneRozszerzenie = lokalne?.wybor === wybor ? lokalne.nowa : parsujDokupienie(zapisane);
  const [bladPlikow, setBladPlikow] = useState<string | null>(null);
  const przeslanePliki = useRef(new Set<File>());
  const [przeslane, setPrzeslane] = useState<File[]>([]);

  useEffect(() => {
    if (!sprawa) return;
    if (tokenZAdresu) zapiszToken(sprawa, tokenZAdresu);
    const tokenOferty = tokenRodzica();
    fetch(`${WORKER_URL}/dokupienie/${sprawa}?token=${encodeURIComponent(tokenOferty)}`, { credentials: "include" })
      .then(async (r) => {
        const d = await r.json().catch(() => ({})) as Partial<Oferta> & { error?: string };
        if (!r.ok || !Array.isArray(d.produkty)) throw new Error(d.error || "Nie udało się otworzyć sprawy.");
        setOferta(d as Oferta);
      })
      .catch((e: unknown) => setBlad(e instanceof Error && e.message !== "Failed to fetch"
        ? e.message
        : "Nie udało się otworzyć sprawy. Sprawdź połączenie i odśwież stronę."));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sprawa, tokenZAdresu]);

  const produkt = PRODUKTY_DOKUPIENIA.find((p) => p.id === wybor);
  const wybranaKwota = oferta?.produkty.find((p) => p.id === wybor)?.kwota ?? (produkt ? produkt.price * 100 : null);
  const dodatek = ADDONS.find((a) => a.id === wybor);
  const wymagaOpisu = wybor === ROZBUDOWA;

  const zamow = async () => {
    if (!oferta || !produkt) return;
    if (wymagaOpisu && opis.trim().length < 20) {
      setBlad("Opisz nowe okoliczności albo nowy dokument (co najmniej 20 znaków).");
      return;
    }
    if (!zgodyKompletne(zgody)) {
      setBlad("Zaznacz wymagane zgody i oświadczenia przed przejściem do płatności.");
      return;
    }
    setWysylanie(true);
    setBlad(null);
    try {
      let nowa = utworzoneRozszerzenie;
      if (!nowa) {
        const r = await fetch(`${WORKER_URL}/dokupienie`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ rodzic: sprawa, token: tokenRodzica(), rodzaj: wybor, opis, zgody: zgodyDoZapisu(zgody) }),
        });
        const dane = await r.json().catch(() => ({})) as { caseId?: string; accessToken?: string; kategoria?: string; email?: string; kwota?: number; error?: string };
        if (!r.ok || !dane.caseId) throw new Error(dane.error || "Nie udało się przyjąć zamówienia.");
        if (!dane.accessToken) throw new Error("Serwer nie zwrócił tokenu nowej sprawy. Nie można bezpiecznie kontynuować checkoutu.");
        nowa = {
          caseId: dane.caseId,
          accessToken: dane.accessToken,
          kategoria: dane.kategoria,
          email: dane.email,
          kwota: dane.kwota,
        };
        setLokalne({ wybor, nowa });
        zapiszDokupienie(sprawa, wybor, nowa);
        zapiszToken(nowa.caseId, nowa.accessToken);
      }

      // Nie przechodź do płatności, jeśli któregokolwiek pliku nie udało się zapisać.
      for (const plik of pliki) {
        if (przeslanePliki.current.has(plik)) continue;
        const fd = new FormData();
        fd.append("file", plik);
        fd.append("caseId", nowa.caseId);
        fd.append("accessToken", nowa.accessToken);
        let upload: Response;
        try {
          upload = await fetch(`${WORKER_URL}/files`, { method: "POST", body: fd });
        } catch {
          throw new Error(`Nie udało się przesłać pliku „${plik.name}” z powodu błędu połączenia. Spróbuj ponownie.`);
        }
        const wynikUploadu = await upload.json().catch(() => ({})) as { error?: string };
        if (!upload.ok) {
          throw new Error(`Nie udało się przesłać pliku „${plik.name}”: ${wynikUploadu.error || `serwer zwrócił błąd ${upload.status}`}`);
        }
        przeslanePliki.current.add(plik);
        setPrzeslane((p) => [...p, plik]);
      }

      const k = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // Worker podaje cenę netto z cennika; kasa przyjmuje kwotę brutto pokazaną w podsumowaniu.
          email: nowa.email, category: nowa.kategoria, amount: nowa.kwota ? bruttoZNetto(nowa.kwota) : undefined, planId: wybor,
          caseId: nowa.caseId, accessToken: nowa.accessToken,
        }),
      });
      const kasa = await k.json().catch(() => ({})) as { url?: string; error?: string };
      if (!k.ok || !kasa.url) throw new Error(kasa.error || "Nie udało się utworzyć sesji płatności.");
      window.location.href = kasa.url;
    } catch (e) {
      setBlad(e instanceof Error ? e.message : "Błąd połączenia. Spróbuj ponownie.");
    } finally {
      setWysylanie(false);
    }
  };

  return (
    <>
      <Navbar />
      <main id="main-content" className="flex-1 bg-[var(--color-bg-page)] pt-24 pb-16">
        <div className="mx-auto max-w-[var(--container-narrow)] px-6">
          <h1 className="text-3xl font-bold mb-2 font-display">Rozbudowa analizy</h1>
          <p className="text-sm text-[var(--color-text-secondary)] mb-6">
            Nowe pismo od strony przeciwnej, wyrok, postanowienie, zmiana okoliczności — platforma pamięta kontekst poprzedniej analizy i aktualizuje wnioski bez opisywania sprawy od nowa.
          </p>

          {anulowano && (
            <p role="status" className="mb-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-2)] px-4 py-3 text-sm">
              Płatność została przerwana – możesz spróbować ponownie.
            </p>
          )}

          {!oferta && !blad && <p className="text-sm text-[var(--color-text-muted)]"><Loader2 size={14} className="inline animate-spin mr-2" />Wczytuję sprawę…</p>}

          {oferta && (
            <div data-czat-omija className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 space-y-5">
              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2">Wybierz</legend>
                {oferta.produkty.map((p) => {
                  const opisProduktu = PRODUKTY_DOKUPIENIA.find((x) => x.id === p.id);
                  const d = ADDONS.find((a) => a.id === p.id);
                  return (
                    <label key={p.id} className={`flex items-start gap-3 px-4 py-3 rounded-xl border cursor-pointer ${wybor === p.id ? "border-[var(--color-brand-primary)] bg-[var(--color-bg-brand-subtle)]" : "border-[var(--color-border-subtle)]"}`}>
                      <input type="radio" name="produkt" value={p.id} checked={wybor === p.id} disabled={wysylanie} onChange={() => setWybor(p.id)} className="mt-1" />
                      <span className="flex-1">
                        <span className="text-sm font-semibold">{opisProduktu?.name}</span>
                        {d && <span className="block text-xs text-[var(--color-text-muted)]">{d.tagline}</span>}
                      </span>
                      <CenaNetto kwota={`${(p.kwota ?? 0) / 100} zł`} className="text-sm font-bold" />
                    </label>
                  );
                })}
              </fieldset>

              {dodatek && (
                <ul className="space-y-1">
                  {dodatek.features.map((f) => (
                    <li key={f} className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)]">
                      <Check size={10} className="text-[var(--color-brand-primary)] shrink-0" />{f}
                    </li>
                  ))}
                </ul>
              )}

              <label className="block">
                <span className="text-sm font-medium">
                  {wymagaOpisu ? "Co się zmieniło w sprawie?" : "Uwagi do analizy (opcjonalnie)"}
                </span>
                <textarea value={opis} disabled={wysylanie || !!utworzoneRozszerzenie} onChange={(e) => setOpis(e.target.value)} rows={6} maxLength={8000}
                  className="mt-1 w-full rounded-xl border border-[var(--color-border-default)] p-3 text-sm"
                  placeholder="Np. nowe pismo strony przeciwnej" />
              </label>

              <div>
                <label className="block">
                  <span className="text-sm font-medium">Nowe dokumenty (opcjonalnie)</span>
                  <input type="file" multiple accept={ROZSZERZENIA_PLIKOW_ZGLOSZENIA} disabled={wysylanie}
                    onChange={(e) => {
                      const { przyjete, bledy } = wybierzPlikiZgloszenia(pliki, Array.from(e.target.files ?? []));
                      setPliki((p) => [...p, ...przyjete]);
                      setBladPlikow(bledy.length ? bledy.join(" · ") : null);
                      e.target.value = "";
                    }}
                    className="mt-1 block text-sm" />
                </label>
                {bladPlikow && <p role="alert" className="mt-1 text-xs text-red-700">{bladPlikow}</p>}
                {pliki.length > 0 && (
                  <ul className="mt-2 space-y-1" aria-label={`Wybrane dokumenty (${pliki.length})`}>
                    {pliki.map((plik, i) => (
                      <li key={`${plik.name}-${i}`} className="flex items-center gap-2 text-xs text-[var(--color-text-secondary)]">
                        <span className="flex-1 truncate">{plik.name}</span>
                        {przeslane.includes(plik)
                          ? <span className="text-[var(--color-text-muted)]">przesłany</span>
                          : (
                            <button type="button" disabled={wysylanie}
                              onClick={() => setPliki((p) => p.filter((_, j) => j !== i))}
                              aria-label={`Usuń ${plik.name}`}
                              className="p-1 rounded hover:bg-[var(--color-bg-surface-2)] disabled:opacity-50">
                              <X size={12} />
                            </button>
                          )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {wybranaKwota !== null && (
                <div className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-2)] p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2">Podsumowanie zamówienia</p>
                  <RozbicieVat nettoGr={wybranaKwota} />
                </div>
              )}

              <ZgodyZamowienia zgody={zgody} disabled={wysylanie || !!utworzoneRozszerzenie} onZmiana={(k, v) => setZgody((p) => ({ ...p, [k]: v }))} />

              <button type="button" onClick={zamow} disabled={wysylanie || !zgodyKompletne(zgody)}
                className="w-full px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold disabled:opacity-60">
                {wysylanie ? <><Loader2 size={16} className="inline animate-spin" aria-hidden="true" /><span className="sr-only">Przekierowuję do płatności…</span></> : wybranaKwota !== null ? `Zapłać ${kwotaZGroszami(bruttoZNetto(wybranaKwota))}` : "Zapłać"}
              </button>
            </div>
          )}

          {blad && <p role="alert" className="mt-4 text-sm text-red-700">{blad}</p>}

          <p className="mt-6 text-sm">
            <Link href={`/wynik/${sprawa}${token ? `?token=${encodeURIComponent(token)}` : ""}`} className="text-[var(--color-text-link)] hover:underline">
              Wróć do wyniku analizy
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
