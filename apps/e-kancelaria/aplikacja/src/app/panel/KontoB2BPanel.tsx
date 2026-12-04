// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, KeyRound, Coins } from "lucide-react";
import { KATEGORIE_ZAMOWIEN, WORKER_URL } from "@/lib/produkty";
import { ZAKRESY_ANALIZY_B2B } from "@/data/pakiety-b2b";

export interface StanKontaB2B {
  kredyty: number;
  /** Limitu kluczy nie ma (rejestr § 14 pkt 1); pole zostaje dla zgodności ze starszym Workerem. */
  maksKluczy?: number | null;
  klucze: Array<{ id: string; prefiks: string; nazwa: string | null; created_at: number; uzyto_at: number | null }>;
}

const dataPl = (ts: number) => new Date(ts).toLocaleDateString("pl-PL", { day: "2-digit", month: "2-digit", year: "numeric" });
const liczba = (n: number) => n.toLocaleString("pl-PL");

/** Konto B2B w panelu: saldo kredytów, analiza na kredyty (zakres bez ujawniania kosztu), klucze REST API. */
export default function KontoB2BPanel({ poczatkowy }: { poczatkowy: StanKontaB2B }) {
  const [b, setB] = useState(poczatkowy);
  const [kategoria, setKategoria] = useState("");
  const [zakres, setZakres] = useState<string>(ZAKRESY_ANALIZY_B2B[0].id);
  const [opis, setOpis] = useState("");
  const [trwa, setTrwa] = useState<string | null>(null);
  const [blad, setBlad] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [nowyKlucz, setNowyKlucz] = useState<string | null>(null);
  const [zleconaSprawa, setZleconaSprawa] = useState<string | null>(null);

  const odswiez = async () => {
    const res = await fetch(`${WORKER_URL}/abonament`, { credentials: "include", cache: "no-store" });
    if (res.ok) {
      const d = (await res.json()) as { b2b: StanKontaB2B | null };
      if (d.b2b) setB(d.b2b);
    }
  };

  const wykonaj = async (opisCzynnosci: string, czynnosc: () => Promise<void>) => {
    setTrwa(opisCzynnosci);
    setBlad(null);
    setInfo(null);
    setZleconaSprawa(null);
    try {
      await czynnosc();
    } catch (e) {
      setBlad(e instanceof Error ? e.message : "Błąd połączenia.");
    } finally {
      setTrwa(null);
    }
  };

  const wyslij = async (sciezka: string, tresc: unknown) => {
    const res = await fetch(`${WORKER_URL}${sciezka}`, {
      method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(tresc),
    });
    const d = (await res.json().catch(() => ({}))) as Record<string, unknown> & { error?: string };
    if (!res.ok) throw new Error(d.error || "Operacja nie powiodła się.");
    return d;
  };

  const nowaAnaliza = () => wykonaj("Zlecam analizę…", async () => {
    const d = await wyslij("/abonament/analiza", { kategoria, opis, zakres }) as { caseId?: string; accessToken?: string };
    setInfo("Analiza zlecona.");
    setZleconaSprawa(d.caseId ?? null);
    setOpis("");
    await odswiez();
  });

  const utworzKlucz = () => wykonaj("Tworzę klucz…", async () => {
    const d = await wyslij("/abonament/klucz", {}) as { klucz?: string };
    setNowyKlucz(d.klucz ?? null);
    await odswiez();
  });

  const uniewaznij = (id: string) => wykonaj("Unieważniam klucz…", async () => {
    await wyslij("/abonament/klucz/uniewaznij", { id });
    await odswiez();
  });

  return (
    <div className="bg-[var(--color-bg-surface)] rounded-[var(--radius-card)] border border-[var(--color-border-subtle)] p-6 mb-8" id="konto-b2b">
      <h2 className="text-lg font-bold font-display mb-1 flex items-center gap-2">
        <Coins size={18} className="text-[var(--color-brand-primary)]" />
        Konto B2B
      </h2>
      <p className="text-sm text-[var(--color-text-secondary)] mb-5">
        Saldo kredytów analitycznych: <strong>{liczba(b.kredyty)}</strong>.{" "}
        <Link href="/panel/plan#pakiety-b2b" className="underline">Dokup pakiet kredytów</Link>
      </p>

      <div className="space-y-3 mb-6">
        <h3 className="text-sm font-semibold">Nowa analiza na kredyty</h3>
        <select value={zakres} onChange={(e) => setZakres(e.target.value)} className="w-full rounded-xl border border-[var(--color-border-default)] p-3 text-sm" aria-label="Zakres analizy">
          {ZAKRESY_ANALIZY_B2B.map((z) => <option key={z.id} value={z.id}>{z.etykieta}</option>)}
        </select>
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

      <div className="mb-4">
        <h3 className="text-sm font-semibold mb-2 flex items-center gap-2"><KeyRound size={14} />Klucze API</h3>
        <p className="text-xs text-[var(--color-text-muted)] mb-2">
          Dostęp przez REST API: <code>POST https://api.e-kancelaria.app/v1/analizy</code> (pola <code>kategoria</code>, <code>opis</code>, <code>zakres</code>: <code>analiza</code>, <code>pismo</code> albo <code>kompleksowa</code>) z nagłówkiem <code>Authorization: Bearer &lt;klucz&gt;</code>; wynik: <code>GET /v1/analizy/&lt;id&gt;</code>, saldo: <code>GET /v1/limity</code>.
        </p>
        {nowyKlucz && (
          <p className="rounded-lg bg-amber-50 border border-amber-300 p-3 text-xs text-amber-900 mb-2 break-all" role="status">
            Skopiuj klucz teraz — nie pokażemy go ponownie: <code>{nowyKlucz}</code>
          </p>
        )}
        <ul className="text-sm space-y-1 mb-2">
          {b.klucze.map((k) => (
            <li key={k.id} className="flex items-center justify-between gap-3">
              <span><code>{k.prefiks}…</code> {k.nazwa ? `· ${k.nazwa} ` : ""}<span className="text-xs text-[var(--color-text-muted)]">· utworzony {dataPl(k.created_at)}{k.uzyto_at ? `, użyty ${dataPl(k.uzyto_at)}` : ""}</span></span>
              <button type="button" onClick={() => uniewaznij(k.id)} disabled={!!trwa} className="text-xs underline text-red-700">Unieważnij</button>
            </li>
          ))}
          {b.klucze.length === 0 && <li className="text-xs text-[var(--color-text-muted)]">Brak kluczy.</li>}
        </ul>
        <button type="button" onClick={utworzKlucz} disabled={!!trwa || (typeof b.maksKluczy === "number" && b.klucze.length >= b.maksKluczy)}
          className="px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border-default)] text-sm font-semibold disabled:opacity-60">
          Utwórz klucz
        </button>
      </div>

      {trwa && <p className="text-sm mb-2"><Loader2 size={14} className="inline animate-spin mr-2" />{trwa}</p>}
      {blad && <p role="alert" className="text-sm text-red-700 mb-2">{blad}</p>}
      {info && (
        <p role="status" className="text-sm mb-2">
          {info}{" "}
          {zleconaSprawa && <Link href={`/wynik/${zleconaSprawa}`} className="underline text-[var(--color-text-link)]">Zobacz postęp i wynik</Link>}
        </p>
      )}
      <p className="mt-4 text-xs text-[var(--color-text-muted)]">
        Analiza, która się nie powiedzie, zwraca kredyty na konto. Pytania: <Link href="/kontakt" className="underline">kontakt</Link>.
      </p>
    </div>
  );
}
