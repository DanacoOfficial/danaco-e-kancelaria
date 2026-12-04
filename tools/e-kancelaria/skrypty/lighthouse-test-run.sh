#!/usr/bin/env bash
# Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved.
# Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl
# https://github.com/DanacoOfficial | support@danaco-group.pl
# Pomiar Lighthouse (mobile, lab) trzech typów stron na wskazanej instancji — przed i po wydaniu.
# Użycie: lighthouse-test-run.sh [BAZA=http://127.0.0.1:4001] [KATALOG_WYNIKOW]
# Uruchamiać na danaco-nexus (npx i Chrome); BAZA wtedy https://e-kancelaria.app.
set -u
BAZA=${1:-http://127.0.0.1:4001}
KAT=${2:-${TMPDIR:-/tmp}/lighthouse-$(date -u +%Y%m%d-%H%M)}
mkdir -p "$KAT"
export CHROME_PATH=${CHROME_PATH:-/usr/local/bin/chrome}
for s in / /przepisy/kodeks-cywilny/art-118 /rozwod/katowice /rozwod; do
  n=${s//\//_}; [ "$n" = "_" ] && n=_glowna
  npx -y lighthouse@12 "$BAZA$s" --quiet --only-categories=performance,seo,accessibility,best-practices \
    --form-factor=mobile --output=json --output-path="$KAT/lh$n.json" --chrome-flags="--headless=new --no-sandbox" >> "$KAT/przebieg.log" 2>&1
done
python3 - "$KAT" > "$KAT/podsumowanie.txt" <<'EOF'
import json, sys, glob
for f in sorted(glob.glob(sys.argv[1] + '/lh*.json')):
    j = json.load(open(f)); a = j['audits']; c = j['categories']
    v = lambda k: a.get(k, {}).get('displayValue')
    print(f.split('/')[-1], {k: c[k]['score'] for k in c}, 'LCP', v('largest-contentful-paint'), 'CLS', v('cumulative-layout-shift'),
          'TBT', v('total-blocking-time'), 'waga', v('total-byte-weight'))
EOF
cat "$KAT/podsumowanie.txt"
