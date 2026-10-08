#!/usr/bin/env bash
# Instalacja konfiguracji z infrastruktura/ na danaco-server (jednostki systemd, nakładki .d, witryna Caddy,
# strażnik stanu /usr/local/sbin/ekancelaria-alarm.py (tryb pełny i szybki), retencja plików /usr/local/sbin/ekancelaria-retencja.py).
# Bez flagi: pokazuje różnice repozytorium -> /etc i niczego nie zmienia.
# --wykonaj: kopia *.przed-RRRRMMDD, instalacja, daemon-reload, walidacja i przeładowanie Caddy.
# Usług nie restartuje — wypisuje, które wymagają restartu.
set -euo pipefail
I=$(cd "$(dirname "$0")/../infrastruktura" && pwd)
TRYB=${1:-}
DZIS=$(date +%Y%m%d)
SD=/etc/systemd/system

ALARM=/usr/local/sbin/ekancelaria-alarm.py
RETENCJA=/usr/local/sbin/ekancelaria-retencja.py
pary=("$I/caddy/e-kancelaria.caddy:/etc/caddy/witryny/e-kancelaria.caddy"
      "$I/logrotate/ekancelaria-dzienniki:/etc/logrotate.d/ekancelaria-dzienniki"
      "$I/monitoring/alarm_ekancelaria.py:$ALARM"
      "$I/retencja/retencja_ekancelaria.py:$RETENCJA")
for f in "$I"/systemd/*.service "$I"/systemd/*.timer; do
  pary+=("$f:$SD/$(basename "$f")")
done
for f in "$I"/systemd/*.service.d/*.conf; do
  pary+=("$f:$SD/$(basename "$(dirname "$f")")/$(basename "$f")")
done

zmienione=()
for p in "${pary[@]}"; do
  zr=${p%%:*}; cel=${p#*:}
  if sudo test -f "$cel" && sudo diff -q "$zr" "$cel" >/dev/null; then echo "bez zmian: $cel"; continue; fi
  echo "== $cel"
  if sudo test -f "$cel"; then sudo diff -u "$cel" "$zr" | head -40 || true; else echo "   (nowy plik)"; fi
  zmienione+=("$cel")
  [ "$TRYB" = "--wykonaj" ] || continue
  # Kopia w /etc/logrotate.d byłaby wczytana jako druga konfiguracja — tam bez kopii (historia w git).
  case "$cel" in /etc/logrotate.d/*) ;; *) sudo test -f "$cel" && sudo cp -a "$cel" "$cel.przed-$DZIS" ;; esac
  case "$cel" in
    /etc/caddy/*) sudo install -m 0664 -o admin -g admin "$zr" "$cel" ;;
    /usr/local/sbin/*) sudo install -D -m 0755 -o root -g root "$zr" "$cel" ;;
    *) sudo install -D -m 0644 -o root -g root "$zr" "$cel" ;;
  esac
done

[ ${#zmienione[@]} -eq 0 ] && { echo "wszystko zgodne"; exit 0; }
[ "$TRYB" = "--wykonaj" ] || { echo; echo "podgląd; instalacja: $0 --wykonaj"; exit 0; }

sudo systemctl daemon-reload
if printf '%s\n' "${zmienione[@]}" | grep -q '^/etc/caddy/'; then
  # Walidacja jako konto bramy (INFRA-1): jako root założyłaby brakujące pliki dzienników z właścicielem root.
  sudo -u caddy /danaco-services/caddy/app/caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null
  sudo systemctl reload danaco-caddy
fi
sudo systemctl enable --now ekancelaria-licznik-googlebota.timer >/dev/null
sudo systemctl enable --now ekancelaria-retencja.timer >/dev/null
sudo systemctl enable --now ekancelaria-alarm.timer >/dev/null
# Szybka kontrola co minutę: wynik dla danaco-diagnostic (alarm krytyczny i push); katalog zakłada instalator diagnostyki.
sudo systemctl enable --now ekancelaria-alarm-szybki.timer >/dev/null
if printf '%s\n' "${zmienione[@]}" | grep -qx "$ALARM"; then
  echo
  echo "== strażnik po instalacji: --proba (odczyt, bez poczty i bez znaczników)"
  sudo /usr/bin/python3 "$ALARM" --proba || echo "UWAGA: strażnik --proba zakończył się błędem; wycofanie: kopia $ALARM.przed-$DZIS"
  sudo /usr/bin/python3 "$ALARM" --szybka --proba || echo "UWAGA: strażnik --szybka --proba zakończył się błędem; wycofanie: kopia $ALARM.przed-$DZIS"
fi
if printf '%s\n' "${zmienione[@]}" | grep -qx "$RETENCJA"; then
  echo
  echo "== retencja po instalacji: próba (bez usuwania)"
  sudo /usr/bin/python3 "$RETENCJA" || echo "UWAGA: retencja (próba) zakończyła się błędem; wycofanie: kopia $RETENCJA.przed-$DZIS"
fi
# Katalog wyników kontroli Search Console (jednostka ma ReadWritePaths, więc katalog musi istnieć przed startem).
sudo install -d -m 0750 -o admin -g admin /danaco-services/logs/e-kancelaria-app/production/gsc
sudo systemctl enable --now ekancelaria-gsc-kontrola.timer >/dev/null
echo
echo "zainstalowane. Do restartu (ręcznie, po sprawdzeniu ruchu):"
printf '%s\n' "${zmienione[@]}" | grep "^$SD/" | sed -E "s#^$SD/##; s#\.service(\.d/.*)?\$##; /\.timer\$/d" | sort -u | sed 's/^/  sudo systemctl restart /' || true
