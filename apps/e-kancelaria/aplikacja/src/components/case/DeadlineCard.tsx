// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { AlertTriangle, Clock } from "lucide-react";
import { DEADLINES } from "@/utils/caseDetector";

interface DeadlineCardProps {
  subtypeId: string;
}

export default function DeadlineCard({ subtypeId }: DeadlineCardProps) {
  const deadlines = DEADLINES[subtypeId];
  if (!deadlines?.length) return null;

  return (
    <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle size={18} className="text-amber-600" aria-hidden="true" />
        <h4 className="text-sm font-bold text-amber-800">Krytyczne terminy</h4>
      </div>
      <div className="space-y-2">
        {deadlines.map((d) => (
          <div key={d.action} className="flex items-start gap-2 text-sm">
            <Clock size={14} className="mt-0.5 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <span className="font-medium">{d.action}</span>
              <span className="text-amber-800"> — {d.okres} od doręczenia</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
