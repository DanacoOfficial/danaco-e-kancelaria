#!/bin/bash
# Kopia zapasowa e-kancelaria.app z danaco-web na danaco-data.
# Obejmuje aplikacje (build standalone), konfiguracje uslug, vhost nginx
# i zasoby statyczne serwowane z pominieciem aplikacji.
# Archiwum zawiera sekrety produkcyjne — uprawnienia 600.
set -uo pipefail

WEB="ubuntu@10.66.0.3"
CEL="/srv/danaco/kopie-ekancelaria"
RETENCJA=5
ZNACZNIK="$(date '+%Y%m%d-%H%M%S')"
ARCHIWUM="$CEL/ekancelaria-$ZNACZNIK.tar.gz"

mkdir -p "$CEL"
chmod 700 "$CEL"

ssh -o BatchMode=yes -o ConnectTimeout=20 "$WEB" "sudo tar -czf - \
    -C / \
    srv/e-kancelaria \
    var/www/e-kancelaria-statyczne \
    etc/nginx/sites-available/e-kancelaria \
    etc/nginx/conf.d/e-kancelaria-wspolne.conf \
    etc/systemd/system/e-kancelaria.service \
    2>/dev/null" > "$ARCHIWUM"

if [[ ! -s "$ARCHIWUM" ]]; then
    echo "BLAD: puste archiwum $ARCHIWUM" >&2
    rm -f "$ARCHIWUM"
    exit 1
fi
chmod 600 "$ARCHIWUM"

# Kontrola spojnosci archiwum przed usunieciem starszych kopii.
if ! tar -tzf "$ARCHIWUM" >/dev/null 2>&1; then
    echo "BLAD: archiwum niespojne $ARCHIWUM" >&2
    rm -f "$ARCHIWUM"
    exit 1
fi

ls -1t "$CEL"/ekancelaria-*.tar.gz 2>/dev/null | tail -n +$((RETENCJA + 1)) | xargs -r rm -f
echo "Kopia gotowa: $ARCHIWUM ($(du -h "$ARCHIWUM" | cut -f1)), zachowane: $(ls -1 "$CEL"/ekancelaria-*.tar.gz | wc -l)"
