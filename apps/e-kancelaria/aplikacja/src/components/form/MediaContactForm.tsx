// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Send, CheckCircle2, AlertCircle } from "lucide-react";

const TEMATYKI = [
  { value: "wywiad-zalozyciel", label: "Wywiad z założycielem / CEO" },
  { value: "komentarz-ekspercki", label: "Komentarz ekspercki do artykułu" },
  { value: "zapytanie-prasowe", label: "Zapytanie prasowe (deadline)" },
  { value: "materialy-prasowe", label: "Materiały prasowe (logo, zdjęcia)" },
  { value: "ai-legal-tech", label: "Materiał o legal-tech w Polsce" },
  { value: "legal-atlas-dane", label: "Legal Atlas — pytanie o wykaz sądów i dane źródłowe" },
  { value: "case-study", label: "Case study / historia klienta" },
  { value: "webinar-konferencja", label: "Webinar / konferencja / panel ekspercki" },
  { value: "publikacja-sponsorowana", label: "Publikacja sponsorowana / artykuł native" },
  { value: "raport-branzowy", label: "Raport branżowy / white paper" },
  { value: "podcast", label: "Podcast / rozmowa audio-wideo" },
  { value: "inne", label: "Inne — wyjaśnię w wiadomości" },
] as const;

const ZAKRES_CHECKBOXES: { id: string; label: string; description?: string }[] = [
  { id: "press-kit", label: "Chcę otrzymać materiały prasowe (logo, zdjęcia, zestawienie faktów)" },
  { id: "rzecznik-kontakt", label: "Proszę o kontakt do rzecznika prasowego" },
  { id: "wypowiedz-do-publikacji", label: "Proszę o wypowiedź / cytat do publikacji" },
  { id: "dane-statystyczne", label: "Potrzebuję danych o rynku legal-tech" },
  { id: "demo-platformy", label: "Chcę demo platformy dla redakcji" },
  { id: "akredytacja-wydarzenia", label: "Akredytacja na wydarzenie branżowe" },
  { id: "newsletter-prasowy", label: "Zapisz mnie na newsletter prasowy (komunikaty, nowości)" },
];

type Status = "idle" | "submitting" | "success" | "error";

export default function MediaContactForm() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    redakcja: "",
    stanowisko: "",
    phone: "",
    deadline: "",
    tematyka: "",
    temat: "",
    message: "",
    website: "", // honeypot
  });
  const [zakres, setZakres] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const potwierdzenieRef = useRef<HTMLDivElement>(null);
  const bladRef = useRef<HTMLDivElement>(null);

  // Fokus przechodzi na potwierdzenie albo na błąd, żeby komunikat usłyszał też czytnik ekranu.
  useEffect(() => {
    if (status === "success") potwierdzenieRef.current?.focus();
    if (status === "error") bladRef.current?.focus();
  }, [status]);

  const handleChange =
    (field: keyof typeof formData) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => {
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    };

  const toggleZakres = (id: string) => {
    setZakres((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      setErrorMsg("Wymagana zgoda na kontakt w celu obsługi zapytania prasowego.");
      return;
    }
    if (!formData.tematyka) {
      setErrorMsg("Wybierz główną tematykę kontaktu.");
      return;
    }
    setStatus("submitting");
    setErrorMsg(null);

    try {
      const res = await fetch("/api/kontakt-mediow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, zakres, consent }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Błąd wysyłania");
      }
      setStatus("success");
      setFormData({
        name: "",
        email: "",
        redakcja: "",
        stanowisko: "",
        phone: "",
        deadline: "",
        tematyka: "",
        temat: "",
        message: "",
        website: "",
      });
      setZakres([]);
      setConsent(false);
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Nie udało się wysłać wiadomości.");
    }
  };

  if (status === "success") {
    return (
      <div
        ref={potwierdzenieRef}
        role="status"
        tabIndex={-1}
        className="p-8 rounded-2xl border-2 text-center outline-none"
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
          Dziękujemy za kontakt prasowy!
        </h3>
        <p className="text-base mb-2" style={{ color: "var(--color-text-secondary)" }}>
          Wiadomość została wysłana do zespołu komunikacji. Odpowiadamy w ciągu 24h roboczych —
          w pilnych zapytaniach (deadline &lt; 24h) w ciągu 4h.
        </p>
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
          Bezpośredni kontakt:{" "}
          <a
            href="mailto:support@e-kancelaria.app"
            className="font-medium"
            style={{ color: "var(--color-brand-primary)" }}
          >
            support@e-kancelaria.app
          </a>
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="p-6 md:p-8 rounded-2xl border space-y-5"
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
          Strefa dla mediów
        </p>
        <h3
          className="text-2xl font-bold font-display mb-1"
          style={{ fontFamily: "var(--font-display)", color: "var(--color-text-primary)" }}
        >
          Formularz kontaktowy dla dziennikarzy
        </h3>
        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
          Odpowiadamy w ciągu 24h roboczych. W pilnych sprawach z deadline &lt; 24h — odpowiedź w 4h.
        </p>
      </div>

      {/* Honeypot */}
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

      {/* Dane osobowe */}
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
            Redakcja / wydawca <span style={{ color: "var(--color-error)" }}>*</span>
          </label>
          <input id="pole-1"
            type="text"
            required
            minLength={2}
            maxLength={200}
            value={formData.redakcja}
            onChange={handleChange("redakcja")}
            placeholder="np. Rzeczpospolita, Dziennik Gazeta Prawna, Business Insider"
            className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none"
            style={{ borderColor: "var(--color-border-default)" }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pole-2" className="block text-sm font-medium mb-1.5">
            Stanowisko / funkcja <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>(opcjonalnie)</span>
          </label>
          <input id="pole-2"
            type="text"
            maxLength={100}
            value={formData.stanowisko}
            onChange={handleChange("stanowisko")}
            placeholder="np. dziennikarz, redaktor, freelancer"
            className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none"
            style={{ borderColor: "var(--color-border-default)" }}
          />
        </div>
        <div>
          <label htmlFor="pole-3" className="block text-sm font-medium mb-1.5">
            Deadline publikacji <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>(opcjonalnie)</span>
          </label>
          <input id="pole-3"
            type="text"
            maxLength={80}
            value={formData.deadline}
            onChange={handleChange("deadline")}
            placeholder="np. 2026-05-10, pilne, brak"
            className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none"
            style={{ borderColor: "var(--color-border-default)" }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pole-4" className="block text-sm font-medium mb-1.5">
            Email <span style={{ color: "var(--color-error)" }}>*</span>
          </label>
          <input id="pole-4"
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
          <label htmlFor="pole-5" className="block text-sm font-medium mb-1.5">
            Telefon <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>(opcjonalnie)</span>
          </label>
          <input id="pole-5"
            type="tel"
            maxLength={30}
            value={formData.phone}
            onChange={handleChange("phone")}
            className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none"
            style={{ borderColor: "var(--color-border-default)" }}
          />
        </div>
      </div>

      {/* Główna tematyka — select */}
      <div>
        <label htmlFor="pole-6" className="block text-sm font-medium mb-1.5">
          Główna tematyka kontaktu <span style={{ color: "var(--color-error)" }}>*</span>
        </label>
        <select id="pole-6"
          required
          value={formData.tematyka}
          onChange={handleChange("tematyka")}
          className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none"
          style={{ borderColor: "var(--color-border-default)" }}
        >
          <option value="">— wybierz z listy —</option>
          {TEMATYKI.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </div>

      {/* Zakres współpracy — checkboxes */}
      <div>
        <p className="text-sm font-medium mb-2">
          Zakres zapytania <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>(zaznacz wszystkie, które dotyczą)</span>
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {ZAKRES_CHECKBOXES.map((opt) => (
            <label htmlFor="pole-7"
              key={opt.id}
              className="flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors hover:border-[var(--color-brand-primary)]/40"
              style={{
                borderColor: zakres.includes(opt.id)
                  ? "var(--color-brand-primary)"
                  : "var(--color-border-subtle)",
                background: zakres.includes(opt.id)
                  ? "rgba(45,107,72,0.04)"
                  : "transparent",
              }}
            >
              <input
                type="checkbox"
                checked={zakres.includes(opt.id)}
                onChange={() => toggleZakres(opt.id)}
                className="mt-0.5 shrink-0 w-4 h-4 accent-[var(--color-brand-primary)]"
              />
              <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
                {opt.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* Temat krótki */}
      <div>
        <label className="block text-sm font-medium mb-1.5">
          Temat / nagłówek wiadomości <span style={{ color: "var(--color-error)" }}>*</span>
        </label>
        <input id="pole-7"
          type="text"
          required
          minLength={3}
          maxLength={150}
          value={formData.temat}
          onChange={handleChange("temat")}
          placeholder="np. Prośba o komentarz do artykułu o legal-tech w sądach"
          className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none"
          style={{ borderColor: "var(--color-border-default)" }}
        />
      </div>

      {/* Wiadomość */}
      <div>
        <label htmlFor="pole-8" className="block text-sm font-medium mb-1.5">
          Treść zapytania <span style={{ color: "var(--color-error)" }}>*</span>
        </label>
        <textarea id="pole-8"
          required
          minLength={20}
          maxLength={3000}
          rows={6}
          value={formData.message}
          onChange={handleChange("message")}
          placeholder="Opisz kontekst publikacji, pytania do wypowiedzi, oczekiwany format (wypowiedź pisemna / wywiad / dane), grupa docelowa czytelników, preferowany format kontaktu zwrotnego."
          className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none resize-y min-h-[140px]"
          style={{ borderColor: "var(--color-border-default)" }}
        />
        <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>
          {formData.message.length} / 3000
        </p>
      </div>

      {/* Consent RODO */}
      <label className="flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer"
        style={{
          borderColor: consent ? "var(--color-brand-primary)" : "var(--color-border-subtle)",
          background: consent ? "rgba(45,107,72,0.04)" : "transparent",
        }}
      >
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 shrink-0 w-4 h-4 accent-[var(--color-brand-primary)]"
          required
        />
        <span className="text-xs leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>
          Wyrażam zgodę na przetwarzanie moich danych osobowych przez Danaco Holding Group w celu
          obsługi zapytania prasowego. Podstawa prawna: art. 6 ust. 1 lit. a RODO. Zgoda jest
          dobrowolna i może być cofnięta w dowolnym momencie (support@e-kancelaria.app).{" "}
          <span style={{ color: "var(--color-error)" }}>*</span>
        </span>
      </label>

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
            <Send size={16} /> Wyślij zapytanie prasowe
          </>
        )}
      </button>

      <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
        Zapytania wpadają na{" "}
        <a
          href="mailto:support@e-kancelaria.app"
          className="underline hover:text-[var(--color-brand-primary)]"
        >
          support@e-kancelaria.app
        </a>
        . Dane przechowywane zgodnie z RODO, usuwane po 24 miesiącach od ostatniego kontaktu.
      </p>
    </form>
  );
}
