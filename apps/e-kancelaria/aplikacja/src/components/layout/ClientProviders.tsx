"use client";
import { CaseProvider } from "@/context/CaseContext";
import CaseDrawer from "@/components/case/CaseDrawer";
import HomeLegalHubController from "@/components/layout/HomeLegalHubController";

export default function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <CaseProvider>
      {children}
      <CaseDrawer />
      <HomeLegalHubController />
    </CaseProvider>
  );
}
