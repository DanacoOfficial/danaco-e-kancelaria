#!/usr/bin/env bash
# name: bridge-deploy-sh
# description: Idempotentny skrypt instalacji/aktualizacji mostu MCP na VPS - uzytkownik systemowy, zaleznosci, .env z tokenem, selftest silnika, systemd, Caddy, healthcheck retry.
# version: v2.0.0
# date: 01.07.2026
# mark: Danaco Core CRS
#
# Danaco Core CRS — instalacja/aktualizacja mostu MCP na VPS (uruchom NA serwerze).
# Idempotentny. Zaklada, ze paczka wtyczki jest juz w $DANACO_BAZA (rsync/scp wczesniej).
# Uzycie:  sudo bash bridge/deploy.sh
set -euo pipefail

# SEC-010: ostrzezenie przed uruchomieniem jako root bez weryfikacji paczki
if [ "$(id -u)" -eq 0 ]; then
  echo "*** OSTRZEZENIE BEZPIECZENSTWA ***"
  echo "    Skrypt uruchomiony jako root. Upewnij sie, ze paczka pochodzi z zaufanego zrodla."
  echo "    Zalecane: zweryfikuj sume kontrolna paczki przed deployem (sha256sum / gpg)."
  echo "    Kontynuowanie za 5 sekund... (Ctrl+C aby przerwac)"
  sleep 5
fi

# Zgodność wsteczna: starsze wdrożenia mogą wciąż eksportować DANACO_ROOT.
DANACO_BAZA="${DANACO_BAZA:-${DANACO_ROOT:-/srv/danaco/danaco-core-crs}}"
ENGINE="$DANACO_BAZA/engine"
BRIDGE="$DANACO_BAZA/bridge"
SVC_USER="${SVC_USER:-danaco}"

# SEC-002: adres VPS jako zmienna srodowiskowa (nie hardcoded)
VPS_HOST="${VPS_HOST:-vps-9cc5cfa6.vps.ovh.net}"

echo "==> 1/8 Uzytkownik systemowy ($SVC_USER)"
id "$SVC_USER" &>/dev/null || useradd --system --home /srv/danaco --shell /usr/sbin/nologin "$SVC_USER"

echo "==> 2/8 Zaleznosci systemowe (python3-venv, OCR/PDF, libreoffice do DOCX->PDF)"
# ERR-16: sprawdz czy caddy zainstalowany przed proba instalacji z apt
if ! command -v caddy &>/dev/null; then
  echo "   UWAGA: caddy nie znaleziony w PATH. Proba instalacji z apt..."
fi
if command -v apt-get &>/dev/null; then
  apt-get update -qq
  apt-get install -y -qq python3 python3-venv python3-pip \
    tesseract-ocr tesseract-ocr-pol poppler-utils libreoffice-core libreoffice-writer \
    caddy || echo "   (caddy: jesli brak repo, zainstaluj wg caddyserver.com/docs/install)"
fi
# ERR-16: ostateczna weryfikacja czy caddy jest dostepny
command -v caddy &>/dev/null || { echo "BLAD: caddy nie jest zainstalowany. Zainstaluj wg https://caddyserver.com/docs/install i ponow."; exit 1; }

echo "==> 3/8 .env (sekrety)"
if [ ! -f "$BRIDGE/.env" ]; then
  # ERR-09: poprawna kolejnosc: touch -> chmod -> cp -> sed (token nie trafia na dysk bez chmod 600)
  touch "$BRIDGE/.env"
  chmod 600 "$BRIDGE/.env"
  cp "$BRIDGE/.env.example" "$BRIDGE/.env"
  chmod 600 "$BRIDGE/.env"
  TOKEN="$(openssl rand -hex 32)"
  sed -i "s/__WSTAW_TOKEN__/$TOKEN/" "$BRIDGE/.env"
  # ERR-01: walidacja tokenu po sed — upewnij sie ze placeholder zostal zastapiony
  grep -q "__WSTAW_TOKEN__" "$BRIDGE/.env" && { echo "BLAD: sed nie zastapil __WSTAW_TOKEN__ w .env. Przerwanie."; exit 1; }
  # ERR-12: sprawdz brak CRLF po sed (problem z Windows line endings)
  if grep -qP "\r" "$BRIDGE/.env" 2>/dev/null; then
    echo "   UWAGA: wykryto CRLF w .env — konwersja do LF."
    if command -v dos2unix &>/dev/null; then
      dos2unix "$BRIDGE/.env"
    else
      sed -i 's/\r$//' "$BRIDGE/.env"
    fi
  fi
  # SEC-011: token zapisywany do pliku zamiast drukowania na stdout
  TOKEN_FILE="$BRIDGE/.danaco_token_once"
  printf '%s\n' "$TOKEN" > "$TOKEN_FILE"
  chmod 600 "$TOKEN_FILE"
  echo "   Wygenerowano DANACO_MCP_TOKEN."
  echo "   Token zapisano do: $TOKEN_FILE (chmod 600)"
  echo "   Odczytaj JEDNORAZOWO: cat $TOKEN_FILE  (potem usun plik)"
fi
chmod 600 "$BRIDGE/.env"

# SEC-001 / ERR-01: walidacja tokenu — przerwij deploy jesli placeholder nie zostal zastapiony
CURRENT_TOKEN="$(grep -E '^DANACO_MCP_TOKEN=' "$BRIDGE/.env" | cut -d= -f2- | tr -d '[:space:]')"
if [ -z "$CURRENT_TOKEN" ] || [ "$CURRENT_TOKEN" = "__WSTAW_TOKEN__" ]; then
  echo "BLAD: DANACO_MCP_TOKEN w $BRIDGE/.env jest pusty lub zawiera placeholder __WSTAW_TOKEN__."
  echo "      Uzupelnij token recznie: openssl rand -hex 32"
  exit 1
fi

echo "==> 4/8 Wlasciciel plikow"
chown -R "$SVC_USER":"$SVC_USER" "$DANACO_BAZA"

echo "==> 5/8 Selftest silnika (venv + deps + lex.db.xz -> lex.db)"
# ERR-03: selftest musi przerywac skrypt przy bledzie
sudo -u "$SVC_USER" bash -lc "cd '$ENGINE' && python3 bootstrap.py --selftest" || { echo "BLAD: selftest silnika nie powiodl sie. Przerwanie."; exit 1; }

echo "==> 6/8 systemd (danaco-mcp.service)"
install -m 644 "$BRIDGE/danaco-mcp.service" /etc/systemd/system/danaco-mcp.service
systemctl daemon-reload
systemctl enable --now danaco-mcp
sleep 2
systemctl --no-pager --full status danaco-mcp | head -n 12 || true

echo "==> 7/8 Caddy (reverse-proxy TLS)"
mkdir -p /var/log/caddy
chown caddy:caddy /var/log/caddy 2>/dev/null || true
if [ ! -s /etc/caddy/Caddyfile ]; then
  # Serwer dedykowany (pusty Caddyfile): instalacja wprost.
  install -m 644 "$BRIDGE/Caddyfile" /etc/caddy/Caddyfile
elif grep -q 'danaco-mcp.log' /etc/caddy/Caddyfile; then
  echo "   Blok mostu MCP juz obecny w /etc/caddy/Caddyfile — bez zmian."
else
  # Serwer WSPOLDZIELONY (inne uslugi w Caddyfile): NIGDY nie nadpisuj cudzej
  # konfiguracji — kopia zapasowa + dopisanie bloku mostu addytywnie.
  cp /etc/caddy/Caddyfile "/etc/caddy/Caddyfile.bak-$(date +%Y%m%d-%H%M%S)"
  { echo ""; cat "$BRIDGE/Caddyfile"; } >> /etc/caddy/Caddyfile
  echo "   Dopisano blok mostu MCP addytywnie (kopia zapasowa obok)."
fi
caddy validate --config /etc/caddy/Caddyfile || { echo "BLAD: walidacja Caddyfile nie powiodla sie."; exit 1; }
# Walidacja uruchomiona jako root tworzy plik logu root:root, ktorego proces
# caddy (User=caddy) nie otworzy przy reload — oddaj wlasnosc przed reload.
[ -f /var/log/caddy/danaco-mcp.log ] && chown caddy:caddy /var/log/caddy/danaco-mcp.log
systemctl reload caddy || systemctl restart caddy

echo "==> 8/8 Healthcheck"
# ERR-02: petla retry zamiast pojedynczego sleep 3
HEALTH_OK=0
for i in 1 2 3 4 5; do
  sleep 3
  if curl -fsS "https://${VPS_HOST}/zdrowie" &>/dev/null; then
    echo "  <- /zdrowie OK (proba $i)"
    HEALTH_OK=1
    break
  fi
  echo "  Proba $i nieudana, ponawiam..."
done
if [ "$HEALTH_OK" -eq 0 ]; then
  echo "  BLAD: healthcheck nieudany po 5 probach — sprawdz 'journalctl -u danaco-mcp' i 'journalctl -u caddy'"
  exit 1
fi

echo "==> GOTOWE. Most: https://$VPS_HOST/mcp  (Bearer = DANACO_MCP_TOKEN z $BRIDGE/.env)"
