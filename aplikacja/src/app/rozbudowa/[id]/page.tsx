"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { ADDONS, PRODUKTY_DOKUPIENIA } from "@/data/plans";
import ZgodyZamowienia from "@/components/form/ZgodyZamowienia";
import { ZGODY_POCZATKOWE, zgodyKompletne, zgodyDoZapisu, type ZgodyFormularza } from "@/lib/zgody";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";
const ROZBUDOWA = "rozbudowa-analizy";
const MAKS_PLIKOW = 10;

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

/** Rozbudowa analizy (149 zł) i rozszerzenia Lex Boost dokupowane z linku w mailu z wynikiem. */
function Rozbudowa() {
  const params = useParams<{ id: string }>();
  const token = useSearchParams()?.get("token") ?? "";
  const sprawa = params?.id ?? "";
  const [oferta, setOferta] = useState<Oferta | null>(null);
  const [blad, setBlad] = useState<string | null>(null);
  const [wybor, setWybor] = useState(ROZBUDOWA);
  const [opis, setOpis] = useState("");
  const [pliki, setPliki] = useState<File[]>([]);
  const [wysylanie, setWysylanie] = useState(false);
  const [zgody, setZgody] = useState<ZgodyFormularza>(ZGODY_POCZATKOWE);

  useEffect(() => {
    if (!sprawa) return;
    fetch(`${WORKER_URL}/dokupienie/${sprawa}?token=${encodeURIComponent(token)}`, { credentials: "include" })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Nie udało się otworzyć sprawy.");
        setOferta(d as Oferta);
      })
      .catch((e: Error) => setBlad(e.message));
  }, [sprawa, token]);

  const produkt = PRODUKTY_DOKUPIENIA.find((p) => p.id === wybor);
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
      const r = await fetch(`${WORKER_URL}/dokupienie`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ rodzic: sprawa, token, rodzaj: wybor, opis, zgody: zgodyDoZapisu(zgody) }),
      });
      const nowa = await r.json() as { caseId?: string; accessToken?: string; kategoria?: string; email?: string; kwota?: number; error?: string };
      if (!r.ok || !nowa.caseId) throw new Error(nowa.error || "Nie udało się przyjąć zamówienia.");
      // Pliki trafiają do nowej sprawy jej własnym tokenem (/files dopisuje klucze).
      for (const plik of pliki.slice(0, MAKS_PLIKOW)) {
        const fd = new FormData();
        fd.append("file", plik);
        fd.append("caseId", nowa.caseId);
        fd.append("accessToken", nowa.accessToken ?? "");
        await fetch(`${WORKER_URL}/files`, { method: "POST", body: fd }).catch(() => undefined);
      }
      try { sessionStorage.setItem(`lexai_token_${nowa.caseId}`, nowa.accessToken ?? ""); } catch { /* tryb prywatny */ }
      const k = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: nowa.email, category: nowa.kategoria, amount: nowa.kwota, planId: wybor, caseId: nowa.caseId,
        }),
      });
      const kasa = await k.json() as { url?: string; error?: string };
      if (!kasa.url) throw new Error(kasa.error || "Nie udało się utworzyć sesji płatności.");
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

          {!oferta && !blad && <p className="text-sm text-[var(--color-text-muted)]"><Loader2 size={14} className="inline animate-spin mr-2" />Wczytuję sprawę…</p>}

          {oferta && (
            <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 space-y-5">
              <fieldset className="space-y-2">
                <legend className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)] mb-2">Wybierz</legend>
                {oferta.produkty.map((p) => {
                  const opisProduktu = PRODUKTY_DOKUPIENIA.find((x) => x.id === p.id);
                  const d = ADDONS.find((a) => a.id === p.id);
                  return (
                    <label key={p.id} className={`flex items-start gap-3 px-4 py-3 rounded-xl border cursor-pointer ${wybor === p.id ? "border-[var(--color-brand-primary)] bg-[var(--color-bg-brand-subtle)]" : "border-[var(--color-border-subtle)]"}`}>
                      <input type="radio" name="produkt" value={p.id} checked={wybor === p.id} onChange={() => setWybor(p.id)} className="mt-1" />
                      <span className="flex-1">
                        <span className="text-sm font-semibold">{opisProduktu?.name}</span>
                        {d && <span className="block text-xs text-[var(--color-text-muted)]">{d.tagline}</span>}
                      </span>
                      <span className="text-sm font-bold">{(p.kwota ?? 0) / 100} zł</span>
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
                <textarea value={opis} onChange={(e) => setOpis(e.target.value)} rows={6} maxLength={8000}
                  className="mt-1 w-full rounded-xl border border-[var(--color-border-default)] p-3 text-sm"
                  placeholder="Np. nowe pismo strony przeciwnej" />
              </label>

              <label className="block">
                <span className="text-sm font-medium">Nowe dokumenty (opcjonalnie)</span>
                <input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  onChange={(e) => setPliki(Array.from(e.target.files ?? []).slice(0, MAKS_PLIKOW))}
                  className="mt-1 block text-sm" />
              </label>

              <ZgodyZamowienia zgody={zgody} onZmiana={(k, v) => setZgody((p) => ({ ...p, [k]: v }))} />

              <button type="button" onClick={zamow} disabled={wysylanie || !zgodyKompletne(zgody)}
                className="w-full px-6 py-3 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold disabled:opacity-60">
                {wysylanie ? <Loader2 size={16} className="inline animate-spin" /> : `Zapłać ${produkt?.price ?? ""} zł`}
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
