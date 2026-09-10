"use client";
import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { BASE_PLANS, ADDONS, OVERAGE, type Plan, type Addon } from "@/data/plans";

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

export function CaseProvider({ children }: { children: React.ReactNode }) {
  const [planId, setPlanIdState] = useState("standard");
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [files, setFiles] = useState<CaseFile[]>([]);
  const [email, setEmailState] = useState("");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Load plan+addons from localStorage (files can't be serialized, 24h TTL)
  useEffect(() => {
    try {
      const saved = localStorage.getItem("lexai_case_v2");
      if (saved) {
        const p = JSON.parse(saved) as { planId?: string; addonIds?: string[]; email?: string; savedAt?: number };
        const age = Date.now() - (p.savedAt || 0);
        if (age > 24 * 60 * 60 * 1000) {
          localStorage.removeItem("lexai_case_v2");
          return;
        }
        if (p.planId) setPlanIdState(p.planId);
        if (p.addonIds) setAddonIds(p.addonIds);
        if (p.email) setEmailState(p.email);
      }
    } catch {
      // ignore parse errors
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("lexai_case_v2", JSON.stringify({ planId, addonIds, email, savedAt: Date.now() }));
  }, [planId, addonIds, email]);

  const plan = BASE_PLANS.find(p => p.id === planId) ?? BASE_PLANS[1];
  const selectedAddons = addonIds.map(id => ADDONS.find(a => a.id === id)).filter((a): a is Addon => Boolean(a));

  const estimatedPages = files.reduce((s, f) => s + Math.ceil(f.size / 2500), 0);
  const estimatedMb = files.reduce((s, f) => s + f.size, 0) / (1024 * 1024);
  const overagePages = Math.max(0, estimatedPages - plan.docLimit.pages);
  const overageMb = Math.max(0, estimatedMb - plan.docLimit.mb);
  const overageCost = overagePages * OVERAGE.perExtraPage + Math.ceil(Math.max(0, overageMb)) * OVERAGE.perExtraMb;
  const addonsCost = selectedAddons.reduce((s, a) => s + a.price, 0);
  const totalZl = plan.price + addonsCost + overageCost;
  const totalAmount = totalZl * 100;
  const itemCount = 1 + addonIds.length + files.length;

  const setPlan = useCallback((id: string) => {
    setPlanIdState(id);
    const newPlan = BASE_PLANS.find(p => p.id === id);
    if (newPlan) {
      setAddonIds(prev => prev.filter(a => newPlan.addonsAllowed.includes(a)));
    }
  }, []);

  const toggleAddon = useCallback((id: string) => {
    setAddonIds(prev => prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]);
  }, []);

  const addFiles = useCallback((newFiles: File[]) => {
    setFiles(prev => [...prev, ...newFiles.map(f => ({ name: f.name, size: f.size, file: f }))]);
  }, []);

  const removeFile = useCallback((idx: number) => {
    setFiles(prev => prev.filter((_, i) => i !== idx));
  }, []);

  const setEmail = useCallback((v: string) => setEmailState(v), []);
  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);

  const clearCase = useCallback(() => {
    setPlanIdState("standard");
    setAddonIds([]);
    setFiles([]);
    setEmailState("");
    localStorage.removeItem("lexai_case_v2");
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
