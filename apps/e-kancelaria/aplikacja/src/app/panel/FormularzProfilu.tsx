// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState } from "react";
import { Check, Loader2, Save } from "lucide-react";
import Przycisk from "@/components/ui/Przycisk";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export interface DaneProfilu {
  imie_nazwisko: string | null;
  telefon: string | null;
  firma: string | null;
  nip: string | null;
  adres: string | null;
  kod_pocztowy: string | null;
  miejscowosc: string | null;
}

const POLA: Array<{ klucz: keyof DaneProfilu; etykieta: string; podpowiedz?: string; szerokie?: boolean; typ?: string }> = [
  { klucz: "imie_nazwisko", etykieta: "Imię i nazwisko", podpowiedz: "Jan Kowalski", szerokie: true },
  { klucz: "telefon", etykieta: "Telefon", podpowiedz: "+48 600 100 200", typ: "tel" },
  { klucz: "adres", etykieta: "Ulica i numer", podpowiedz: "ul. Przykładowa 12/3", szerokie: true },
  { klucz: "kod_pocztowy", etykieta: "Kod pocztowy", podpowiedz: "00-001" },
  { klucz: "miejscowosc", etykieta: "Miejscowość", podpowiedz: "Warszawa" },
  { klucz: "firma", etykieta: "Firma (do faktury)", podpowiedz: "Nazwa firmy", szerokie: true },
  { klucz: "nip", etykieta: "NIP", podpowiedz: "1234567890" },
];

function ZmianaEmail({ obecny }: { obecny: string }) {
  const [nowy, setNowy] = useState("");
  const [stan, setStan] = useState<"gotowy" | "wysyla" | "wyslany" | "blad">("gotowy");
  const [komunikat, setKomunikat] = useState("");

  async function wyslij(e: React.FormEvent) {
    e.preventDefault();
    setStan("wysyla");
    setKomunikat("");
    try {
      const res = await fetch(`${WORKER_URL}/users/me/zmien-email`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: nowy }),
      });
      const d = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok || !d.ok) {
        setKomunikat(d.error || "Nie udało się wysłać wiadomości. Spróbuj ponownie.");
        setStan("blad");
        return;
      }
      setKomunikat(d.message || "Sprawdź skrzynkę nowego adresu i potwierdź zmianę.");
      setStan("wyslany");
    } catch {
      setKomunikat("Brak połączenia z serwerem.");
      setStan("blad");
    }
  }

  return (
    <form onSubmit={wyslij} className="mt-6 pt-6 border-t border-[var(--color-border-subtle)]">
      <h3 className="text-sm font-bold mb-1">Adres e-mail konta</h3>
      <p className="text-xs text-[var(--color-text-muted)] mb-3">
        Obecny adres: <span className="font-medium text-[var(--color-text-primary)]">{obecny}</span>. Na nowy adres wyślemy odsyłacz
        potwierdzający — zmiana nastąpi po jego kliknięciu.
      </p>
      <div className="flex flex-col sm:flex-row gap-3">
        <label htmlFor="nowy-email" className="sr-only">Nowy adres e-mail</label>
        <input
          id="nowy-email"
          type="email"
          required
          autoComplete="email"
          value={nowy}
          onChange={(e) => { setNowy(e.target.value); if (stan !== "gotowy") setStan("gotowy"); }}
          placeholder="nowy@adres.pl"
          className="flex-1 px-3 py-2 rounded-[var(--radius-input)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-page)] text-sm"
        />
        <Przycisk type="submit" disabled={stan === "wysyla" || !nowy}>
          {stan === "wysyla" ? "Wysyłam…" : "Wyślij odsyłacz"}
        </Przycisk>
      </div>
      {komunikat && (
        <p role="status" className={`text-sm mt-2 ${stan === "blad" ? "text-[var(--color-error)]" : "text-[var(--color-success)]"}`}>{komunikat}</p>
      )}
    </form>
  );
}

export default function FormularzProfilu({ dane, email }: { dane: DaneProfilu; email?: string }) {
  const [wartosci, setWartosci] = useState<DaneProfilu>(dane);
  const [stan, setStan] = useState<"gotowy" | "zapisuje" | "zapisany" | "blad">("gotowy");
  const [blad, setBlad] = useState("");

  const zmien = (klucz: keyof DaneProfilu, v: string) => {
    setWartosci((p) => ({ ...p, [klucz]: v }));
    if (stan === "zapisany" || stan === "blad") setStan("gotowy");
  };

  async function zapisz(e: React.FormEvent) {
    e.preventDefault();
    setStan("zapisuje");
    setBlad("");
    try {
      const res = await fetch(`${WORKER_URL}/users/me/profil`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(wartosci),
      });
      const d = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !d.ok) {
        setBlad(d.error || "Nie udało się zapisać. Spróbuj ponownie.");
        setStan("blad");
        return;
      }
      setStan("zapisany");
    } catch {
      setBlad("Brak połączenia z serwerem.");
      setStan("blad");
    }
  }

  return (
    <>
    <form onSubmit={zapisz} className="grid sm:grid-cols-2 gap-4">
      {POLA.map((p) => (
        <div key={p.klucz} className={p.szerokie ? "sm:col-span-2" : ""}>
          <label
            htmlFor={`profil-${p.klucz}`}
            className="block text-xs font-medium text-[var(--color-text-muted)] mb-1.5"
          >
            {p.etykieta}
          </label>
          <input
            id={`profil-${p.klucz}`}
            type={p.typ || "text"}
            value={wartosci[p.klucz] ?? ""}
            onChange={(e) => zmien(p.klucz, e.target.value)}
            placeholder={p.podpowiedz}
            inputMode={p.klucz === "nip" ? "numeric" : undefined}
            className="w-full px-3.5 py-2.5 rounded-[var(--radius-input)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-page)] text-sm focus:outline-none focus:border-[var(--color-brand-primary)] transition-colors"
          />
        </div>
      ))}

      <div className="sm:col-span-2 flex items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={stan === "zapisuje"}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white text-sm font-semibold hover:bg-[var(--color-brand-primary-hover)] transition-colors disabled:opacity-50"
        >
          {stan === "zapisuje" ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
          {stan === "zapisuje" ? "Zapisuję…" : "Zapisz dane"}
        </button>
        {stan === "zapisany" && (
          <span className="inline-flex items-center gap-1.5 text-sm text-[var(--color-brand-primary)]">
            <Check size={15} /> Zapisano
          </span>
        )}
        {stan === "blad" && <span role="alert" className="text-sm text-[var(--color-error)]">{blad}</span>}
      </div>

      <p className="sm:col-span-2 text-xs text-[var(--color-text-muted)] leading-relaxed">
        Dane podpowiadamy przy kolejnym zgłoszeniu i używamy do faktury.
      </p>
    </form>
    {email && <ZmianaEmail obecny={email} />}
    </>
  );
}
