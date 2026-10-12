#!/usr/bin/env bash
# Instalacja konfiguracji z infrastruktura/ na danaco-server (jednostki systemd, nakładki .d, witryna Caddy,
# monitor stanu /usr/local/sbin/ekancelaria-monitor.py (tryb pełny i szybki), retencja plików /usr/local/sbin/ekancelaria-retencja.py).
# Bez flagi: pokazuje różnice repozytorium -> /etc i niczego nie zmienia.
# --wykonaj: instalacja, daemon-reload, walidacja i przeładowanie Caddy. Bez kopii *.przed-* obok plików
# (zasady serwera: historia jest w git; kopia w /etc/caddy/witryny albo /usr/local/sbin zostawała na stałe).
# Usług nie restartuje — wypisuje, które wymagają restartu.
set -euo pipefail
I=$(cd "$(dirname "$0")/../infrastruktura" && pwd)
TRYB=${1:-}
SD=/etc/systemd/system

MONITOR=/usr/local/sbin/ekancelaria-monitor.py
RETENCJA=/usr/local/sbin/ekancelaria-retencja.py
pary=("$I/caddy/e-kancelaria.caddy:/etc/caddy/witryny/e-kancelaria.caddy"
      "$I/logrotate/ekancelaria-dzienniki:/etc/logrotate.d/ekancelaria-dzienniki"
      "$I/monitoring/monitor_ekancelaria.py:$MONITOR"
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
  sudo -u caddy /danaco-server/danaco-services/caddy/app/caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile >/dev/null
  sudo systemctl reload danaco-caddy
fi
sudo systemctl enable --now ekancelaria-licznik-googlebota.timer >/dev/null
sudo systemctl enable --now ekancelaria-retencja.timer >/dev/null
sudo systemctl enable --now ekancelaria-monitor.timer >/dev/null
# Szybka kontrola co minutę: wynik dla danaco-diagnostic (alarm krytyczny i push); katalog zakłada instalator diagnostyki.
sudo systemctl enable --now ekancelaria-monitor-szybki.timer >/dev/null
if printf '%s\n' "${zmienione[@]}" | grep -qx "$MONITOR"; then
  echo
  echo "== monitor po instalacji: --test-run (odczyt, bez poczty i bez znaczników)"
  sudo /usr/bin/python3 "$MONITOR" --test-run || echo "UWAGA: monitor --test-run zakończył się błędem; wycofanie: poprzednia wersja z git (git show HEAD~1:infrastruktura/monitoring/monitor_ekancelaria.py)"
  sudo /usr/bin/python3 "$MONITOR" --szybka --test-run || echo "UWAGA: monitor --szybka --test-run zakończył się błędem; wycofanie: poprzednia wersja z git (git show HEAD~1:infrastruktura/monitoring/monitor_ekancelaria.py)"
fi
if printf '%s\n' "${zmienione[@]}" | grep -qx "$RETENCJA"; then
  echo
  echo "== retencja po instalacji: próba (bez usuwania)"
  sudo /usr/bin/python3 "$RETENCJA" || echo "UWAGA: retencja (próba) zakończyła się błędem; wycofanie: poprzednia wersja z git (git show HEAD~1:infrastruktura/retencja/retencja_ekancelaria.py)"
fi
# Katalog wyników kontroli Search Console (jednostka ma ReadWritePaths, więc katalog musi istnieć przed startem).
sudo install -d -m 0750 -o admin -g admin /danaco-server/danaco-services/logs/e-kancelaria-app/production/gsc
sudo systemctl enable --now ekancelaria-gsc-kontrola.timer >/dev/null
echo
echo "zainstalowane. Do restartu (ręcznie, po sprawdzeniu ruchu):"
printf '%s\n' "${zmienione[@]}" | grep "^$SD/" | sed -E "s#^$SD/##; s#\.service(\.d/.*)?\$##; /\.timer\$/d" | sort -u | sed 's/^/  sudo systemctl restart /' || true
