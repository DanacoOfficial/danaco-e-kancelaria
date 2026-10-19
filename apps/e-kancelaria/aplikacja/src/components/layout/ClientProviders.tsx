"use client";
import { MotionConfig } from "framer-motion";
import { CaseProvider } from "@/context/CaseContext";
import HomeLegalHubController from "@/components/layout/HomeLegalHubController";

export default function ClientProviders({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <CaseProvider>
        {children}
        <HomeLegalHubController />
      </CaseProvider>
    </MotionConfig>
  );
}
