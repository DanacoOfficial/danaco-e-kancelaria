"use client";
import { CaseProvider } from "@/context/CaseContext";
import CaseDrawer from "@/components/case/CaseDrawer";

export default function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <CaseProvider>
      {children}
      <CaseDrawer />
    </CaseProvider>
  );
}
