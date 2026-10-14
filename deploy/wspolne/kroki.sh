# shellcheck shell=bash disable=SC2034  # KOSZ_RM i PY używają kroki dołączające ten plik
# deploy/wspolne/kroki.sh — funkcje wspólne kroków wydań e-kancelarii (dołączane przez `.` w deploy/<program>/steps/*).
# Krok dostaje od silnika (danaco-managed-deploy --project … --program <program>) zmienne DANACO_PROJECT,
# DANACO_PROJECT_DIR, DANACO_STAGE, DANACO_RELEASE, DANACO_COMMIT, DANACO_PROGRAM; katalog wydania to drugi argument.
# Jednostki programu leżą w deploy/<program>/systemd/ (źródło W9) i są instalowane jako pochodne z nagłówkiem
# „wygenerowane z …; nie edytować” (@PROJECT_DIR@ → katalog projektu); nakładki <jednostka>.d/*.conf tak samo.

KOSZ_RM=/danaco-server/danaco-services/trash-fs/app/bin/rm
PY=/usr/bin/python3

przepis() { # przepis KATALOG_WYDANIA KLUCZ — wartość z deploy/<program>/release.conf wydania
	sed -n "s/^$2=//p" "$1/deploy/${DANACO_PROGRAM:?}/release.conf" | head -1
}

zainstaluj_plik_jednostki() { # ŹRÓDŁO CEL — 0 bez zmian, 10 zmieniony
	local nowa
	nowa=$(
		echo "# Wygenerowane z ${DANACO_PROJECT:?}/repository/deploy/${DANACO_PROGRAM:?}/systemd/${1##*/systemd/} (wydanie ${DANACO_RELEASE:?}) przez danaco-managed-deploy; nie edytować."
		sed "s#@PROJECT_DIR@#${DANACO_PROJECT_DIR:?}#g" "$1"
	)
	printf '%s\n' "$nowa" | cmp -s - "$2" && return 0
	mkdir -p "$(dirname "$2")"
	printf '%s\n' "$nowa" >"$2.nowa" && chmod 0644 "$2.nowa" && mv -f "$2.nowa" "$2"
	return 10
}

zainstaluj_jednostki() { # KATALOG_WYDANIA JEDNOSTKA… — jednostki i nakładki .d z wydania do /etc/systemd/system
	local w=$1 j f zmiana=0 kod; shift
	[ "$(id -u)" = 0 ] || { echo "activate: jednostki instaluje root (sudo danaco-managed-deploy)" >&2; return 1; }
	for j in "$@"; do
		[ -f "$w/deploy/$DANACO_PROGRAM/systemd/$j" ] || { echo "activate: brak źródła jednostki $j w wydaniu" >&2; return 1; }
		kod=0; zainstaluj_plik_jednostki "$w/deploy/$DANACO_PROGRAM/systemd/$j" "/etc/systemd/system/$j" || kod=$?
		[ "$kod" = 0 ] || [ "$kod" = 10 ] || return 1; [ "$kod" = 10 ] && zmiana=1
		for f in "$w/deploy/$DANACO_PROGRAM/systemd/$j.d"/*.conf; do
			[ -f "$f" ] || continue
			kod=0; zainstaluj_plik_jednostki "$f" "/etc/systemd/system/$j.d/$(basename "$f")" || kod=$?
			[ "$kod" = 0 ] || [ "$kod" = 10 ] || return 1; [ "$kod" = 10 ] && zmiana=1
		done
	done
	[ "$zmiana" = 0 ] || systemctl daemon-reload
	local pliki=()
	for j in "$@"; do pliki+=("/etc/systemd/system/$j"); done
	systemd-analyze verify "${pliki[@]}" >/dev/null
	systemctl enable --quiet "$@"
}

uruchom_ponownie() { # JEDNOSTKA… — restart i oczekiwanie na active (do 60 s)
	local j
	systemctl restart "$@"
	for j in "$@"; do
		for _ in $(seq 60); do systemctl is-active --quiet "$j" && break; sleep 1; done
		systemctl is-active --quiet "$j" || { echo "activate: $j nie jest active" >&2; return 1; }
	done
}

proces_z_wydania() { # JEDNOSTKA KATALOG_WYDANIA — katalog roboczy procesu głównego leży w tym wydaniu
	local pid cwd w
	pid=$(systemctl show -p MainPID --value "$1")
	[ -n "$pid" ] && [ "$pid" != 0 ] || { echo "check: $1 bez procesu głównego" >&2; return 1; }
	cwd=$(sudo readlink -f "/proc/$pid/cwd") || return 1
	w=$(readlink -f "$2")
	case "$cwd/" in "$w"/*) return 0 ;; esac
	echo "check: $1 działa z $cwd, a nie z wydania $w" >&2; return 1
}

bezczynny() { # PORT JEDNOSTKA — engine (LexAI Pro, LexArena) nie liczy i nie ma otwartych połączeń; DANACO_WYMUS=1 pomija
	local s aktywne
	[ "${DANACO_WYMUS:-}" = 1 ] && return 0
	if ! s=$(curl -s --max-time 10 "http://127.0.0.1:$1/stan"); then
		# Instancja nie działa: nic nie przerywamy. Działa, ale /stan milczy: nie wiadomo, czy liczy.
		systemctl is-active --quiet "$2" && { echo "activate: $2 działa, ale /stan nie odpowiada — restart przerwany (DANACO_WYMUS=1 pomija)" >&2; return 1; }
		return 0
	fi
	"$PY" -c 'import json,sys; d=json.loads(sys.argv[1]); l=d.get("licznik") or {}
sys.exit(0 if int(l.get("w_toku") or 0)==0 and int(l.get("w_kolejce") or 0)==0 and int(d.get("w_przekazaniu") or 0)==0 else 1)' "$s" \
		|| { echo "activate: $2 liczy albo przekazuje zlecenia — restart przerwałby je; ponów przy w_toku 0 (DANACO_WYMUS=1 pomija)" >&2; return 1; }
	# Zlecenie synchronicznie przekazane do staging nie podnosi licznika — dlatego także gniazda ESTABLISHED portu.
	aktywne=$("$PY" - "$1" <<'PYEOF'
import sys
port, liczba = int(sys.argv[1]), 0
for sciezka in ("/proc/net/tcp", "/proc/net/tcp6"):
    try:
        with open(sciezka, encoding="ascii") as f:
            next(f, None)
            for wiersz in f:
                pola = wiersz.split()
                if len(pola) > 3 and pola[3] == "01" and int(pola[1].rsplit(":", 1)[1], 16) == port:
                    liczba += 1
    except FileNotFoundError:
        continue
print(liczba)
PYEOF
	)
	[ "${aktywne:-1}" = 0 ] || { echo "activate: $2 ma $aktywne aktywnych połączeń HTTP — restart przerwany (DANACO_WYMUS=1 pomija)" >&2; return 1; }
}

wydanie_ok_na_produkcji() { # WYDANIE — wydanie już działało na produkcji (rejestr silnika environments/rollback/<program>)
	local r=${DANACO_PROJECT_DIR:?}/environments/rollback/${DANACO_PROGRAM:?}/releases.tsv   # układ 12.2.1
	[ -f "$r" ] || r=${DANACO_PROJECT_DIR:?}/releases/${DANACO_PROGRAM:?}/rollback/releases.tsv
	[ -f "$r" ] && awk -F'\t' -v w="$1" '$2 == "production" && $3 == w && $5 == "ok" { z = 1 } END { exit !z }' "$r"
}

zapisz_plik_wydania() { # PLIK WERSJA [OPIS] — plik WYDANIE czytany przez kod (engine /stan, rollback-points, gsc_klient)
	{
		printf 'wersja=%s\ncommit=%s\n' "$2" "${DANACO_COMMIT:?}"
		printf 'opis=%s\n' "$(printf '%s' "${3:-}" | tr -d '\n' | cut -c1-200)"
		printf 'data=%s\nwydanie=%s\nbudowa=%s danaco-managed-deploy --program %s\n' "$(date -u +%FT%TZ)" "${DANACO_RELEASE:?}" "$(hostname)" "${DANACO_PROGRAM:?}"
	} >"$1"
}

opis_commita() { git -C "${DANACO_REPOSITORY_DIR:-${DANACO_PROJECT_DIR:?}/repositories/${DANACO_PROJECT:?}}" log -1 --format=%s "${DANACO_COMMIT:?}" 2>/dev/null || true; }
