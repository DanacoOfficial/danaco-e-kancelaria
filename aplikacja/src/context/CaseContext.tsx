"use client";
import React, { createContext, useContext, useState, useCallback, useSyncExternalStore } from "react";
import { BASE_PLANS, ADDONS, OVERAGE, type Plan, type Addon } from "@/data/plans";
import { normalizujDodatki, przelaczDodatek } from "@/lib/pricing";

export interface CaseFile {
  name: string;
  size: number;
  file: File;
}

interface CaseContextType {
  plan: Plan;
  selectedAddons: Addon[];
  files: CaseFile[];
  email: string;
  isDrawerOpen: boolean;
  totalZl: number;
  totalAmount: number;
  itemCount: number;
  overageCost: number;
  setPlan: (planId: string) => void;
  toggleAddon: (addonId: string) => void;
  addFiles: (newFiles: File[]) => void;
  removeFile: (index: number) => void;
  setEmail: (email: string) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  clearCase: () => void;
}

const CaseContext = createContext<CaseContextType | null>(null);

export function useCaseContext() {
  const ctx = useContext(CaseContext);
  if (!ctx) throw new Error("useCaseContext must be used within CaseProvider");
  return ctx;
}

/* Plan, dodatki i e-mail żyją w localStorage (pliki nie dają się zapisać, TTL 24 h).
   Magazyn czytany przez useSyncExternalStore: serwer i hydratacja widzą wartości domyślne. */
const STORAGE_KEY = "lexai_case_v2";
const TTL_MS = 24 * 60 * 60 * 1000;

interface SavedCase { planId: string; addonIds: string[]; email: string }
const DEFAULT_CASE: SavedCase = { planId: "standard", addonIds: [], email: "" };

const listeners = new Set<() => void>();
let cachedRaw: string | null | undefined;
let cached: SavedCase = DEFAULT_CASE;
let memoryOnly = false; // localStorage niedostępny — stan tylko w pamięci karty

function parseSaved(raw: string | null): SavedCase {
  if (!raw) return DEFAULT_CASE;
  try {
    const p = JSON.parse(raw) as Partial<SavedCase> & { savedAt?: number };
    if (Date.now() - (p.savedAt || 0) > TTL_MS) return DEFAULT_CASE;
    return {
      planId: p.planId || DEFAULT_CASE.planId,
      addonIds: Array.isArray(p.addonIds) ? p.addonIds.filter((a): a is string => typeof a === "string") : DEFAULT_CASE.addonIds,
      email: p.email || DEFAULT_CASE.email,
    };
  } catch {
    return DEFAULT_CASE;
  }
}

function readCase(): SavedCase {
  if (memoryOnly) return cached;
  let raw: string | null;
  try { raw = localStorage.getItem(STORAGE_KEY); } catch { return cached; }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseSaved(raw);
  }
  return cached;
}

function writeCase(next: SavedCase | null) {
  cached = next ?? DEFAULT_CASE;
  try {
    if (next) {
      cachedRaw = JSON.stringify({ ...next, savedAt: Date.now() });
      localStorage.setItem(STORAGE_KEY, cachedRaw);
    } else {
      cachedRaw = null;
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    memoryOnly = true;
  }
  listeners.forEach((l) => l());
}

function subscribeCase(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export function CaseProvider({ children }: { children: React.ReactNode }) {
  const { planId, addonIds, email } = useSyncExternalStore(subscribeCase, readCase, () => DEFAULT_CASE);
  const [files, setFiles] = useState<CaseFile[]>([]);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const plan = BASE_PLANS.find(p => p.id === planId) ?? BASE_PLANS.find(p => p.id === DEFAULT_CASE.planId)!;
  // Zapis z localStorage mógł powstać przy innym pakiecie albo z oboma dodatkami Lex Boost.
  const selectedAddons = normalizujDodatki(addonIds.filter(id => plan.addonsAllowed.includes(id)))
    .map(id => ADDONS.find(a => a.id === id)).filter((a): a is Addon => Boolean(a));

  const estimatedPages = files.reduce((s, f) => s + Math.ceil(f.size / 2500), 0);
  const estimatedMb = files.reduce((s, f) => s + f.size, 0) / (1024 * 1024);
  const overagePages = Math.max(0, estimatedPages - plan.docLimit.pages);
  const overageMb = Math.max(0, estimatedMb - plan.docLimit.mb);
  const overageCost = overagePages * OVERAGE.perExtraPage + Math.ceil(Math.max(0, overageMb)) * OVERAGE.perExtraMb;
  const addonsCost = selectedAddons.reduce((s, a) => s + a.price, 0);
  const totalZl = plan.price + addonsCost + overageCost;
  const totalAmount = totalZl * 100;
  const itemCount = 1 + selectedAddons.length + files.length;

  const setPlan = useCallback((id: string) => {
    const current = readCase();
    const newPlan = BASE_PLANS.find(p => p.id === id);
    const nextAddons = newPlan ? current.addonIds.filter(a => newPlan.addonsAllowed.includes(a)) : current.addonIds;
    writeCase({ ...current, planId: id, addonIds: nextAddons });
  }, []);

  const toggleAddon = useCallback((id: string) => {
    const current = readCase();
    writeCase({ ...current, addonIds: przelaczDodatek(current.addonIds, id) });
  }, []);

  const addFiles = useCallback((newFiles: File[]) => {
    setFiles(prev => [...prev, ...newFiles.map(f => ({ name: f.name, size: f.size, file: f }))]);
  }, []);

  const removeFile = useCallback((idx: number) => {
    setFiles(prev => prev.filter((_, i) => i !== idx));
  }, []);

  const setEmail = useCallback((v: string) => writeCase({ ...readCase(), email: v }), []);
  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const clearCase = useCallback(() => {
    setFiles([]);
    writeCase(null);
  }, []);

  return (
    <CaseContext.Provider value={{
      plan, selectedAddons, files, email, isDrawerOpen,
      totalZl, totalAmount, itemCount, overageCost,
      setPlan, toggleAddon, addFiles, removeFile, setEmail,
      openDrawer, closeDrawer, clearCase,
    }}>
      {children}
    </CaseContext.Provider>
  );
}
