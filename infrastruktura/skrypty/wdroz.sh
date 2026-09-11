#!/usr/bin/env bash
# Wdrozenie silnika Claude Code CLI e-kancelaria.app — uruchamiac z danaco-data.
# Bez przelacznika --wykonaj skrypt tylko wypisuje kroki i niczego nie zmienia.
set -euo pipefail

PAKIET="$(cd "$(dirname "$0")" && pwd)"
SYSTEM="ubuntu@10.66.0.1"
WEB="ubuntu@10.66.0.3"
PORT_SILNIKA=8792
WYKONAJ=0
[ "${1:-}" = "--wykonaj" ] && WYKONAJ=1

krok() { printf '\n== %s\n' "$1"; }
zrob() {
  if [ "$WYKONAJ" = 1 ]; then eval "$@"; else printf '   [proba] %s\n' "$*"; fi
}

krok "0. Kontrola wstepna"
ssh -o BatchMode=yes "$SYSTEM" "test -f /home/ubuntu/.claude/oauth-token" \
  || { echo "BRAK tokenu konta core na danaco-system"; exit 1; }
ssh -o BatchMode=yes "$WEB" "id ekancelaria >/dev/null" \
  || { echo "BRAK konta uslugowego ekancelaria na danaco-web"; exit 1; }
echo "   token konta core: jest; konto uslugowe na danaco-web: jest"

if [ "$WYKONAJ" = 1 ]; then
  SEKRET_SILNIKA="$(openssl rand -hex 32)"
  SEKRET_MOSTU="$(openssl rand -hex 32)"
else
  SEKRET_SILNIKA="<generowany przy --wykonaj>"
  SEKRET_MOSTU="<generowany przy --wykonaj>"
fi

krok "1. Silnik na danaco-system (/opt/danaco/ekancelaria-silnik)"
zrob "ssh $SYSTEM 'sudo mkdir -p /opt/danaco/ekancelaria-silnik/praca /srv/danaco/ekancelaria-cli/wyniki && sudo chown -R ubuntu:ubuntu /opt/danaco/ekancelaria-silnik /srv/danaco/ekancelaria-cli'"
zrob "rsync -a '$PAKIET/silnik/serwer.py' '$PAKIET/silnik/prompt-systemowy.md' '$PAKIET/silnik/prompt-systemowy-pismo.md' $SYSTEM:/opt/danaco/ekancelaria-silnik/"
zrob "rsync -a '$PAKIET/silnik/praca-CLAUDE.md' $SYSTEM:/opt/danaco/ekancelaria-silnik/praca/CLAUDE.md"
zrob "ssh $SYSTEM \"printf 'SILNIK_ADRES=10.66.0.1\nSILNIK_PORT=$PORT_SILNIKA\nSILNIK_SEKRET=$SEKRET_SILNIKA\nSILNIK_PROFIL=/home/ubuntu/.claude\nSILNIK_KATALOG_PRACY=/opt/danaco/ekancelaria-silnik/praca\nSILNIK_KATALOG_WYNIKOW=/srv/danaco/ekancelaria-cli/wyniki\nSILNIK_ROWNOLEGLE=2\nSILNIK_LIMIT_CZASU=900\nSILNIK_MCP=\n' > /opt/danaco/ekancelaria-silnik/konfiguracja.env && chmod 600 /opt/danaco/ekancelaria-silnik/konfiguracja.env\""
zrob "rsync -a '$PAKIET/silnik/ekancelaria-silnik.service' $SYSTEM:/tmp/"
zrob "ssh $SYSTEM 'sudo mv /tmp/ekancelaria-silnik.service /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --now ekancelaria-silnik'"
zrob "ssh $SYSTEM 'sudo ufw allow from 10.66.0.3 to any port $PORT_SILNIKA proto tcp comment \"silnik e-kancelaria\"'"

krok "2. Most na danaco-web (/srv/danaco/e-kancelaria/serwis/most)"
zrob "ssh $WEB 'sudo mkdir -p /srv/danaco/e-kancelaria/serwis/most /srv/danaco/ekancelaria-cli && sudo chown -R ekancelaria:ekancelaria /srv/danaco/e-kancelaria/serwis/most /srv/danaco/ekancelaria-cli'"
zrob "rsync -a '$PAKIET/most/most.py' $WEB:/tmp/most.py"
zrob "ssh $WEB 'sudo mv /tmp/most.py /srv/danaco/e-kancelaria/serwis/most/most.py && sudo chown ekancelaria:ekancelaria /srv/danaco/e-kancelaria/serwis/most/most.py'"
zrob "ssh $WEB \"printf 'MOST_ADRES=127.0.0.1\nMOST_PORT=3100\nMOST_SEKRET=$SEKRET_MOSTU\nMOST_SILNIK_URL=http://10.66.0.1:$PORT_SILNIKA\nMOST_SILNIK_SEKRET=$SEKRET_SILNIKA\nMOST_LIMIT_CZASU=1900\nMOST_DRYF=300\nMOST_DZIENNIK=/srv/danaco/ekancelaria-cli/most.log\nMOST_WORKER_SEKRET=<WORKER_SECRET z Workera — uzupelnic recznie>\nMOST_ODDZWON_URL=https://api.e-kancelaria.app\nMOST_ODDZWON_LIMIT=30\n' | sudo tee /srv/danaco/e-kancelaria/serwis/most/konfiguracja.env >/dev/null && sudo chown ekancelaria:ekancelaria /srv/danaco/e-kancelaria/serwis/most/konfiguracja.env && sudo chmod 600 /srv/danaco/e-kancelaria/serwis/most/konfiguracja.env\""
zrob "rsync -a '$PAKIET/most/ekancelaria-most.service' $WEB:/tmp/"
zrob "ssh $WEB 'sudo mv /tmp/ekancelaria-most.service /etc/systemd/system/ && sudo systemctl daemon-reload && sudo systemctl enable --now ekancelaria-most'"

echo "   UWAGA: MOST_WORKER_SEKRET w konfiguracja.env uzupelnic wartoscia WORKER_SECRET z .env.production (oddzwonienie do Workera)."

krok "3. nginx — sciezka /silnik/ w vhoscie e-kancelaria"
echo "   blok do wklejenia: $PAKIET/most/nginx-silnik.conf"
zrob "ssh $WEB 'sudo cp /etc/nginx/sites-available/e-kancelaria /etc/nginx/sites-available/e-kancelaria.przed-silnikiem'"
echo "   po wklejeniu bloku: ssh $WEB 'sudo nginx -t && sudo systemctl reload nginx'"

krok "4. Strona Cloudflare (wykonuje Operator z maszyny z wrangler)"
cat <<INFO
   wrangler d1 execute lexai-db --remote --file worker/analizy-cli.sql
   wrangler secret put SILNIK_SEKRET        # wartosc = MOST_SEKRET
   [vars] SILNIK_TRYB = "cien"
   [vars] SILNIK_URL  = "https://e-kancelaria.app"
   zmiany w kodzie: worker/silnik-cli.ts + worker/zmiana-analyze.md
INFO

krok "5. Weryfikacja"
echo "   $PAKIET/sprawdz.sh"

if [ "$WYKONAJ" = 1 ]; then
  # Sekret nie idzie na ekran — trafia do pliku o uprawnieniach 600.
  PLIK_SEKRETU="$PAKIET/.sekret-mostu"
  printf '%s\n' "$SEKRET_MOSTU" > "$PLIK_SEKRETU"
  chmod 600 "$PLIK_SEKRETU"
  printf '\nSekret mostu (do wrangler secret put SILNIK_SEKRET) zapisany w:\n%s\n' "$PLIK_SEKRETU"
  printf 'Po przekazaniu wartosci do Cloudflare usun ten plik.\n'
fi
