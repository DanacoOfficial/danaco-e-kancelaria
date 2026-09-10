"use client";

import { AlertTriangle, Clock } from "lucide-react";
import { DEADLINES } from "@/utils/caseDetector";

interface DeadlineCardProps {
  subtypeId: string;
  receivedDaysAgo?: number;
}

export default function DeadlineCard({ subtypeId, receivedDaysAgo }: DeadlineCardProps) {
  const deadlines = DEADLINES[subtypeId];
  if (!deadlines?.length) return null;

  return (
    <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4">
      <div className="flex items-center gap-2 mb-3">
        <AlertTriangle size={18} className="text-amber-600" />
        <h4 className="text-sm font-bold text-amber-800">Krytyczne terminy</h4>
      </div>
      <div className="space-y-2">
        {deadlines.map((d) => {
          const remaining = receivedDaysAgo != null ? d.days - receivedDaysAgo : null;
          const isExpired = remaining != null && remaining <= 0;
          const isUrgent = remaining != null && remaining <= 3;

          return (
            <div key={d.action} className="flex items-start gap-2 text-sm">
              <Clock size={14} className={`mt-0.5 shrink-0 ${isExpired ? "text-red-600" : isUrgent ? "text-amber-600" : "text-green-600"}`} />
              <div>
                <span className="font-medium">{d.action}</span>
                <span className="text-amber-700"> — {d.days} dni od doręczenia</span>
                {remaining != null && (
                  <span className={`block text-xs font-bold ${isExpired ? "text-red-600" : isUrgent ? "text-amber-600" : "text-green-600"}`}>
                    {isExpired ? `⚠️ Termin minął ${Math.abs(remaining)} dni temu!` : `Pozostało: ${remaining} dni`}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
