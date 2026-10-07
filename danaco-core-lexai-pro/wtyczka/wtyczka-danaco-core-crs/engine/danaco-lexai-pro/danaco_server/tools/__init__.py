# -*- coding: utf-8 -*-
"""
Rodziny narzędzi serwera danaco-core (faza 3)
========================================================

Każdy moduł eksportuje wyłącznie `register(mcp, ctx)` i NIE trzyma stanu
własnego — cały stan przechodzi przez ServerContext (core/context.py).

  tools_dok.py    — capabilities + tools_* (DanacoTools: PDF/OCR/DOCX/hash/diff)
  lex.py          — lex_* (DanacoLex: baza prawna, ślad LEX, aktualność)
  sprawa.py       — sprawa_* (DanacoRejestr: rejestr stanu sprawy)
  studio.py       — studio_* (DanacoStudio/Draft/Mowa/Render: artefakty)
  gate.py         — gate_* (DanacoGate: bramki jakości 0–9)
  orchestrator.py — orchestrator_*, kontrakt_*, etap/profil/role_waliduj, agent_rejestr
  hub.py          — hub_* (most DanacoHUB) + moduły analityczne (styl_, koszty_,
                    egzekucja_, proc_, strategia_, contra_, terminy_, wynik_,
                    prognoza_, ugoda_, intake_, doreczenia_)
"""
