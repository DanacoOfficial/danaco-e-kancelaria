#!/usr/bin/env bash
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
# Instalacja narzędzi serwera z tools/e-kancelaria/ na danaco-kvm-gra2: jednostki i timery narzędzi (tools/e-kancelaria/systemd:
# monitor, szybka kontrola, retencja, kontrola Search Console, licznik Googlebota), rotacja dzienników (logrotate),
# monitor stanu /usr/local/sbin/danaco-e-kancelaria-monitor.py (tryb pełny i szybki) i retencja plików
# /usr/local/sbin/danaco-e-kancelaria-retention.py.
# Od P11.7 jednostki programów (witryna, proxy i generator PDF, LexAI Pro, LexArena) instaluje deploy/<program>/steps/activate
# przy wydaniu silnikiem (danaco-managed-deploy --program), a witrynę Caddy — danaco-config (import z repozytorium konfiguracji).
# Bez flagi: pokazuje różnice repozytorium -> /etc i niczego nie zmienia.
# --wykonaj: instalacja, daemon-reload, włączenie timerów. Bez kopii *.przed-* obok plików (historia jest w git).
# Usług nie restartuje — wypisuje, które wymagają restartu.
set -euo pipefail
T=$(cd "$(dirname "$0")/.." && pwd)
TRYB=${1:-}
SD=/etc/systemd/system

MONITOR=/usr/local/sbin/danaco-e-kancelaria-monitor.py
RETENCJA=/usr/local/sbin/danaco-e-kancelaria-retention.py
pary=("$T/logrotate/ekancelaria-dzienniki:/etc/logrotate.d/ekancelaria-dzienniki"
      "$T/monitoring/monitor_ekancelaria.py:$MONITOR"
      "$T/retencja/retencja_ekancelaria.py:$RETENCJA")
for f in "$T"/systemd/*.service "$T"/systemd/*.timer; do
  pary+=("$f:$SD/$(basename "$f")")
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
    /usr/local/sbin/*) sudo install -D -m 0755 -o root -g root "$zr" "$cel" ;;
    *) sudo install -D -m 0644 -o root -g root "$zr" "$cel" ;;
  esac
done

[ ${#zmienione[@]} -eq 0 ] && { echo "wszystko zgodne"; exit 0; }
[ "$TRYB" = "--wykonaj" ] || { echo; echo "podgląd; instalacja: $0 --wykonaj"; exit 0; }

sudo systemctl daemon-reload
sudo systemctl enable --now danaco-e-kancelaria-googlebot-counter.timer >/dev/null
sudo systemctl enable --now danaco-e-kancelaria-retention.timer >/dev/null
sudo systemctl enable --now danaco-e-kancelaria-monitor.timer >/dev/null
# Szybka kontrola co minutę: wynik dla danaco-diagnostic (alarm krytyczny i push); katalog zakłada instalator diagnostyki.
sudo systemctl enable --now danaco-e-kancelaria-monitor-fast.timer >/dev/null
if printf '%s\n' "${zmienione[@]}" | grep -qx "$MONITOR"; then
  echo
  echo "== monitor po instalacji: --test-run (odczyt, bez poczty i bez znaczników)"
  sudo /usr/bin/python3 "$MONITOR" --test-run || echo "UWAGA: monitor --test-run zakończył się błędem; wycofanie: poprzednia wersja z git (git show HEAD~1:tools/e-kancelaria/monitoring/monitor_ekancelaria.py)"
  sudo /usr/bin/python3 "$MONITOR" --szybka --test-run || echo "UWAGA: monitor --szybka --test-run zakończył się błędem; wycofanie: poprzednia wersja z git (git show HEAD~1:tools/e-kancelaria/monitoring/monitor_ekancelaria.py)"
fi
if printf '%s\n' "${zmienione[@]}" | grep -qx "$RETENCJA"; then
  echo
  echo "== retencja po instalacji: próba (bez usuwania)"
  sudo /usr/bin/python3 "$RETENCJA" || echo "UWAGA: retencja (próba) zakończyła się błędem; wycofanie: poprzednia wersja z git (git show HEAD~1:tools/e-kancelaria/retencja/retencja_ekancelaria.py)"
fi
# Katalog wyników kontroli Search Console (jednostka ma ReadWritePaths, więc katalog musi istnieć przed startem).
sudo install -d -m 0750 -o admin -g admin /danaco-server/danaco-services/logs/danaco-e-kancelaria/production/gsc
sudo systemctl enable --now danaco-e-kancelaria-gsc-check.timer >/dev/null
echo
echo "zainstalowane. Do restartu (ręcznie, po sprawdzeniu ruchu):"
printf '%s\n' "${zmienione[@]}" | grep "^$SD/" | sed -E "s#^$SD/##; s#\.service\$##; /\.timer\$/d" | sort -u | sed 's/^/  sudo systemctl restart /' || true
