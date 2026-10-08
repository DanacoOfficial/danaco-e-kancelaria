"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { legalPanels } from "@/data/legal-hub-panels";
// Modal startuje zamkniety, wiec dynamic() nic nie usuwa z pierwszego renderu,
// a zdejmuje z kazdej strony lancuch react-markdown i pelne teksty prawne.
const LegalHubModal = dynamic(() => import("@/components/layout/LegalHubModal"));

/**
 * Global controller for Legal Hub open events. Mounted by ClientProviders so
 * links from the form, footer, cookie banner and navbar work on every route.
 */
export default function HomeLegalHubController() {
  const [legalHubOpen, setLegalHubOpen] = useState(false);
  const [legalHubPanel, setLegalHubPanel] = useState("regulamin");

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      const panel = typeof detail === "string" ? detail : detail?.panel;
      if (typeof panel !== "string" || !legalPanels.some((item) => item.id === panel)) return;
      setLegalHubPanel(panel);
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
