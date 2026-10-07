---
name: bridge-runbook-vps
description: >-
  Runbook wdrożeniowy mostu Danaco Core CRS na VPS OVH: architektura (Claude/plugin przez HTTPS+Bearer/OAuth2, Caddy TLS, systemd danaco-mcp na 127.0.0.1:8765, serwer 96 narzędzi MCP z bazą LEX i mostem do Danaco HUB), wymagania wstępne, wgranie paczki rsync/scp, instalacja skryptem deploy.sh, weryfikacja healthchecków i selftestu silnika, aktywacja wariantu VPS/HTTP podmianą .mcp.json, integracja z HUB, aktualizacja wersji, tabela troubleshootingu oraz zasady rollbacku i rotacji sekretów.
version: v2.0.0
date: 01.07.2026
mark: Danaco Core CRS
---

# RUNBOOK — Most Danaco Core CRS na VPS

Wdrożenie mostu **Claude → plugin → MCP HTTP → serwer danaco-core (VPS) → Danaco HUB**.
Cel: publiczny, uwierzytelniony endpoint HTTPS, z którym łączy się chmura Anthropic
(konektor wtyczki), a który lokalnie obsługuje serwer MCP (96 narzędzi) i skrzynkę HUB.

- **VPS:** `vps-9cc5cfa6.vps.ovh.net` · **IPv4:** `162.19.226.145` (OVH) · użytkownik SSH: `ubuntu`
- **Endpoint mostu:** `https://mcp.danaco-core.pl/mcp` — nazwa OVH
  `vps-9cc5cfa6.vps.ovh.net` obsługiwana równolegle (jeden blok w `bridge/Caddyfile`).
- **Healthcheck:** lokalnie na VPS `http://127.0.0.1:8765/zdrowie` → `200 {"ok":true}`;
  przez Caddy `/zdrowie` odpowiada wyłącznie sieciom wewnętrznym (z zewnątrz → `403`).
  Test żywotności z zewnątrz: `https://mcp.danaco-core.pl/mcp` bez tokenu → `401`.
- **UWAGA — serwer WSPÓŁDZIELONY:** na tym VPS Caddy obsługuje także inne produkcyjne
  domeny (danaco-group.pl, hub/mail/cloud/admin danaco-core.pl). Bloku mostu MCP
  nigdy nie wgrywać przez nadpisanie `/etc/caddy/Caddyfile` — wyłącznie addytywnie
  (deploy.sh od v2.0.0 robi to poprawnie: kopia zapasowa + dopisanie bloku).

---

## 1. Architektura mostu

```
┌────────────┐   HTTPS + Bearer    ┌──────────── VPS OVH (162.19.226.145) ────────────┐
│  Claude /  │  (chmura Anthropic) │  ┌─────────┐   :443      ┌────────────────────┐   │
│  plugin    │ ──────────────────► │  │  Caddy  │ ──reverse──►│ serwer danaco-core │   │
│ .mcp.json  │   /mcp  /zdrowie    │  │  (TLS)  │  127.0.0.1  │  (transport_http)  │   │
│ DANACO_MCP_│ ◄────────────────── │  └─────────┘   :8765/mcp │  96 narzedzi MCP   │   │
│   TOKEN    │     koperty JSON    │      ▲                   │  LEX (lex.db)      │   │
└────────────┘                     │      │ Let's Encrypt     │  most-hub ─────────┼─┐ │
                                   │      │                   └────────────────────┘ │ │
                                   │  systemd: danaco-mcp.service (User=danaco)       │ │
                                   │  /srv/danaco/danaco-core-crs/{engine,bridge}     │ │
                                   └──────────────────────────────────────────────────┘ │
                                              Danaco HUB (skrzynka _mcp_inbox/_mcp_outbox)◄┘
```

Warstwy bezpieczeństwa: serwer słucha **tylko 127.0.0.1:8765** (nigdy 0.0.0.0); świat widzi
wyłącznie Caddy (TLS). Każde żądanie musi nieść `Authorization: Bearer <token>`; brak/zły
token → `401 {"ok":false,"powod":"BRAK_AUTORYZACJI"}`. Token statyczny operatora = pełny RO+RW;
opcjonalny OAuth daje rozdział scope `danaco.read` (tylko RO) / `danaco.write` (RW).

---

## 2. Wymagania wstępne

- Dostęp SSH do VPS (`ssh ubuntu@162.19.226.145`, konto z sudo).
- Otwarte porty **80** i **443** (firewall OVH + ufw): 80 do wydania certyfikatu, 443 dla mostu.
  Port 8765 **NIE** wystawiony na świat.
- DNS: rekord A hosta OVH istnieje fabrycznie. Domena własna `mcp.danaco-core.pl` →
  `162.19.226.145` — DNS potwierdzony (nslookup), `bridge/Caddyfile` obsługuje obie nazwy
  w jednym bloku serwera.
- Python 3.10+ na VPS (instaluje deploy.sh, jeśli brak).
- Pakiet wtyczki `danaco-core-crs/` przygotowany lokalnie (ten katalog), z `engine/` (zawiera `lex.db.xz`).

---

## 3. Wgranie paczki na VPS

Z maszyny lokalnej (PowerShell/bash), z katalogu nadrzędnego paczki:

```bash
# 1) utwórz katalog docelowy na VPS
ssh ubuntu@162.19.226.145 "sudo mkdir -p /srv/danaco && sudo chown danaco /srv/danaco"

# 2) wyślij paczkę (rsync pomija artefakty robocze; lex.db.xz JEST wysyłana)
rsync -avz --delete \
  --exclude '.danaco-venv' --exclude '__pycache__' --exclude '*.pyc' \
  --exclude 'engine/danaco-lex/lex.db' \
  "danaco-core-crs/" ubuntu@162.19.226.145:/srv/danaco/danaco-core-crs/
```

> Windows bez rsync: użyj `scp -r danaco-core-crs ubuntu@162.19.226.145:/srv/danaco/`
> albo WinSCP. Upewnij się, że trafia `engine/danaco-lex/lex.db.xz` (≈100 MB), a NIE
> rozpakowana `lex.db` (≈186 MB — odtworzy się na serwerze).

---

## 4. Instalacja (jeden skrypt)

Na VPS:

```bash
cd /srv/danaco/danaco-core-crs
sudo DANACO_BAZA=/srv/danaco/danaco-core-crs bash bridge/deploy.sh
```

`deploy.sh` wykonuje 8 kroków: użytkownik `danaco` → zależności systemowe (python3-venv,
tesseract-ocr-pol, poppler, libreoffice, caddy) → `.env` z wygenerowanym `DANACO_MCP_TOKEN`
→ właściciel plików → **selftest silnika** (venv + deps + `lex.db.xz`→`lex.db`) → systemd
`danaco-mcp` enable+start → Caddy reload → healthcheck.

> `DANACO_MCP_TOKEN` trafia do pliku `bridge/.danaco_token_once` (chmod 600) —
> **odczytaj jednorazowo** (`sudo cat`), wpisz po stronie klienta (krok 6) i **usuń plik**.

Jeśli `caddy` nie ma w repozytorium dystrybucji — zainstaluj wg
`https://caddyserver.com/docs/install`, potem ponów `sudo bash bridge/deploy.sh`.

---

## 5. Weryfikacja serwera (na VPS)

```bash
systemctl status danaco-mcp           # active (running)
journalctl -u danaco-mcp -n 40        # log startu: "lex.db ... OK", "96 narzedzi"
curl -fsS http://127.0.0.1:8765/zdrowie     # {"ok":true} — lokalnie

# Test żywotności przez Caddy/TLS — /zdrowie z zewnątrz zwraca 403 (tylko sieci
# wewnętrzne), więc żywotność mostu potwierdza bramka autoryzacji na /mcp:
curl -i https://mcp.danaco-core.pl/mcp               # -> 401 BRAK_AUTORYZACJI
curl -i https://vps-9cc5cfa6.vps.ovh.net/mcp          # -> 401 BRAK_AUTORYZACJI

# Pełny test end-to-end (initialize przez publiczny HTTPS, token z bridge/.env):
T=$(sudo grep '^DANACO_MCP_TOKEN=' /srv/danaco/danaco-core-crs/bridge/.env | cut -d= -f2)
curl -s -X POST https://mcp.danaco-core.pl/mcp \
  -H "Authorization: Bearer $T" -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"test","version":"1.0"}}}'
# -> event: message / "serverInfo":{"name":"danaco-core", ...}
```

Selftest ręcznie (diagnostyka):
```bash
sudo -u danaco bash -lc "cd /srv/danaco/danaco-core-crs/engine && python3 bootstrap.py --selftest"
# WYNIK: OK · narzedzia zarejestrowane: 96 · awarie rodzin: brak
```

---

## 6. Wpięcie klienta (Claude / plugin)

⚠ **Domyślny stan repo od F8 jest odwrotny niż sugerowałaby intuicja:** `danaco-core-crs/.mcp.json`
to **WARIANT DOMYŚLNY stdio-lokalny** (`type: stdio`, `python engine/bootstrap.py`) — plugin działa
w pełni bez VPS. Wariant HTTP/VPS opisany w tym runbooku żyje w osobnym pliku `.mcp.http.json` i
**aktywuje się przez podmianę zawartości** `.mcp.json` tą z `.mcp.http.json` (nie przez tworzenie
trzeciego pliku `.mcp.local.json` — taki plik nie istnieje w repo).

```bash
# Aktywacja wariantu VPS/HTTP (nadpisuje domyślny stdio-lokalny):
cp .mcp.http.json .mcp.json
```

`.mcp.http.json` wskazuje endpoint HTTP i uwierzytelnia się **statycznym tokenem Bearer**:
pole `headers` niesie `Authorization: Bearer ${DANACO_MCP_TOKEN}` — ustaw zmienną środowiskową
`DANACO_MCP_TOKEN` po stronie klienta (wartość = token z `bridge/.env` na VPS, wygenerowany
w kroku 4). Sam token NIE jest zapisany w repo (sekrety nigdy w gicie). Opcjonalny **OAuth2**
(discovery pod `<host>/.well-known/oauth-authorization-server`, rozdział scope
`danaco.read`/`danaco.write`) wymaga wcześniejszego skonfigurowania `DANACO_OAUTH_DB` na
serwerze — dopóki nie jest skonfigurowany, obowiązuje token statyczny.

Po aktywacji sprawdź, że narzędzia `danaco-core` są dostępne (np. wywołanie `capabilities`
zwraca katalog 96 narzędzi).

> **Wariant lokalny (bez VPS, domyślny):** to jest stan `.mcp.json` w repo od razu po rozpakowaniu —
> nic nie trzeba podmieniać.

> ✅ **Wdrożenie wykonane i potwierdzone (02.07.2026).** Stan żywego serwera:
> - Paczka w `/srv/danaco/danaco-core-crs/`, serwis `danaco-mcp` aktywny (User=danaco,
>   127.0.0.1:8765), selftest silnika zaliczony (96 narzędzi, LEX OK).
> - Blok mostu dopisany **addytywnie** do współdzielonego `/etc/caddy/Caddyfile`
>   (kopia zapasowa obok); certyfikaty Let's Encrypt wydane dla **obu** nazw.
> - Potwierdzenie end-to-end przez publiczny HTTPS dla obu nazw: `/mcp` bez tokenu → `401`;
>   z tokenem Bearer pełna sesja MCP (`initialize` → `tools/list`) zwraca **96 narzędzi**.
> - Token operatora zapisany na VPS w `/srv/danaco/danaco-core-crs/bridge/.danaco_token_once`
>   (chmod 600) — odczytaj jednorazowo i usuń plik; wartość wpisz w env klienta
>   (`DANACO_MCP_TOKEN`), którego oczekuje `headers` w `.mcp.http.json`.

---

## 7. Most z Danaco HUB

Serwer obsługuje skrzynkę zleceń HUB (rodzina `hub_*`, 20 narzędzi; presety w
`engine/most-hub/presety_hub.json`). Skonfiguruj w `bridge/.env` (odkomentuj):

```
DANACO_HUB_DIR=/srv/danaco/hub            # wariant A (jeden katalog)
# lub wariant B: DANACO_MCP_INBOX/OUTBOX/VAULT/SPRAWY_DIR + DANACO_LEASE_S
```

Pętla HUB: `hub_pojednaj` → `hub_inbox_lista` → `hub_podejmij(job)` → narzędzia wg presetu
(`analiza_pelna`, `mapa_sprawy`, `pismo_procesowe`, …) → `hub_zakoncz(job, wynik)`.
Po zmianie `.env`: `sudo systemctl restart danaco-mcp`.

---

## 8. Aktualizacja wersji

```bash
# lokalnie: ponowny rsync (krok 3) z --delete
# na VPS:
sudo systemctl stop danaco-mcp
cd /srv/danaco/danaco-core-crs && sudo chown -R danaco:danaco .
sudo -u danaco bash -lc "cd engine && python3 bootstrap.py --selftest"   # re-deps jeśli requirements zmienione
sudo systemctl start danaco-mcp && curl -fsS http://127.0.0.1:8765/zdrowie
```

`bootstrap.py` przeinstaluje zależności tylko, gdy zmienił się `requirements.txt`
(marker SHA-256 w venv). `lex.db` nie jest ruszana, dopóki istnieje.

---

## 9. Troubleshooting

| Objaw | Przyczyna / akcja |
|---|---|
| `502` z Caddy | serwer nie wstał — `journalctl -u danaco-mcp`; częsta przyczyna: brak `DANACO_MCP_TOKEN` w `.env` (http odmawia startu z pustym tokenem) |
| `401 BRAK_AUTORYZACJI` przy poprawnym tokenie | token klienta ≠ token w `.env`; albo nagłówek nie dochodzi (sprawdź `.mcp.json` headers) |
| start trwa długo / błąd lex | pierwsze rozpakowanie `lex.db.xz` (~7 s); przy braku miejsca na dysku — zwolnij; log: „lex.db rozpakowana … OK" |
| brak certyfikatu TLS | port 80 zablokowany (firewall OVH/ufw) — Let's Encrypt potrzebuje 80; otwórz i `systemctl reload caddy` |
| TLS handshake kończy się `tlsv1 alert internal error` (port 443), a port 80 działa | Caddy żyje, ale nie ma certyfikatu dla tej nazwy SNI — najczęściej brak bloku serwera dla hosta w `/etc/caddy/Caddyfile` (tak było przed wdrożeniem 02.07.2026) albo nieudane wydanie ACME; `journalctl -u caddy -n 100`, `caddy validate`, `systemctl reload caddy` |
| serwis pada z `BLAD: nieznany DANACO_MCP_TRANSPORT='http   # ...'` | komentarz inline w `.env` — systemd `EnvironmentFile` NIE obcina komentarzy w linii wartości; przenieś komentarze do osobnych linii (wzorzec: `.env.example`) |
| `reload caddy` pada: `open /var/log/caddy/danaco-mcp.log: permission denied` | `caddy validate` uruchomiony przez sudo utworzył plik logu należący do superużytkownika, którego proces caddy (User=caddy) nie otworzy — `chown caddy:caddy /var/log/caddy/danaco-mcp.log` i ponów reload |
| `400 Invalid Host header` na /mcp z tokenem | ochrona DNS-rebinding SDK MCP dopuszcza tylko Host lokalny — w bloku `reverse_proxy` Caddy musi być `header_up Host {upstream_hostport}` (jest we wzorcu `bridge/Caddyfile`) |
| `DOCX→PDF` nie działa | brak libreoffice — `apt-get install libreoffice-writer`; degradacja łagodna (capabilities pokaże `--`) |
| OCR słaby/brak | brak `tesseract-ocr-pol` — doinstaluj; capabilities raportuje stan; pakiety `pytesseract`/`Pillow`/`pdfplumber` są opcjonalne w `requirements.txt` — na moście doinstaluj je do venv (`.danaco-venv/bin/pip install pytesseract Pillow pdfplumber`), by OCR i ekstrakcja PDF działały jak lokalnie |

---

## 10. Rollback i bezpieczeństwo

- **Rollback:** trzymaj poprzedni katalog (`/srv/danaco/danaco-core-crs.bak`); przy awarii
  `systemctl stop danaco-mcp`, przywróć katalog, `systemctl start danaco-mcp`.
- **Sekrety:** `bridge/.env` (chmod 600, właściciel danaco) — NIGDY w repo/gicie.
- **Rotacja tokenu:** zmień `DANACO_MCP_TOKEN` w `.env` + u klienta, `systemctl restart danaco-mcp`.
- **Ekspozycja:** serwer wyłącznie na 127.0.0.1; port 8765 nieosiągalny z zewnątrz; świat = Caddy/443.
- **OAuth (opcjonalnie):** ustaw `DANACO_OAUTH_DB`, by dopuścić tokeny scope read/write (rozdział RO/RW).

---

*Kod transportu: `engine/danaco-lexai-pro/danaco_server/transport_http.py`. Wdrożenie live WYKONANE i POTWIERDZONE 02.07.2026: selftest silnika zaliczony, serwis `danaco-mcp` aktywny, certyfikaty TLS wydane dla obu nazw, pełna sesja MCP przez publiczny HTTPS zwraca 96 narzędzi.*

---

*Danaco Core LexAI Pro — legal-tech plugin engine · Danaco Core CRS · v2.0.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE). Kontakt: support@danaco-core.pl*
