#!/usr/bin/env bash
# Scalenie repozytoriów e-kancelaria.app w repozytorium główne (Etap 0, pkt 1 planu, decyzja Operatora 10.09.2026).
# Pełna historia przez `git subtree add` bez --squash; bez kopii i replik. Źródła R3 i R4 zostają na miejscu
# do czasu zgody Operatora na ich usunięcie; katalog roboczy R2 przechodzi do aplikacja/ (jedno drzewo robocze).
set -euo pipefail
cd /srv/danaco/e-kancelaria

R2=budowa/e-kancelaria
R3=/home/ubuntu/repozytoria/ekancelaria-konfiguracja.git
R4=/home/ubuntu/naprawa-worker/lexai-worker

echo "== stan wyjściowy"
for r in . "$R2" "$R4"; do git -C "$r" fsck --no-progress --connectivity-only >/dev/null && echo "fsck ok: $r"; done
git -C "$R3" fsck --no-progress --connectivity-only >/dev/null && echo "fsck ok: $R3"
H2=$(git -C "$R2" rev-parse master); N2=$(git -C "$R2" rev-list --count master)
H3=$(git -C "$R3" rev-parse master); N3=$(git -C "$R3" rev-list --count master)
H4=$(git -C "$R4" rev-parse master); N4=$(git -C "$R4" rev-list --count master)
echo "R2 $H2 ($N2)  R3 $H3 ($N3)  R4 $H4 ($N4)"
test -z "$(git -C "$R2" status --porcelain)" || { echo "R2 ma niezapisane zmiany — przerwane"; exit 2; }
test -z "$(git -C "$R4" status --porcelain)" || { echo "R4 ma niezapisane zmiany — przerwane"; exit 2; }

echo "== dokumentacja audytu"
# .gitignore należy do root (commit P-2) — dopisanie przez sudo, bez zmiany właściciela.
grep -q 'audyt-seo-20260910/surowe/' .gitignore || printf '\n# Surowe dane audytu (adresy IP, pełne HTML) — poza repozytorium\ndokumentacja/audyt-seo-20260910/surowe/\nlogi/\n' | sudo tee -a .gitignore >/dev/null
git add .gitignore dokumentacja skrypty/scalenie-repozytoriow.sh
git commit -q -m "Dokumentacja audytu Etap 0 i Etap 1 e-kancelaria.app (10.09.2026)

Raporty 00-11, roadmapa, plan dokończenia prac; dane surowe poza repozytorium.

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"

echo "== R2 -> aplikacja/"
git subtree add -q --prefix=aplikacja "./$R2" master -m "Scalenie: źródła aplikacji Next.js (R2, $N2 commitów, $H2) jako aplikacja/

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
git tag -f "zrodlo/aplikacja-${H2:0:7}" "$H2"
test "$(git rev-parse "$H2^{tree}")" = "$(git rev-parse HEAD:aplikacja)" && echo "drzewo aplikacja/ zgodne z R2"

echo "== R4 -> worker/"
git subtree add -q --prefix=worker "$R4" master -m "Scalenie: Cloudflare Worker api.e-kancelaria.app (R4, $N4 commitów, $H4) jako worker/

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
git tag -f "zrodlo/worker-${H4:0:7}" "$H4"
test "$(git rev-parse "$H4^{tree}")" = "$(git rev-parse HEAD:worker)" && echo "drzewo worker/ zgodne z R4"

echo "== R3 -> infrastruktura/"
git subtree add -q --prefix=infrastruktura "$R3" master -m "Scalenie: konfiguracja, silnik i monitoring (R3, $N3 commitów, $H3) jako infrastruktura/

Co-Authored-By: Claude Opus 5 <noreply@anthropic.com>"
git tag -f "zrodlo/infrastruktura-${H3:0:7}" "$H3"
test "$(git rev-parse "$H3^{tree}")" = "$(git rev-parse HEAD:infrastruktura)" && echo "drzewo infrastruktura/ zgodne z R3"

echo "== pliki nieśledzone R2 (zależności, środowisko, build) -> aplikacja/"
git -C "$R2" ls-files --others --ignored --exclude-standard --directory | sed 's#/$##' | while read -r p; do
  [ -e "$R2/$p" ] || continue
  if [ -e "aplikacja/$p" ]; then echo "POMINIĘTE (istnieje): $p"; continue; fi
  mkdir -p "aplikacja/$(dirname "$p")"
  mv "$R2/$p" "aplikacja/$p" && echo "przeniesione: $p"
done

echo "== kontrola przed zamknięciem drzewa R2"
RESZTA=$(git -C "$R2" ls-files --others --ignored --exclude-standard --directory | wc -l)
test "$RESZTA" = 0 || { echo "W R2 zostały pliki nieśledzone: $RESZTA — przerwane przed usunięciem"; exit 3; }
test "$(git rev-list --count "zrodlo/aplikacja-${H2:0:7}")" = "$N2" && echo "historia R2 kompletna w repozytorium głównym ($N2)"
rm -rf "$R2"
echo "katalog roboczy R2 zamknięty (historia w repozytorium głównym, tag zrodlo/aplikacja-${H2:0:7})"

echo "== wynik"
git log --oneline | wc -l
git tag -l 'zrodlo/*'
git status --short | head
echo KONIEC
