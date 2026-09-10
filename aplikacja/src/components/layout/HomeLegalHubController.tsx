"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
// Modal startuje zamkniety, wiec dynamic() nic nie usuwa z pierwszego renderu,
// a zdejmuje z kazdej strony lancuch react-markdown i pelne teksty prawne.
const LegalHubModal = dynamic(() => import("@/components/layout/LegalHubModal"));

/**
 * Client-only controller for the Legal Hub modal on the homepage.
 * Extracted so `src/app/page.tsx` can remain a Server Component
 * and export `metadata` (which is not allowed in "use client" files).
 */
export default function HomeLegalHubController() {
  const [legalHubOpen, setLegalHubOpen] = useState(false);
  const [legalHubPanel, setLegalHubPanel] = useState("regulamin");

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.panel) setLegalHubPanel(detail.panel);
      setLegalHubOpen(true);
    };
    window.addEventListener("legal-hub:open", handler);
    return () => window.removeEventListener("legal-hub:open", handler);
  }, []);

  return (
    <LegalHubModal
      isOpen={legalHubOpen}
      onClose={() => setLegalHubOpen(false)}
      initialPanel={legalHubPanel}
    />
  );
}
