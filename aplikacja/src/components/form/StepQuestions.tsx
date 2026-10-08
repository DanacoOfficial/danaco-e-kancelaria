"use client";

import type { Question } from "@/types";

const TYPE_HINTS: Record<Question["type"], string> = {
  radio: "Wybierz jedną odpowiedź",
  checkbox: "Możesz zaznaczyć kilka",
  select: "Wybierz z listy",
  textarea: "Opisz swoimi słowami — im więcej szczegółów, tym lepsza analiza",
  text: "Wpisz odpowiedź",
};

interface StepQuestionsProps {
  questions: Question[];
  answers: Record<string, string>;
  onAnswer: (id: string, value: string) => void;
  showErrors?: boolean;
  missingIds?: string[];
}

export default function StepQuestions({
  questions,
  answers,
  onAnswer,
  showErrors = false,
  missingIds = [],
}: StepQuestionsProps) {
  const toggleCheckbox = (qId: string, option: string) => {
    const current = answers[qId] ? answers[qId].split("|||") : [];
    const updated = current.includes(option)
      ? current.filter((o) => o !== option)
      : [...current, option];
    onAnswer(qId, updated.join("|||"));
  };

  const isChecked = (qId: string, option: string) => {
    return answers[qId]?.split("|||").includes(option) ?? false;
  };

  return (
    <div>
      <h2 className="text-xl md:text-2xl font-bold mb-1 font-display">
        Wywiad w sprawie
      </h2>
      <p className="text-sm text-[var(--color-text-secondary)] mb-6">
        Odpowiedz na poniższe pytania — im dokładniej opiszesz sytuację, tym
        precyzyjniejsza będzie analiza prawna.
      </p>

      <div className="space-y-6">
        {questions.map((q, idx) => (
          <div key={q.id} className="relative">
            {/* Numer pytania */}
            <div className="flex items-start gap-3">
              <span className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                showErrors && missingIds.includes(q.id)
                  ? "text-white bg-[var(--color-error)]"
                  : "text-[var(--color-brand-primary)] bg-[var(--color-brand-50)]"
              }`}>
                {idx + 1}
              </span>
              <div className="flex-1">
                <p id={`pytanie-etykieta-${q.id}`} className="block text-sm font-medium mb-1">
                  {q.label}
                  {q.required === false ? (
                    <span className="text-[var(--color-text-muted)] font-normal"> (opcjonalne)</span>
                  ) : (
                    <span className="text-[var(--color-error)]"> *</span>
                  )}
                </p>
                <p id={`pytanie-podpowiedz-${q.id}`} className="text-xs text-[var(--color-text-muted)] mb-2">
                  {TYPE_HINTS[q.type]}
                </p>

                {/* RADIO */}
                {q.type === "radio" && q.options && (
                  <div className="space-y-1.5" role="group" aria-labelledby={`pytanie-etykieta-${q.id}`} aria-describedby={`pytanie-podpowiedz-${q.id}`}>
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => onAnswer(q.id, opt)}
                        aria-pressed={answers[q.id] === opt}
                        className={`w-full text-left px-4 py-2.5 rounded-[var(--radius-input)] border text-sm transition-all ${
                          answers[q.id] === opt
                            ? "border-[var(--color-brand-primary)] bg-[var(--color-bg-brand-subtle)] font-medium"
                            : "border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)]"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}

                {/* CHECKBOX (multi-select) */}
                {q.type === "checkbox" && q.options && (
                  <div className="space-y-1.5" role="group" aria-labelledby={`pytanie-etykieta-${q.id}`} aria-describedby={`pytanie-podpowiedz-${q.id}`}>
                    {q.options.map((opt) => {
                      const checked = isChecked(q.id, opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => toggleCheckbox(q.id, opt)}
                          aria-pressed={checked}
                          className={`w-full text-left px-4 py-2.5 rounded-[var(--radius-input)] border text-sm transition-all flex items-center gap-3 ${
                            checked
                              ? "border-[var(--color-brand-primary)] bg-[var(--color-bg-brand-subtle)]"
                              : "border-[var(--color-border-subtle)] hover:border-[var(--color-brand-primary)]"
                          }`}
                        >
                          <div className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? "border-[var(--color-brand-primary)] bg-[var(--color-brand-primary)]"
                              : "border-[var(--color-border-default)]"
                          }`}>
                            {checked && (
                              <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                                <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            )}
                          </div>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* SELECT */}
                {q.type === "select" && q.options && (
                  <select
                    id={`pytanie-${q.id}`}
                    aria-labelledby={`pytanie-etykieta-${q.id}`}
                    aria-describedby={`pytanie-podpowiedz-${q.id}`}
                    value={answers[q.id] || ""}
                    onChange={(e) => onAnswer(q.id, e.target.value)}
                    className="w-full px-4 py-3 rounded-[var(--radius-input)] border border-[var(--color-border-default)] text-sm bg-[var(--color-bg-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none"
                  >
                    <option value="">Wybierz...</option>
                    {q.options.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                )}

                {/* TEXTAREA */}
                {q.type === "textarea" && (
                  <textarea
                    id={`pytanie-${q.id}`}
                    aria-labelledby={`pytanie-etykieta-${q.id}`}
                    aria-describedby={`pytanie-podpowiedz-${q.id}`}
                    value={answers[q.id] || ""}
                    onChange={(e) => onAnswer(q.id, e.target.value)}
                    placeholder={q.placeholder}
                    rows={5}
                    className="w-full px-4 py-3 rounded-[var(--radius-input)] border border-[var(--color-border-default)] text-sm bg-[var(--color-bg-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none resize-y placeholder:text-[var(--color-text-muted)]"
                  />
                )}

                {/* TEXT */}
                {q.type === "text" && (
                  <input
                    id={`pytanie-${q.id}`}
                    aria-labelledby={`pytanie-etykieta-${q.id}`}
                    aria-describedby={`pytanie-podpowiedz-${q.id}`}
                    type="text"
                    value={answers[q.id] || ""}
                    onChange={(e) => onAnswer(q.id, e.target.value)}
                    placeholder={q.placeholder}
                    className="w-full px-4 py-3 rounded-[var(--radius-input)] border border-[var(--color-border-default)] text-sm bg-[var(--color-bg-surface)] focus:border-[var(--color-brand-primary)] focus:outline-none placeholder:text-[var(--color-text-muted)]"
                  />
                )}

                {/* Validation error */}
                {showErrors && missingIds.includes(q.id) && (
                  <p className="text-xs text-[var(--color-error)] mt-1.5 font-medium">
                    To pole jest wymagane
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-[var(--color-text-muted)] mt-6 p-3 rounded-lg bg-[var(--color-brand-50)]">
        Twoje odpowiedzi są szyfrowane i służą wyłącznie do analizy Twojej sprawy. Nie udostępniamy ich osobom trzecim.
      </p>
    </div>
  );
}
