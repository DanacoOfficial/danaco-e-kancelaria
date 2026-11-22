// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import DeadlineCard from "@/components/case/DeadlineCard";
import DocumentChecklist from "@/components/case/DocumentChecklist";
import CaseStrengthMeter from "@/components/case/CaseStrengthMeter";

interface StepSummaryProps {
  subtypeId: string | null;
  answers: Record<string, string>;
  fileCount: number;
}

// Podpowiedzi przy „Dodatkowych informacjach”; e-mail i zgody są w CheckoutDetails (ekran płatności).
export default function StepSummary({ subtypeId, answers, fileCount }: StepSummaryProps) {
  return (
    <div className="space-y-4">
      <CaseStrengthMeter answers={answers} fileCount={fileCount} />
      {subtypeId && <DeadlineCard subtypeId={subtypeId} />}
      {subtypeId && <DocumentChecklist subtypeId={subtypeId} />}
    </div>
  );
}
