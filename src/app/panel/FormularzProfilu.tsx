"use client";

import { useState } from "react";
import { Check, Loader2, Save } from "lucide-react";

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

export default function FormularzProfilu({ dane }: { dane: DaneProfilu }) {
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
        {stan === "blad" && <span className="text-sm text-[var(--color-error)]">{blad}</span>}
      </div>

      <p className="sm:col-span-2 text-xs text-[var(--color-text-muted)] leading-relaxed">
        Dane podpowiadamy przy kolejnym zgłoszeniu i używamy do faktury. Adres e-mail
        jest tożsamością konta — zmienia się wyłącznie przez ponowne logowanie, nie tutaj.
      </p>
    </form>
  );
}
