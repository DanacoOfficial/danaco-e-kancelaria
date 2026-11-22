// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
// ── Hero Headlines ──
export interface Headline {
  main: string;
  accent: string;
  desc: string;
}

// ── Case Categories & Wizard ──
export interface Category {
  id: string;
  icon: string;
  label: string;
  description?: string;
}

export interface Subtype {
  id: string;
  label: string;
  description?: string;
}

export interface Question {
  id: string;
  type: "radio" | "select" | "textarea" | "text" | "checkbox";
  label: string;
  placeholder?: string;
  required?: boolean;
  options?: string[];
}

// ── FAQ ──
export interface FAQItem {
  q: string;
  a: string;
}

// ── Social Proof ──
export interface Testimonial {
  author: string;
  text: string;
  role?: string;
  stars?: number;
}

// ── Case Type (grid) ──
export interface CaseType {
  emoji: string;
  title: string;
  desc: string;
}

// ── Security Feature ──
export interface SecurityFeature {
  emoji: string;
  title: string;
  desc: string;
}

// ── Legal Hub Panel ──
export interface LegalPanel {
  id: string;
  label: string;
  group: "legal" | "info" | "faq" | "faq-b2b";
}

// ── Analysis Result (mock API contract) ──
export interface AnalysisRequest {
  category: string;
  subtype: string;
  answers: Record<string, string>;
  fileIds: string[];
  email: string;
}

export interface AnalysisResult {
  id: string;
  status: "processing" | "completed" | "error";
  diagnosticSteps: DiagnosticStep[];
  layers: AnalysisLayer[];
  findings: Finding[];
  action: ActionRecommendation;
  rulings: Ruling[];
  pismo?: Pismo | null;
  /** Pakiet Sprawy: mapa sprawy (21 sekcji) i karta kontrolna teczki. */
  mapaSprawy?: MapaSprawy | null;
  kartaKontrolna?: PozycjaKarty[] | null;
  meta?: AnalysisMeta;
}

export interface MapaSprawy {
  sekcje: { numer?: number; tytul: string; pozycje: string[] }[];
}

export interface PozycjaKarty {
  czynnosc: string;
  termin?: string | null;
  podstawa?: string | null;
  status?: string;
}

export interface AnalysisMeta {
  legalDataDate?: string;
  model?: string;
  generatedAt?: string;
  hasRag?: boolean;
  confidence?: "low" | "medium" | "high";
  confidenceNote?: string;
}

export interface Pismo {
  rodzaj: string;
  petitum: string;
  uzasadnienie: string;
  podpis_section?: string;
}

export interface DiagnosticStep {
  label: string;
  completed: boolean;
}

export interface AnalysisLayer {
  name: string;
  items: string[];
}

export interface Finding {
  number: string;
  legalBasis: string;
  description: string;
  ruling?: string;
}

export interface ActionRecommendation {
  title: string;
  description: string;
  deadline?: string;
}

export interface Ruling {
  signature: string;
  court: string;
  date: string;
  relevance: string;
}
