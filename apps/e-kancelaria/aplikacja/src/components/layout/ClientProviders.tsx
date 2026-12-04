// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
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
