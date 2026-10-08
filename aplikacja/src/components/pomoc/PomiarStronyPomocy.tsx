"use client";

import Link from "next/link";
import { useEffect } from "react";
import { trackFunnel } from "@/lib/analytics";

// Zdarzenia stron /pomoc/<temat>: lp_viewed przy wejściu, lp_cta_clicked przy przyciskach (wysyłka tylko po zgodzie).

export function ZdarzenieWejscia({ temat }: { temat: string }) {
  useEffect(() => {
    trackFunnel("lp_viewed", { temat });
  }, [temat]);
  return null;
}

interface OdsylaczPomiaruProps {
  href: string;
  temat: string;
  ctaId: string;
  className?: string;
  children: React.ReactNode;
}

export function OdsylaczPomiaru({ href, temat, ctaId, className, children }: OdsylaczPomiaruProps) {
  return (
    <Link href={href} className={className} onClick={() => trackFunnel("lp_cta_clicked", { temat, cta_id: ctaId })}>
      {children}
    </Link>
  );
}
