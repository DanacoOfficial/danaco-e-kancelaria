"""DanacoMost — most plikowy między aplikacją-hostem DanacoHUB a silnikiem (plugin).

Model integracji: lokalnie, kanałem jest serwer MCP pluginu, którego klientem jest
Claude (nie HUB). HUB i plugin współdzielą na dysku folder sprawy (.danaco-index) i
vault.json. DanacoMost dostarcza prymitywy skrzynki (_mcp_inbox/_mcp_outbox) oraz
odbicie stanu .danaco-index → vault.json (sync-back), z których korzysta Claude.
"""
