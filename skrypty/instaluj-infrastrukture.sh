#!/usr/bin/env bash
# Instalacja zmian z infrastruktura/ na danaco-web przy wydaniu (pozycja 9 planu).
# Bez flagi: pokazuje różnice między repozytorium a /etc i niczego nie zmienia. --wykonaj: instaluje.
set -euo pipefail
I=/srv/danaco/e-kancelaria/infrastruktura
TRYB=${1:-}

pary=(
  "$I/nginx/e-kancelaria-wspolne.conf:/etc/nginx/conf.d/e-kancelaria-wspolne.conf"
  "$I/nginx/e-kancelaria.vhost:/etc/nginx/sites-available/e-kancelaria"
  "$I/logrotate/nginx:/etc/logrotate.d/nginx"
  "$I/systemd/ekancelaria-licznik-googlebota.service:/etc/systemd/system/ekancelaria-licznik-googlebota.service"
  "$I/systemd/ekancelaria-licznik-googlebota.timer:/etc/systemd/system/ekancelaria-licznik-googlebota.timer"
)

for p in "${pary[@]}"; do
  zr=${p%%:*}; cel=${p#*:}
  if sudo test -f "$cel" && sudo diff -q "$zr" "$cel" >/dev/null; then echo "bez zmian: $cel"; continue; fi
  echo "== $cel"
  if sudo test -f "$cel"; then sudo diff -u "$cel" "$zr" | head -40 || true; else echo "   (nowy plik)"; fi
  [ "$TRYB" = "--wykonaj" ] && sudo install -m 0644 -o root -g root "$zr" "$cel"
done

if [ "$TRYB" = "--wykonaj" ]; then
  sudo nginx -t
  sudo systemctl reload nginx
  sudo logrotate -d /etc/logrotate.d/nginx 2>&1 | grep -iE "error|duplicate" && { echo "logrotate: błąd konfiguracji"; exit 3; } || true
  sudo systemctl daemon-reload
  sudo systemctl enable --now ekancelaria-licznik-googlebota.timer
  systemctl list-timers --no-pager | grep -E "licznik-googlebota" || true
  echo "zainstalowane"
fi
