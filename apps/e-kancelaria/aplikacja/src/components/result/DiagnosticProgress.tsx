// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { CheckCircle, Loader2 } from "lucide-react";

const WSZYSTKIE_KROKI = [
  { label: "Weryfikuję dane formalne zgłoszenia...", minDuration: 2000, maxDuration: 4000 },
  { label: "Analizuję dokumenty i stan faktyczny...", minDuration: 5000, maxDuration: 12000 },
  { label: "Przeszukuję bazę przepisów i orzecznictwa...", minDuration: 8000, maxDuration: 20000 },
  { label: "Identyfikuję ryzyka i opcje prawne...", minDuration: 6000, maxDuration: 15000 },
  { label: "Weryfikuję terminy procesowe...", minDuration: 3000, maxDuration: 8000 },
  { label: "Formułuję rekomendacje i strategię...", minDuration: 5000, maxDuration: 12000 },
  { label: "Generuję pismo procesowe...", minDuration: 4000, maxDuration: 10000, pismo: true },
  { label: "Finalizuję analizę końcową...", minDuration: 2000, maxDuration: 5000 },
];

const KROKI_BEZ_PISMA = WSZYSTKIE_KROKI.filter((k) => !("pismo" in k));
const NUMERY_WSZYSTKICH = WSZYSTKIE_KROKI.map((_, i) => i);
const NUMERY_BEZ_PISMA = KROKI_BEZ_PISMA.map((_, i) => i);

interface DiagnosticProgressProps {
  onComplete: () => void;
  isCompleted?: boolean;
  /** false: pakiet bez pisma, krok „Generuję pismo procesowe” znika. Domyślnie pełna lista kroków. */
  zPismem?: boolean;
}

export default function DiagnosticProgress({
  onComplete,
  isCompleted = false,
  zPismem = true,
}: DiagnosticProgressProps) {
  const ANALYSIS_STEPS = zPismem ? WSZYSTKIE_KROKI : KROKI_BEZ_PISMA;
  const ALL_STEPS = zPismem ? NUMERY_WSZYSTKICH : NUMERY_BEZ_PISMA;
  const [stepsDone, setCompletedSteps] = useState<number[]>([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  // Faza i komplet kroków wynikają z isCompleted — liczone w renderze.
  const phase: "analyzing" | "finishing" = isCompleted ? "finishing" : "analyzing";
  const completedSteps = isCompleted ? ALL_STEPS : stepsDone;
  const startedAt = useRef<number | null>(null);

  // Timer — start licznika dopiero po mount (unika hydration mismatch)
  useEffect(() => {
    startedAt.current = Date.now();
    const interval = setInterval(() => {
      if (startedAt.current !== null) {
        setElapsedSeconds(Math.floor((Date.now() - startedAt.current) / 1000));
      }
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // Kroki analizy — przechodzą dopóki AI nie skończy
  useEffect(() => {
    if (phase !== "analyzing") return;
    // Ostatni krok zostaje aktywny (kręci się) do końca analizy; wcześniej odhaczał się sam i ekran
    // wyglądał na zakończony, choć wynik jeszcze nie przyszedł.
    if (currentStep >= ANALYSIS_STEPS.length - 1) return;

    const step = ANALYSIS_STEPS[currentStep];
    const duration = step.minDuration + Math.random() * (step.maxDuration - step.minDuration);

    const t = setTimeout(() => {
      setCompletedSteps(prev => [...prev, currentStep]);
      setCurrentStep(s => s + 1);
    }, duration);
    return () => clearTimeout(t);
  }, [currentStep, phase, ANALYSIS_STEPS]);

  // AI skończyło → po chwili oddaj wynik
  useEffect(() => {
    if (!isCompleted) return;
    const t = setTimeout(onComplete, 1500);
    return () => clearTimeout(t);
  }, [isCompleted, onComplete]);

  const formatTime = (s: number) => {
    if (s < 60) return `${s}s`;
    return `${Math.floor(s / 60)}m ${s % 60}s`;
  };

  // Progress: bazujemy na ukończonych krokach + czas
  const stepsProgress = (completedSteps.length / ANALYSIS_STEPS.length) * 70;
  const timeProgress = Math.min(elapsedSeconds * 0.3, 20);
  const progressPct = phase === "finishing" ? 100 : Math.min(stepsProgress + timeProgress, 92);

  // Widoczne kroki: ukończone + aktualny
  const visibleCount = Math.min(currentStep + 1, ANALYSIS_STEPS.length);

  return (
    <div className="space-y-2">
      {/* Kroki analizy */}
      {ANALYSIS_STEPS.slice(0, visibleCount).map((step, i) => {
        const isDone = completedSteps.includes(i);
        const isActive = currentStep === i && !isDone && phase === "analyzing";

        return (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="flex items-center gap-3"
          >
            {isDone ? (
              <CheckCircle size={18} className="text-[var(--color-brand-primary)] shrink-0" />
            ) : isActive ? (
              <Loader2 size={18} className="text-[var(--color-brand-primary)] animate-spin shrink-0" />
            ) : (
              <div className="w-[18px] h-[18px] shrink-0" />
            )}
            <span className={`text-sm ${isDone ? "text-[var(--color-text-secondary)]" : "text-[var(--color-text-primary)] font-medium"}`}>
              {step.label}
            </span>
          </motion.div>
        );
      })}

      {/* Finishing message */}
      {phase === "finishing" && (
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 pt-1"
        >
          <CheckCircle size={18} className="text-[var(--color-brand-primary)] shrink-0" />
          <span className="text-sm text-[var(--color-brand-primary)] font-semibold">
            Analiza zakończona — przygotowuję wyniki...
          </span>
        </motion.div>
      )}

      {/* Progress bar */}
      <div className="pt-3">
        <div className="w-full bg-[var(--color-border-subtle)] rounded-full h-1.5 overflow-hidden">
          <motion.div
            className="h-full bg-[var(--color-brand-primary)] rounded-full"
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 1, ease: "easeInOut" }}
          />
        </div>
        <div className="flex items-center justify-between text-xs text-[var(--color-text-muted)] mt-2">
          <span>{phase === "finishing" ? "Gotowe!" : `Krok ${Math.min(completedSteps.length + 1, ANALYSIS_STEPS.length)} z ${ANALYSIS_STEPS.length}`}</span>
          <span className="font-mono tabular-nums">{formatTime(elapsedSeconds)}</span>
        </div>
      </div>
    </div>
  );
}
