"use client";

import { useState } from "react";
import { Download, Loader2, Trash2, BellRing, BellOff } from "lucide-react";
import { adresSerwisu } from "@/lib/strefa-klienta";

const WORKER_URL = process.env.NEXT_PUBLIC_WORKER_URL || "https://api.e-kancelaria.app";

export default function DaneKonta({ newsletterWlaczony }: { newsletterWlaczony: boolean }) {
  const [newsletter, setNewsletter] = useState(newsletterWlaczony);
  const [zajety, setZajety] = useState<"" | "newsletter" | "eksport" | "usuwanie">("");
  const [potwierdzenie, setPotwierdzenie] = useState("");
  const [blad, setBlad] = useState("");

  async function przelaczNewsletter() {
    setZajety("newsletter");
    setBlad("");
    try {
      const res = await fetch(`${WORKER_URL}/users/me/newsletter`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wlaczony: !newsletter }),
      });
      if (res.ok) setNewsletter((v) => !v);
      else setBlad("Nie udało się zmienić ustawienia.");
    } catch {
      setBlad("Brak połączenia z serwerem.");
    } finally {
      setZajety("");
    }
  }

  async function pobierzDane() {
    setZajety("eksport");
    setBlad("");
    try {
      const res = await fetch(`${WORKER_URL}/users/me/eksport`, { credentials: "include" });
      if (!res.ok) {
        setBlad("Nie udało się przygotować kopii danych.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "e-kancelaria-moje-dane.json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setBlad("Brak połączenia z serwerem.");
    } finally {
      setZajety("");
    }
  }

  async function usunKonto() {
    if (potwierdzenie.trim().toUpperCase() !== "USUWAM") return;
    setZajety("usuwanie");
    setBlad("");
    try {
      const res = await fetch(`${WORKER_URL}/users/me/usun`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      if (res.ok) window.location.href = adresSerwisu("/");
      else {
        const d = (await res.json().catch(() => ({}))) as { error?: string; kod?: string };
        setBlad(d.kod === "aktywny_abonament" && d.error ? d.error : "Nie udało się usunąć konta. Napisz na support@e-kancelaria.app");
      }
    } catch {
      setBlad("Brak połączenia z serwerem.");
    } finally {
      setZajety("");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium">Newsletter prawny</p>
          <p className="text-xs text-[var(--color-text-muted)]">
            {newsletter ? "Otrzymujesz wiadomości o zmianach w prawie." : "Nie wysyłamy Ci newslettera."}
          </p>
        </div>
        <button
          onClick={przelaczNewsletter}
          disabled={zajety === "newsletter"}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border-subtle)] text-sm font-medium hover:border-[var(--color-brand-primary)] transition-colors disabled:opacity-50"
        >
          {zajety === "newsletter" ? <Loader2 size={15} className="animate-spin" />
            : newsletter ? <BellOff size={15} /> : <BellRing size={15} />}
          {newsletter ? "Wypisz mnie" : "Zapisz mnie"}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-[var(--color-border-subtle)]">
        <div>
          <p className="text-sm font-medium">Kopia Twoich danych</p>
          <p className="text-xs text-[var(--color-text-muted)]">
            Plik JSON z danymi konta i wszystkimi sprawami (art. 15 i 20 RODO).
          </p>
        </div>
        <button
          onClick={pobierzDane}
          disabled={zajety === "eksport"}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-border-subtle)] text-sm font-medium hover:border-[var(--color-brand-primary)] transition-colors disabled:opacity-50"
        >
          {zajety === "eksport" ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}
          Pobierz dane
        </button>
      </div>

      <div className="pt-5 border-t border-[var(--color-border-subtle)]">
        <p className="text-sm font-medium">Usunięcie konta</p>
        <p className="text-xs text-[var(--color-text-muted)] mb-3 leading-relaxed">
          Usuniemy dane profilowe, adres e-mail, treść zgłoszeń, wyniki analiz, przesłane
          dokumenty i całą przestrzeń konta (pliki, notatki, eksporty z bazy LEX), a konto zostanie
          zanonimizowane i wylogowane. Niewykorzystane zapytania jednorazowe i kredyty AI wygasną
          (saldo widzisz w zakładce „Plan i kredyty”). W systemie zostaną tylko dane
          rozliczeniowe zamówień (numer sprawy, pakiet, data i stan płatności) bez powiązania
          z Tobą — wymagają tego przepisy o dokumentacji rozliczeniowej. Operacji nie da się
          cofnąć. Wpisz <strong>USUWAM</strong>, żeby potwierdzić.
        </p>
        <div className="flex flex-wrap gap-2">
          <label htmlFor="potwierdzenie-usuniecia" className="sr-only">
            Wpisz USUWAM, aby potwierdzić usunięcie konta
          </label>
          <input
            id="potwierdzenie-usuniecia"
            value={potwierdzenie}
            onChange={(e) => setPotwierdzenie(e.target.value)}
            placeholder="USUWAM"
            className="px-3.5 py-2 rounded-[var(--radius-input)] border border-[var(--color-border-subtle)] bg-[var(--color-bg-page)] text-sm w-40 focus:outline-none focus:border-[var(--color-error)]"
          />
          <button
            onClick={usunKonto}
            disabled={potwierdzenie.trim().toUpperCase() !== "USUWAM" || zajety === "usuwanie"}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[var(--radius-button)] border border-[var(--color-error)]/40 text-sm font-medium text-[var(--color-error)] hover:bg-[var(--color-error)]/5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {zajety === "usuwanie" ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />}
            Usuń konto
          </button>
        </div>
      </div>

      {blad && <p className="text-sm text-[var(--color-error)]">{blad}</p>}
    </div>
  );
}
