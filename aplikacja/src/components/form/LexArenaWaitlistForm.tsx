"use client";

import { useState } from "react";
import { Loader2, Send, CheckCircle2, AlertCircle, Sparkles } from "lucide-react";
import { useParametrAdresu } from "@/hooks/useParametrAdresu";

const ROLE_OPTIONS = [
  { value: "osoba-prywatna", label: "Osoba prywatna — idę sam/a do sądu" },
  { value: "klient-kancelarii", label: "Klient kancelarii — przygotowuję się do przesłuchania" },
  { value: "prawnik-kancelaria", label: "Prawnik / kancelaria — chcę narzędzie dla klientów" },
  { value: "dzial-prawny-firma", label: "Dział prawny w firmie" },
  { value: "dziennikarz-ngo", label: "Dziennikarz / NGO / instytucja" },
  { value: "inne", label: "Inne" },
] as const;

const INTEREST_OPTIONS: { id: string; label: string }[] = [
  { id: "beta-invite", label: "Zaproszenie do closed bety" },
  { id: "launch-notify", label: "Powiadomienie o starcie komercyjnym" },
  { id: "early-access-discount", label: "Early-access — 40% rabatu na pierwszą sesję" },
  { id: "b2b-demo", label: "Demo B2B dla kancelarii / firmy" },
  { id: "media-press", label: "Materiały prasowe o LexArena" },
];

const CASE_TYPES = [
  { value: "", label: "— wybierz z listy (opcjonalnie) —" },
  { value: "cywilna", label: "Sprawa cywilna (odszkodowanie, spadki, nieruchomości)" },
  { value: "gospodarcza", label: "Sprawa gospodarcza (umowy B2B, windykacja)" },
  { value: "pracy", label: "Prawo pracy (zwolnienie, mobbing, wynagrodzenie)" },
  { value: "rodzinna", label: "Sprawa rodzinna (rozwód, alimenty, opieka)" },
  { value: "konsumencka", label: "Sprawa konsumencka (reklamacja, nakaz zapłaty)" },
  { value: "administracyjna", label: "Sprawa administracyjna (decyzje, odwołania)" },
  { value: "nieustalone", label: "Jeszcze nie wiem" },
];

type Status = "idle" | "submitting" | "success" | "error";

export function zapisPotwierdzony(ok: boolean, dane: { received?: boolean } | null | undefined): boolean {
  return ok && dane?.received === true;
}

export default function LexArenaWaitlistForm() {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "",
    caseType: "",
    message: "",
    website: "", // honeypot
  });
  const [interests, setInterests] = useState<string[]>(["launch-notify"]);
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  // Powrót z odsyłacza potwierdzającego (Worker: GET /lexarena/lista/potwierdz).
  const potwierdzenie = useParametrAdresu("lista");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleChange =
    (field: keyof typeof formData) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => {
      setFormData((prev) => ({ ...prev, [field]: e.target.value }));
    };

  const toggleInterest = (id: string) =>
    setInterests((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent) {
      setErrorMsg("Wymagana zgoda na kontakt w sprawie LexArena.");
      return;
    }
    if (!formData.role) {
      setErrorMsg("Wybierz, kim jesteś — to pomaga nam dostosować zaproszenie.");
      return;
    }
    if (interests.length === 0) {
      setErrorMsg("Zaznacz przynajmniej jedną opcję — o czym Cię informować.");
      return;
    }

    setStatus("submitting");
    setErrorMsg(null);

    try {
      const res = await fetch("/api/lexarena-waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, interests, consent }),
      });
      const data = (await res.json().catch(() => ({}))) as { received?: boolean; error?: string };
      // Potwierdzenie i obietnica rabatu tylko po potwierdzonym zapisie na liście, nie po samym HTTP 200.
      if (!zapisPotwierdzony(res.ok, data)) {
        throw new Error(data.error || "Nie udało się zapisać na listę. Spróbuj ponownie.");
      }
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : "Nie udało się zapisać.");
    }
  };

  if (potwierdzenie === "potwierdzona") {
    return (
      <p role="status" className="p-6 rounded-2xl border text-base" style={{ borderColor: "var(--color-border-subtle)" }}>
        Adres potwierdzony — jesteś na liście oczekujących LexArena z rabatem 40% na pierwszą sesję.
      </p>
    );
  }

  if (status === "success") {
    return (
      <div
        className="p-8 rounded-2xl border-2 text-center"
        style={{
          background: "rgba(174,138,56,0.06)",
          borderColor: "rgba(174,138,56,0.35)",
        }}
      >
        <div
          className="mx-auto w-14 h-14 rounded-full flex items-center justify-center mb-4"
          style={{ background: "rgba(45,107,72,0.1)" }}
        >
          <CheckCircle2
            size={28}
            style={{ color: "var(--color-brand-primary)" }}
          />
        </div>
        <h3
          className="text-2xl font-bold font-display mb-3"
          style={{ fontFamily: "var(--font-display)", color: "var(--color-text-primary)" }}
        >
          Sprawdź skrzynkę e-mail
        </h3>
        <p className="text-base mb-2" style={{ color: "var(--color-text-secondary)" }}>
          Wysłaliśmy odsyłacz potwierdzający. Zapis na listę zacznie obowiązywać po jego kliknięciu.
        </p>
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
          Po potwierdzeniu adresu dostajesz <strong>40% rabatu</strong> na pierwszą sesję — automatycznie, bez kodu.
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
      {potwierdzenie === "nieprawidlowy" && (
        <p role="alert" className="text-sm" style={{ color: "var(--color-error)" }}>
          Odsyłacz potwierdzający jest nieprawidłowy albo nieaktualny. Zapisz się ponownie — wyślemy nowy.
        </p>
      )}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Sparkles size={14} style={{ color: "var(--color-brand-gold)" }} />
          <p
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--color-brand-gold)" }}
          >
            Lista oczekujących · LexArena
          </p>
        </div>
        <h3
          className="text-2xl font-bold font-display mb-1"
          style={{ fontFamily: "var(--font-display)", color: "var(--color-text-primary)" }}
        >
          Zapisz się i bądź pierwszy
        </h3>
        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
          Early-access — <strong>40% rabatu</strong> na pierwszą sesję. Bez spamu. Wypisujesz się jednym kliknięciem.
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
            Email <span style={{ color: "var(--color-error)" }}>*</span>
          </label>
          <input id="pole-1"
            type="email"
            required
            maxLength={254}
            value={formData.email}
            onChange={handleChange("email")}
            className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none"
            style={{ borderColor: "var(--color-border-default)" }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="pole-2" className="block text-sm font-medium mb-1.5">
            Kim jesteś? <span style={{ color: "var(--color-error)" }}>*</span>
          </label>
          <select id="pole-2"
            required
            value={formData.role}
            onChange={handleChange("role")}
            className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none"
            style={{ borderColor: "var(--color-border-default)" }}
          >
            <option value="">— wybierz —</option>
            {ROLE_OPTIONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="pole-3" className="block text-sm font-medium mb-1.5">
            Typ sprawy <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>(opcjonalnie)</span>
          </label>
          <select id="pole-3"
            value={formData.caseType}
            onChange={handleChange("caseType")}
            className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none"
            style={{ borderColor: "var(--color-border-default)" }}
          >
            {CASE_TYPES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Interests */}
      <div>
        <p className="text-sm font-medium mb-2">
          O czym Cię informować? <span style={{ color: "var(--color-error)" }}>*</span>
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {INTEREST_OPTIONS.map((opt) => (
            <label htmlFor="pole-4"
              key={opt.id}
              className="flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors"
              style={{
                borderColor: interests.includes(opt.id)
                  ? "var(--color-brand-primary)"
                  : "var(--color-border-subtle)",
                background: interests.includes(opt.id)
                  ? "rgba(45,107,72,0.04)"
                  : "transparent",
              }}
            >
              <input
                type="checkbox"
                checked={interests.includes(opt.id)}
                onChange={() => toggleInterest(opt.id)}
                className="mt-0.5 shrink-0 w-4 h-4 accent-[var(--color-brand-primary)]"
              />
              <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
                {opt.label}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1.5">
          Dodatkowe uwagi <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>(opcjonalnie)</span>
        </label>
        <textarea id="pole-4"
          maxLength={800}
          rows={3}
          value={formData.message}
          onChange={handleChange("message")}
          placeholder="Np. kontekst sprawy, deadline rozprawy, oczekiwania wobec produktu — pomaga nam ustawić priorytety dla bety."
          className="w-full px-4 py-2.5 rounded-[var(--radius-input)] border text-sm bg-[var(--color-bg-page)] focus:outline-none resize-y min-h-[80px]"
          style={{ borderColor: "var(--color-border-default)" }}
        />
      </div>

      <label
        className="flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer"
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
          Zgadzam się na kontakt w sprawie uruchomienia LexArena. Dane przetwarza Danaco Holding Group
          (art. 6 ust. 1 lit. a RODO). Zgodę mogę cofnąć w każdej chwili pisząc na
          support@e-kancelaria.app.{" "}
          <span style={{ color: "var(--color-error)" }}>*</span>
        </span>
      </label>

      {errorMsg && (
        <div
          className="flex gap-3 p-4 rounded-xl border"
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
        className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-[var(--radius-button)] bg-[var(--color-brand-gold-dark)] text-white font-semibold transition-colors hover:opacity-90 disabled:opacity-60 shadow-md"
      >
        {status === "submitting" ? (
          <>
            <Loader2 size={16} className="animate-spin" /> Zapisuję...
          </>
        ) : (
          <>
            <Send size={16} /> Zapisz na listę LexArena
          </>
        )}
      </button>

      <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
        Dane trafiają do support@e-kancelaria.app. Przechowujemy je do 24 miesięcy od ostatniego kontaktu
        lub do momentu cofnięcia zgody.
      </p>
    </form>
  );
}
