// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Send, CheckCircle2, AlertCircle } from "lucide-react";
import { trackFunnel } from "@/lib/analytics";
import { CZAS_ODPOWIEDZI_B2B } from "@/data/pakiety-b2b";

// Lejek formularza B2B po zgodzie analitycznej: tylko rodzaj formularza i kod błędu, bez treści pól (SALES-05).

interface ContactB2BFormProps {
  type: "firma" | "kancelaria";
}

export default function ContactB2BForm({ type }: ContactB2BFormProps) {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    company: "",
    phone: "",
    message: "",
    website: "", // honeypot
  });
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const rozpoczety = useRef(false);
  const potwierdzenieRef = useRef<HTMLDivElement>(null);
  const bladRef = useRef<HTMLDivElement>(null);

  // Czytnik ekranu i klawiatura dostają komunikat: fokus przechodzi na potwierdzenie albo na błąd.
  useEffect(() => {
    if (status === "success") potwierdzenieRef.current?.focus();
    if (status === "error") bladRef.current?.focus();
  }, [status]);

  const handleChange = (field: keyof typeof formData) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      if (!rozpoczety.current && field !== "website") {
        rozpoczety.current = true;
        trackFunnel("kontakt_firmowy_start", { typ: type });
      }
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("submitting");
    setErrorMsg(null);

    let kod = "siec";
    try {
      const res = await fetch("/api/kontakt-b2b", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, type }),
      });
      if (!res.ok) {
        kod = String(res.status);
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Błąd wysyłania");
      }
      trackFunnel("kontakt_firmowy_wyslany", { typ: type });
      setStatus("success");
      setFormData({ name: "", email: "", company: "", phone: "", message: "", website: "" });
    } catch (err) {
      trackFunnel("kontakt_firmowy_blad", { typ: type, kod });
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Nie udało się wysłać wiadomości.");
    }
  };

  const label = type === "firma" ? "Dla Twojej firmy" : "Dla Twojej kancelarii";
  const ctaLabel = type === "firma" ? "Porozmawiajmy o wdrożeniu" : "Umów demo";

  if (status === "success") {
    return (
      <div
        id="kontakt"
        ref={potwierdzenieRef}
        role="status"
        tabIndex={-1}
        className="scroll-mt-28 p-8 rounded-2xl border-2 text-center outline-none"
        style={{
          background: "rgba(45,107,72,0.05)",
          borderColor: "rgba(45,107,72,0.3)",
        }}
      >
        <CheckCircle2
          size={48}
          className="mx-auto mb-4"
          style={{ color: "var(--color-brand-primary)" }}
        />
        <h3
          className="text-2xl font-bold font-display mb-3"
          style={{ fontFamily: "var(--font-display)", color: "var(--color-text-primary)" }}
        >
          Dziękujemy!
        </h3>
        <p className="text-base mb-2" style={{ color: "var(--color-text-secondary)" }}>
          Wiadomość została wysłana. Skontaktujemy się z Tobą {CZAS_ODPOWIEDZI_B2B}.
        </p>
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
          W pilnej sprawie:{" "}
          <a
            href={type === "firma" ? "mailto:b2b@e-kancelaria.app" : "mailto:kancelarie@e-kancelaria.app"}
            className="font-medium"
            style={{ color: "var(--color-brand-primary)" }}
          >
            {type === "firma" ? "b2b@e-kancelaria.app" : "kancelarie@e-kancelaria.app"}
          </a>
        </p>
      </div>
    );
  }

  return (
    <div id="kontakt" className="scroll-mt-28">
    <form
      onSubmit={handleSubmit}
      className="p-6 md:p-8 rounded-2xl border space-y-4"
      style={{
        background: "var(--color-bg-surface)",
        borderColor: "var(--color-border-subtle)",
      }}
    >
      <div>
        <p
          className="text-xs font-semibold uppercase tracking-wider mb-1"
          style={{ color: "var(--color-brand-gold-ink)" }}
        >
          {label}
        </p>
        <h3
          className="text-2xl font-bold font-display mb-1"
          style={{ fontFamily: "var(--font-display)", color: "var(--color-text-primary)" }}
        >
          {ctaLabel}
        </h3>
        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
          Odpowiemy {CZAS_ODPOWIEDZI_B2B}. Bez zobowiązań.
        </p>
      </div>

      {/* Honeypot — ukryty dla ludzi, widoczny dla botów */}
      <input
        type="text"
        name="website"
        value={formData.website}
        onChange={handleChange("website")}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{ position: "absolute", left: "-9999px", opacity: 0 }}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pole-0" className="block text-sm font-medium mb-1.5">
            Imię i nazwisko <span style={{ color: "var(--color-error)" }}>*</span>
          </label>
          <input id="pole-0"
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={formData.name}
            onChange={handleChange("name")}
            className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none"
            style={{ borderColor: "var(--color-border-default)" }}
          />
        </div>

        <div>
          <label htmlFor="pole-1" className="block text-sm font-medium mb-1.5">
            Firma / Kancelaria <span style={{ color: "var(--color-error)" }}>*</span>
          </label>
          <input id="pole-1"
            type="text"
            required
            minLength={2}
            maxLength={200}
            value={formData.company}
            onChange={handleChange("company")}
            className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none"
            style={{ borderColor: "var(--color-border-default)" }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pole-2" className="block text-sm font-medium mb-1.5">
            Email <span style={{ color: "var(--color-error)" }}>*</span>
          </label>
          <input id="pole-2"
            type="email"
            required
            maxLength={254}
            value={formData.email}
            onChange={handleChange("email")}
            className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none"
            style={{ borderColor: "var(--color-border-default)" }}
          />
        </div>

        <div>
          <label htmlFor="pole-3" className="block text-sm font-medium mb-1.5">
            Telefon <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>(opcjonalnie)</span>
          </label>
          <input id="pole-3"
            type="tel"
            maxLength={30}
            value={formData.phone}
            onChange={handleChange("phone")}
            className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none"
            style={{ borderColor: "var(--color-border-default)" }}
          />
        </div>
      </div>

      <div>
        <label htmlFor="pole-4" className="block text-sm font-medium mb-1.5">
          Jak możemy pomóc? <span style={{ color: "var(--color-error)" }}>*</span>
        </label>
        <textarea id="pole-4"
          required
          minLength={10}
          maxLength={2000}
          rows={5}
          value={formData.message}
          onChange={handleChange("message")}
          placeholder={
            type === "firma"
              ? "Opisz jak wykorzystujesz analizę prawną w firmie. Wielkość, branża, liczba spraw miesięcznie..."
              : "Opisz swoją kancelarię. Liczba prawników, liczba spraw, które obszary chcesz zautomatyzować..."
          }
          className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none resize-y min-h-[120px]"
          style={{ borderColor: "var(--color-border-default)" }}
        />
        <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>
          {formData.message.length} / 2000
        </p>
      </div>

      {errorMsg && (
        <div
          ref={bladRef}
          role="alert"
          tabIndex={-1}
          className="flex gap-3 p-4 rounded-xl border outline-none"
          style={{
            background: "rgba(196,57,42,0.05)",
            borderColor: "rgba(196,57,42,0.2)",
          }}
        >
          <AlertCircle size={18} className="shrink-0 mt-0.5" style={{ color: "var(--color-error)" }} />
          <p className="text-sm" style={{ color: "var(--color-error)" }}>
            {errorMsg}
          </p>
        </div>
      )}

      <button
        type="submit"
        disabled={status === "submitting"}
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-primary)] text-white font-semibold transition-colors hover:bg-[var(--color-brand-primary-hover)] disabled:opacity-60 shadow-md"
      >
        {status === "submitting" ? (
          <>
            <Loader2 size={16} className="animate-spin" /> Wysyłam...
          </>
        ) : (
          <>
            <Send size={16} /> Wyślij zapytanie
          </>
        )}
      </button>

      <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
        Wysyłając formularz wyrażasz zgodę na kontakt w celu przedstawienia oferty. Dane przechowywane zgodnie z RODO.
      </p>
    </form>
    </div>
  );
}
