// Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
// Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
// https://github.com/DanacoOfficial | support@danaco-group.pl
"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { ZDARZENIE_LEGAL_HUB, panelZeZdarzenia } from "./legal-hub-zdarzenie";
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
      const panel = panelZeZdarzenia((e as CustomEvent).detail);
      if (!panel) return;
      setLegalHubPanel(panel);
      setLegalHubOpen(true);
    };
    window.addEventListener(ZDARZENIE_LEGAL_HUB, handler);
    return () => window.removeEventListener(ZDARZENIE_LEGAL_HUB, handler);
  }, []);

  return (
    <LegalHubModal
      isOpen={legalHubOpen}
      onClose={() => setLegalHubOpen(false)}
      initialPanel={legalHubPanel}
    />
  );
}
