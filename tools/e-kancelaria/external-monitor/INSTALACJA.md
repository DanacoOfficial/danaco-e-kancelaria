---
name: danaco-e-kancelaria-external-monitor
description: >-
  Niezależny monitoring e-kancelaria.app z danaco-nexus: co sprawdza, jak alarmuje i jak go zainstalować
  (klucz tunelu SSH, poczta, jednostka systemd, timer co 5 minut). Dokument obiegu wewnętrznego.
product: Danaco Core CRS
version: v0.1.0
date: 07.10.2026
mark: Danaco Core CRS
---
<!-- Copyright (c) 2026 Danaco Official | Danaco Holding Group Sp. z o.o. All rights reserved. -->
<!-- Use is subject to license terms: see the LICENSE file or https://www.danaco-group.pl -->
<!-- https://github.com/DanacoOfficial | support@danaco-group.pl -->

# Monitoring zewnętrzny e-kancelaria.app (danaco-nexus)

## 1. Cel i zakres

Monitor `danaco-e-kancelaria-monitor` działa na danaco-server, więc nie zgłosi awarii samego serwera. Ten monitoring liczy się na
danaco-nexus, w innej sieci i z własnym serwerem pocztowym, więc alarm dochodzi także wtedy, gdy danaco-server nie żyje.

| Kontrola | Adres | Warunek poprawności |
|---|---|---|
| strona główna | `https://e-kancelaria.app/` | HTTP 200 i treść HTML, odpowiedź w 20 s |
| api zdrowia witryny | `https://e-kancelaria.app/api/health` | HTTP 200 i `"status":"ok"` |
| Worker | `https://api.e-kancelaria.app/health` | HTTP 200, `"status":"ok"`, `"db":true` |
| tunel SSH | `127.0.0.1:<port lokalny>` → danaco-server | tunel powstaje w 25 s; klucz i klucz hosta są poprawne |
| generator PDF | `127.0.0.1:3500/stan` przez tunel | HTTP 200, `ok`, `sekret_ustawiony` |
| engine analiz | `127.0.0.1:8792/stan` przez tunel | HTTP 200, `ok` i plugin Danaco Core CRS widoczna |

Gdy tunel nie powstaje, zgłaszana jest tylko usterka „tunel SSH do danaco-server”; kontrole generatora i engine są wtedy
pominięte, a ich stan nie zmienia się.

## 2. Alarmowanie

- Przebieg co 5 minut (`danaco-e-kancelaria-external-monitor.timer`). Alarm po **dwóch kolejnych** porażkach tej samej kontroli
  (`MONITOR_PROG_PORAZEK`), więc pojedyncze potknięcie sieci nie budzi nikogo.
- Jedna wiadomość zbiorcza na przebieg, adresat `dnaharnowicz@danaco-group.pl` (jak monitor). Temat `[ALARM] …`.
- Tłumienie powtórzeń: ta sama usterka przypomina się najwyżej co 6 godzin (`MONITOR_PRZYPOMNIENIE_S`), a po naprawie
  przychodzi jedna wiadomość `[OK] … usterki odnowione` z czasem trwania.
- Poczta idzie przez serwer pocztowy nexusa (`mail.danaco-nexus.pl:465`, konto `noreply@danaco-nexus.pl`, hasło z pliku roota).
  Nieudana wysyłka kończy bieg kodem 1 (`OnFailure=danaco-notify@…` zapisuje to w dzienniku), a alarm wraca w następnym
  przebiegu, bo flaga „zaalarmowano” zapisuje się dopiero po udanej wysyłce.
- Stan: `/var/lib/ekancelaria-monitor/stan.json`, znacznik żywotności `ostatni-bieg`.

## 3. Instalacja (konto admin z sudo)

Zasady: nic z tego nie zmienia danaco-server poza jednym wierszem w `~/.ssh/authorized_keys` konta admin; nowe konto ani
konfiguracja `sshd` nie są potrzebne. Klucz tunelu może wyłącznie otwierać dwa porty lokalne usług i tylko z adresu nexusa.

**Krok 1. Katalog i klucz tunelu (danaco-nexus).**

```bash
sudo install -d -m 0700 /etc/danaco/secrets/monitor-ekancelaria
sudo ssh-keygen -q -t ed25519 -N '' -C 'ekancelaria-monitor@danaco-nexus' -f /etc/danaco/secrets/servers/nexus-monitor-ekancelaria
sudo cat /etc/danaco/secrets/servers/nexus-monitor-ekancelaria.pub     # klucz PUBLICZNY, potrzebny w kroku 2
```

**Krok 2. Zawężony klucz na danaco-server (konto admin).** Do `~/.ssh/authorized_keys` dopisać jeden wiersz; w miejsce
`<KLUCZ_PUBLICZNY>` wkleić wiersz z kroku 1 (`ssh-ed25519 AAAA… ekancelaria-monitor@danaco-nexus`):

```
from="5.39.69.152",restrict,port-forwarding,permitopen="127.0.0.1:3500",permitopen="127.0.0.1:8792",command="/usr/sbin/nologin" <KLUCZ_PUBLICZNY>
```

`restrict` wyłącza powłokę i wszystkie inne możliwości, `port-forwarding` z dwoma `permitopen` zostawia tylko przekierowanie
na generator PDF i engine analiz, `from` ogranicza źródło do nexusa.

**Krok 3. Zaufany klucz hosta danaco-server (danaco-nexus).**

```bash
ssh-keyscan -t ed25519 193.70.46.37 2>/dev/null | sudo tee /etc/danaco/secrets/monitor-ekancelaria/znane-hosty >/dev/null
ssh-keygen -lf /etc/danaco/secrets/monitor-ekancelaria/znane-hosty                      # odcisk z nexusa
ssh danaco-server 'ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub'            # odcisk z danaco-server: muszą być zgodne
```

**Krok 4. Hasło konta pocztowego (danaco-nexus), bez wypisywania na ekran.** To samo konto, które opisuje
`POWIADOMIENIA.md` Nexusa (krok 2):

```bash
sudo sh -c 'umask 077; python3 -c "import json,sys; print(json.load(open(sys.argv[1]))[\"password\"])" \
  /danaco-server/danaco-projects/danaco-nexus-1.0/nexus/produkcja/konfiguracja/poczta-systemowa.json \
  > /etc/danaco/secrets/monitor-ekancelaria/smtp-haslo'
```

**Krok 5. Pliki (danaco-nexus).** Pliki leżą w repozytorium na danaco-server, w katalogu `R`.

```bash
R=/danaco-server/danaco-projects/danaco-e-kancelaria/repository/tools/e-kancelaria/external-monitor
T=$(mktemp -d) && scp -r "danaco-server:$R/." "$T/" && cd "$T"
sudo install -m 0755 -o root -g root external_monitor.py /usr/local/sbin/danaco-e-kancelaria-external-monitor.py
sudo install -m 0644 -o root -g root danaco-e-kancelaria-external-monitor.service danaco-e-kancelaria-external-monitor.timer /etc/systemd/system/
sudo install -m 0644 -o root -g root konfiguracja.przyklad.env /etc/danaco/secrets/monitor-ekancelaria/monitor.env
sudo systemctl daemon-reload
```

`monitor.env` ma wartości gotowe do użycia (adres danaco-server `193.70.46.37`, konto `admin`, poczta nexusa, odbiorca).

**Krok 6. Sprawdzenie przed włączeniem (danaco-nexus).**

```bash
# a) Bieg próbny na prawdziwej usłudze: kontrole bez poczty i bez zapisu stanu; oczekiwane sześć wierszy „ok”.
sudo systemd-run --quiet --pipe --wait --collect -p DynamicUser=yes \
  -p LoadCredential=ssh-klucz:/etc/danaco/secrets/servers/nexus-monitor-ekancelaria \
  -p LoadCredential=znane-hosty:/etc/danaco/secrets/monitor-ekancelaria/znane-hosty \
  -p EnvironmentFile=/etc/danaco/secrets/monitor-ekancelaria/monitor.env \
  /usr/bin/python3 /usr/local/sbin/danaco-e-kancelaria-external-monitor.py --test-run

# b) Wiadomość próbna: musi dojść do dnaharnowicz@danaco-group.pl.
sudo systemd-run --quiet --pipe --wait --collect -p DynamicUser=yes \
  -p LoadCredential=smtp-haslo:/etc/danaco/secrets/monitor-ekancelaria/smtp-haslo \
  -p EnvironmentFile=/etc/danaco/secrets/monitor-ekancelaria/monitor.env \
  /usr/bin/python3 /usr/local/sbin/danaco-e-kancelaria-external-monitor.py --test-mail

# c) Próba alarmu bez dotykania produkcji: zły adres strony, osobny stan, próg jednej porażki.
sudo systemd-run --quiet --pipe --wait --collect -p DynamicUser=yes -p StateDirectory=ekancelaria-monitor-proba \
  -p LoadCredential=ssh-klucz:/etc/danaco/secrets/servers/nexus-monitor-ekancelaria \
  -p LoadCredential=znane-hosty:/etc/danaco/secrets/monitor-ekancelaria/znane-hosty \
  -p LoadCredential=smtp-haslo:/etc/danaco/secrets/monitor-ekancelaria/smtp-haslo \
  -p EnvironmentFile=/etc/danaco/secrets/monitor-ekancelaria/monitor.env \
  -p Environment=MONITOR_STAN=/var/lib/ekancelaria-monitor-proba -p Environment=MONITOR_PROG_PORAZEK=1 \
  -p Environment=MONITOR_ADRES_STRONY=https://e-kancelaria.app/nie-ma-takiej-strony \
  /usr/bin/python3 /usr/local/sbin/danaco-e-kancelaria-external-monitor.py
# Oczekiwane: wiadomość „[ALARM] … 1 problem(y)”. To samo polecenie drugi raz: cisza (tłumienie).
# To samo polecenie bez wiersza z MONITOR_ADRES_STRONY: wiadomość „[OK] … usterki odnowione”. Potem sprzątanie:
sudo rm -rf /var/lib/private/ekancelaria-monitor-proba /var/lib/ekancelaria-monitor-proba
```

Jeżeli a) pokazuje „tunel SSH … Permission denied”, sprawdź krok 2 (wiersz w `authorized_keys`, adres `from`) i krok 3;
jeżeli b) kończy się błędem uwierzytelnienia, sprawdź krok 4. Jeżeli wiadomość próbna nie dochodzi, a bieg kończy się
sukcesem, sprawdź kolejkę i dziennik serwera pocztowego nexusa (`journalctl -u danaco-poczta`).

**Krok 7. Włączenie.**

```bash
sudo systemctl enable --now danaco-e-kancelaria-external-monitor.timer
systemctl list-timers danaco-e-kancelaria-external-monitor.timer
journalctl -u danaco-e-kancelaria-external-monitor -n 20 --no-pager     # po pierwszym przebiegu: sześć kontroli „ok”
```

## 4. Eksploatacja

- Dziennik: `journalctl -u danaco-e-kancelaria-external-monitor`; każdy przebieg wypisuje wynik wszystkich kontroli.
- Stan i znacznik żywotności: `sudo cat /var/lib/private/ekancelaria-monitor/{stan.json,ostatni-bieg}`.
- Zmiana progu, odbiorcy albo adresów: `/etc/danaco/secrets/monitor-ekancelaria/monitor.env`, bez restartu (czytany przy każdym przebiegu).
- Aktualizacja skryptu: ponowne `install` z kroku 5; stan zostaje.

## 5. Cofnięcie

```bash
sudo systemctl disable --now danaco-e-kancelaria-external-monitor.timer
sudo rm /etc/systemd/system/danaco-e-kancelaria-external-monitor.{service,timer} /usr/local/sbin/danaco-e-kancelaria-external-monitor.py
sudo rm -rf /etc/danaco/secrets/monitor-ekancelaria /etc/danaco/secrets/servers/nexus-monitor-ekancelaria{,.pub} /var/lib/private/ekancelaria-monitor /var/lib/ekancelaria-monitor
sudo systemctl daemon-reload
```

Na danaco-server usunąć z `~/.ssh/authorized_keys` wiersz z komentarzem `ekancelaria-monitor@danaco-nexus`.

## 6. Ograniczenia

1. Przy awarii samego nexusa albo jego poczty alarmu zewnętrznego nie będzie; zostaje monitor wewnętrzny na danaco-server
   (`danaco-e-kancelaria-monitor.timer`). Żywotność monitoringu widać w `ostatni-bieg` i w `list-timers`.
2. Monitoring sprawdza dostępność usług, nie jakość wyników; jakość, kolejkę analiz, poczty klientów i sprawy w D1 pilnuje
   monitor wewnętrzny.

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — Dariusz Naharnowicz*
