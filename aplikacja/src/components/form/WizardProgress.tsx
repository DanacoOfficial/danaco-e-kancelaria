interface WizardProgressProps {
  currentStep: number;
  totalSteps: number;
  labels: string[];
}

export default function WizardProgress({
  currentStep,
  totalSteps,
  labels,
}: WizardProgressProps) {
  return (
    <div className="mb-8" role="navigation" aria-label="Postęp formularza">
      {/* Progress bar */}
      <div
        className="h-1.5 bg-[var(--color-border-subtle)] rounded-full overflow-hidden mb-4"
        role="progressbar"
        aria-valuenow={currentStep + 1}
        aria-valuemin={1}
        aria-valuemax={totalSteps}
        aria-label={`Krok ${currentStep + 1} z ${totalSteps}`}
      >
        <div
          className="h-full bg-[var(--color-brand-primary)] rounded-full transition-all duration-300"
          style={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
        />
      </div>
      {/* Step indicator */}
      <p className="text-sm text-[var(--color-text-muted)]">
        Krok {currentStep + 1} z {totalSteps}
        {labels[currentStep] && (
          <span className="text-[var(--color-text-secondary)]">
            {" "}
            — {labels[currentStep]}
          </span>
        )}
      </p>
    </div>
  );
}
