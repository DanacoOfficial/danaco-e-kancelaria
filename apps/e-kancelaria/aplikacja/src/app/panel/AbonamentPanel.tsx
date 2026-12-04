// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, KeyRound, Layers } from "lucide-react";
import { KATEGORIE_ZAMOWIEN, WORKER_URL } from "@/lib/produkty";

export interface StanAbonamentu {
  id: string;
  produkt: { id: string; nazwa: string; zakres: string[]; api: boolean };
  status: string;
  dostep: boolean;
  rezygnacjaAt: number | null;
  oplaconyDo: number | null;
  okres: { od: number; do: number };
  uzyte: number;
  limit: number | null;
  pozostalo: number | null;
  klucze: Array<{ id: string; prefiks: string; nazwa: string | null; created_at: number; uzyto_at: number | null }>;
}

const STATUSY: Record<string, string> = {
  aktywny: "aktywny",
  zalegly: "płatność w ponawianiu",
  rezygnacja: "rezygnacja złożona — działa do końca okresu",
  zakonczony: "zakończony",
};

const dataPl = (ts: number) => new Date(ts).toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" });

/** Abonament w panelu konta: limit, nowa analiza, klucze API, rezygnacja do końca okresu. */
export default function AbonamentPanel({ poczatkowy }: { poczatkowy: StanAbonamentu }) {
  const [a, setA] = useState(poczatkowy);
  const [kategoria, setKategoria] = useState("");
  const [opis, setOpis] = useState("");
  const [trwa, setTrwa] = useState<string | null>(null);
  const [blad, setBlad] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [nowyKlucz, setNowyKlucz] = useState<string | null>(null);
  const [zalozonaSprawa, setZalozonaSprawa] = useState<string | null>(null);
  const [potwierdzRezygnacje, setPotwierdzRezygnacje] = useState(false);

  const odswiez = async () => {
    const res = await fetch(`${WORKER_URL}/abonament`, { credentials: "include", cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as { abonament: StanAbonamentu | null };
      if (d.abonament) setA(d.abonament);
    }
  };

  const wykonaj = async (opisCzynnosci: string, czynnosc: () => Promise<void>) => {
    setTrwa(opisCzynnosci);
    setBlad(null);
    setInfo(null);
    setZalozonaSprawa(null);
    try {
      await czynnosc();
    } catch (e) {
      setBlad(e instanceof Error ? e.message : "Błąd połączenia.");
    } finally {
      setTrwa(null);
    }
  };

  const wyslijZadanie = async (sciezka: string, tresc: unknown) => {
    const res = await fetch(`${WORKER_URL}${sciezka}`, {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(tresc),
    });
    const d = (await res.json().catch(() => ({}))) as Record<string, unknown> & { error?: string };
    if (!res.ok) throw new Error(d.error || "Operacja nie powiodła się.");
    return d;
  };

  const nowaAnaliza = () => wykonaj("Zakładam analizę…", async () => {
    const d = await wyslijZadanie("/abonament/analiza", { kategoria, opis }) as { caseId?: string; accessToken?: string };
    setInfo("Analiza założona.");
    setZalozonaSprawa(d.caseId ?? null);
    setOpis("");
    await odswiez();
  });

  const nowyKluczApi = () => wykonaj("Tworzę klucz…", async () => {
    const d = await wyslijZadanie("/abonament/klucz", {}) as { klucz?: string };
    setNowyKlucz(d.klucz ?? null);
    await odswiez();
  });

  const uniewaznij = (id: string) => wykonaj("Unieważniam klucz…", async () => {
    await wyslijZadanie("/abonament/klucz/uniewaznij", { id });
    await odswiez();
  });

  const zrezygnuj = () => wykonaj("Zapisuję rezygnację…", async () => {
    const res = await fetch("/api/stripe/rezygnacja", { method: "POST" });
    const d = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) throw new Error(d.error || "Nie udało się zapisać rezygnacji.");
    setPotwierdzRezygnacje(false);
    setInfo("Rezygnacja zapisana. Abonament działa do końca opłaconego okresu.");
    await odswiez();
  });

  const mozeAnalizowac = a.dostep && (a.pozostalo === null || a.pozostalo > 0);
  const mozeRezygnowac = a.status === "aktywny" || a.status === "zalegly";

  return (
    <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 mb-8" id="abonament">
      <h2 className="text-lg font-bold font-display mb-1 flex items-center gap-2">
        <Layers size={18} className="text-[var(--color-brand-primary)]" />
        Abonament: {a.produkt.nazwa}
      </h2>
      <p className="text-sm text-[var(--color-text-secondary)] mb-4">
        Stan: {STATUSY[a.status] ?? a.status}
        {a.rezygnacjaAt && a.oplaconyDo ? ` (do ${dataPl(a.oplaconyDo)})` : ""}
      </p>

      <dl className="grid sm:grid-cols-3 gap-3 text-sm mb-5">
        <div><dt className="text-[var(--color-text-muted)]">Okres rozliczeniowy</dt><dd className="font-semibold">{dataPl(a.okres.od)} – {dataPl(a.okres.do)}</dd></div>
        <div><dt className="text-[var(--color-text-muted)]">Wykorzystano</dt><dd className="font-semibold">{a.uzyte}{a.limit !== null ? ` z ${a.limit}` : ""} analiz</dd></div>
        <div><dt className="text-[var(--color-text-muted)]">Pozostało</dt><dd className="font-semibold">{a.pozostalo === null ? "bez limitu" : a.pozostalo}</dd></div>
      </dl>

      {a.limit !== null && (
        <div className="h-2 rounded-full bg-[var(--color-bg-surface-2)] overflow-hidden mb-5" role="progressbar" aria-valuemin={0} aria-valuemax={a.limit} aria-valuenow={a.uzyte} aria-label="Wykorzystanie limitu analiz">
          <div className="h-full bg-[var(--color-brand-primary)]" style={{ width: `${Math.min(100, (a.uzyte / a.limit) * 100)}%` }} />
        </div>
      )}

      {mozeAnalizowac ? (
        <div className="space-y-3 mb-6">
          <h3 className="text-sm font-semibold">Nowa analiza w ramach abonamentu</h3>
          <select value={kategoria} onChange={(e) => setKategoria(e.target.value)} className="w-full rounded-xl border border-[var(--color-border-default)] p-3 text-sm" aria-label="Rodzaj sprawy">
            <option value="">Rodzaj sprawy…</option>
            {KATEGORIE_ZAMOWIEN.map((k) => <option key={k.id} value={k.id}>{k.etykieta}</option>)}
          </select>
          <textarea value={opis} onChange={(e) => setOpis(e.target.value)} rows={6} maxLength={8000} aria-label="Opis sprawy"
            className="w-full rounded-xl border border-[var(--color-border-default)] p-3 text-sm" placeholder="Opisz sprawę: strony, żądania, dowody, etap, terminy (co najmniej 20 znaków)." />
          <button type="button" onClick={nowaAnaliza} disabled={!!trwa || !kategoria || opis.trim().length < 20}
            className="px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold disabled:opacity-60">
            Uruchom analizę
          </button>
        </div>
      ) : (
        <p className="text-sm text-[var(--color-text-secondary)] mb-6">
          {a.dostep ? "Limit analiz w tym okresie rozliczeniowym został wykorzystany. Nowy okres zaczyna się " + dataPl(a.okres.do) + "." : "Abonament nie jest aktywny — nowe analizy w jego ramach są niedostępne."}
        </p>
      )}

      {a.produkt.api && a.dostep && (
        <div className="mb-6">
          <h3 className="text-sm font-semibold mb-2 flex items-center gap-2"><KeyRound size={14} />Klucze API</h3>
          <p className="text-xs text-[var(--color-text-muted)] mb-2">
            Dostęp przez REST API: <code>POST https://api.e-kancelaria.app/v1/analizy</code> z nagłówkiem <code>Authorization: Bearer &lt;klucz&gt;</code>; wynik: <code>GET /v1/analizy/&lt;id&gt;</code>, limit: <code>GET /v1/limity</code>.
          </p>
          {nowyKlucz && (
            <p className="rounded-lg bg-amber-50 border border-amber-300 p-3 text-xs text-amber-900 mb-2 break-all" role="status">
              Skopiuj klucz teraz — nie pokażemy go ponownie: <code>{nowyKlucz}</code>
            </p>
          )}
          <ul className="text-sm space-y-1 mb-2">
            {a.klucze.map((k) => (
              <li key={k.id} className="flex items-center justify-between gap-3">
                <span><code>{k.prefiks}…</code> {k.nazwa ? `· ${k.nazwa} ` : ""}<span className="text-xs text-[var(--color-text-muted)]">· utworzony {dataPl(k.created_at)}{k.uzyto_at ? `, użyty ${dataPl(k.uzyto_at)}` : ""}</span></span>
                <button type="button" onClick={() => uniewaznij(k.id)} disabled={!!trwa} className="text-xs underline text-red-700">Unieważnij</button>
              </li>
            ))}
            {a.klucze.length === 0 && <li className="text-xs text-[var(--color-text-muted)]">Brak kluczy.</li>}
          </ul>
          <button type="button" onClick={nowyKluczApi} disabled={!!trwa || a.klucze.length >= 5}
            className="px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm font-semibold disabled:opacity-60">
            Utwórz klucz
          </button>
        </div>
      )}

      {trwa && <p className="text-sm mb-2"><Loader2 size={14} className="inline animate-spin mr-2" />{trwa}</p>}
      {blad && <p role="alert" className="text-sm text-red-700 mb-2">{blad}</p>}
      {info && (
        <p role="status" className="text-sm mb-2">
          {info}{" "}
          {zalozonaSprawa && <Link href={`/wynik/${zalozonaSprawa}`} className="underline text-[var(--color-text-link)]">Zobacz postęp i wynik</Link>}
        </p>
      )}

      {mozeRezygnowac && (
        <div className="pt-4 border-t border-[var(--color-border-subtle)]">
          {!potwierdzRezygnacje ? (
            <button type="button" onClick={() => setPotwierdzRezygnacje(true)} className="text-sm underline text-[var(--color-text-secondary)]">Zrezygnuj z abonamentu</button>
          ) : (
            <div className="text-sm space-y-2">
              <p>Abonament będzie działał do końca opłaconego okresu, a kolejna opłata nie zostanie pobrana. Potwierdzasz rezygnację?</p>
              <div className="flex gap-3">
                <button type="button" onClick={zrezygnuj} disabled={!!trwa} className="px-4 py-2 rounded-[var(--radius-button)] bg-red-700 text-white font-semibold disabled:opacity-60">Tak, rezygnuję</button>
                <button type="button" onClick={() => setPotwierdzRezygnacje(false)} className="px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border-default)]">Zostaję</button>
              </div>
            </div>
          )}
        </div>
      )}
      <p className="mt-4 text-xs text-[var(--color-text-muted)]">
        Pytania o abonament: <Link href="/kontakt" className="underline">kontakt</Link>.
      </p>
    </div>
  );
}
