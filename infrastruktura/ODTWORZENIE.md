---
name: ekancelaria-odtworzenie
description: >-
  Procedura odtworzenia witryny e-kancelaria.app z kopii zapasowej oraz spis
  elementow konfiguracji utrzymywanych poza aplikacja. Dokument obiegu wewnetrznego.
product: Danaco Core CRS
version: v0.1.0
date: 01.09.2026
mark: Danaco Core CRS
---

# Odtworzenie e-kancelaria.app

## Co gdzie lezy

| Element | Miejsce |
|---|---|
| Aplikacja (build standalone Next.js) | danaco-web `/srv/danaco/e-kancelaria/serwis/releases/live`, dowiazanie `current` |
| Poprzednie wydanie | danaco-web `/srv/danaco/e-kancelaria/serwis/releases/prev` |
| Sekrety produkcyjne | danaco-web `/srv/danaco/e-kancelaria/serwis/.env.production` (600) |
| Zasoby serwowane przez nginx | danaco-web `/srv/danaco/e-kancelaria/infrastruktura/statyczne` |
| Konfiguracja nginx | `/etc/nginx/sites-available/e-kancelaria`, `/etc/nginx/conf.d/e-kancelaria-wspolne.conf` |
| Jednostki systemd | `e-kancelaria.service` (web), `ekancelaria-most.service` (web), `ekancelaria-silnik.service` (system) |
| Kopie zapasowe | danaco-data `/srv/danaco/kopie-ekancelaria` — codziennie 03:10, retencja 5, archiwa 600 |
| Straznik stanu | danaco-data `danaco-ekancelaria-alarm.timer` — co 30 minut |
| Kopia sprzed naprawy 01.09.2026 | danaco-web `/root/kopie/naprawa-ekancelaria-20260901` |

Zrodla aplikacji nie sa wersjonowane na serwerach — na danaco-web lezy wylacznie build. Kopia zrodel na danaco-data `/srv/danaco/wzorzec-ekancelaria` pochodzi z 15.07.2026 i jest **starsza niz produkcja**. Odtworzenie z kopii zapasowej przywraca dzialajaca witryne, ale nie daje mozliwosci zbudowania nowej wersji. Repozytorium zrodel pozostaje do zalozenia po stronie Operatora.

## Odtworzenie z archiwum

```bash
# 1. Wybor archiwum
ls -1t /srv/danaco/kopie-ekancelaria/

# 2. Rozpakowanie na danaco-web
scp /srv/danaco/kopie-ekancelaria/ekancelaria-<znacznik>.tar.gz ubuntu@10.66.0.3:/tmp/
ssh ubuntu@10.66.0.3 'sudo tar -xzf /tmp/ekancelaria-<znacznik>.tar.gz -C /'

# 3. Uprawnienia i uruchomienie
ssh ubuntu@10.66.0.3 'sudo chown -R ekancelaria:ekancelaria /srv/danaco/e-kancelaria/serwis \
  && sudo chmod 600 /srv/danaco/e-kancelaria/serwis/.env.production \
  && sudo systemctl daemon-reload \
  && sudo systemctl restart e-kancelaria nginx'

# 4. Kontrola
/srv/danaco/pakiet-ekancelaria-cli/sprawdz.sh
```

## Cofniecie do poprzedniego wydania aplikacji

```bash
ssh ubuntu@10.66.0.3 'sudo -u ekancelaria ln -sfn /srv/danaco/e-kancelaria/serwis/releases/prev /srv/danaco/e-kancelaria/serwis/current \
  && sudo systemctl restart e-kancelaria'
```

## Cofniecie zmian konfiguracji z 01.09.2026

```bash
# UWAGA (04.09.2026): kopia z 01.09 NIE ma zmian z 02–04.09 (limity limit_req, /silnik/, /przepisy burst=30,
# nagłówek Cache-Control dla HTML przez map $ekan_cc_html). Aktualny vhost i filtr fail2ban są w TYM repozytorium:
#   nginx/e-kancelaria.vhost, nginx/e-kancelaria-wspolne.conf, nginx/fail2ban-filtr-skanowanie.conf
# Kopie sprzed każdej zmiany na danaco-web: /etc/nginx/kopie/ i /etc/fail2ban/kopie/ (nigdy w sites-enabled/).
# Odtworzenie z repozytorium:
#   scp nginx/e-kancelaria.vhost ubuntu@10.66.0.3:/tmp/ && ssh ubuntu@10.66.0.3 'sudo install -m 644 /tmp/e-kancelaria.vhost /etc/nginx/sites-available/e-kancelaria && sudo nginx -t && sudo systemctl reload nginx'
ssh ubuntu@10.66.0.3 'sudo cp /root/kopie/naprawa-ekancelaria-20260901/e-kancelaria.vhost /etc/nginx/sites-available/e-kancelaria \
  && sudo cp /root/kopie/naprawa-ekancelaria-20260901/nginx.conf /etc/nginx/nginx.conf \
  && sudo nginx -t && sudo systemctl reload nginx'
```

*Danaco Core CRS v0.1.0*
*© 2025–2026 Danaco Holding Group Sp. z o.o. Wszelkie prawa zastrzeżone — [LICENSE](../LICENSE), Dariusz Naharnowicz*

## Uzupelnienie 04.09.2026

- `most/most.py` — most z oddzwonieniem (`ODDZWON_LIMIT_S`); instalowac do `/srv/danaco/e-kancelaria/serwis/most/` jako `ekancelaria:ekancelaria`, konfiguracja wg `most/konfiguracja.przyklad.env` (w tym `MOST_WORKER_SEKRET`).
- `systemd/danaco-data/*.service.d/oom.conf` — `OOMScoreAdjust=-800` dla `danaco-lex-api` i `danaco-lex-most-ekancelaria`; skopiowac do `/etc/systemd/system/` i `systemctl daemon-reload`.
- `monitoring/alarm_ekancelaria.sh` — straznik z sekcja 6 (samonaprawa deskryptorow `danaco-lex-api` przy >= 900).
- Kod Workera: lustro `/srv/danaco/repozytoria/lexai-worker.git` (odswiezane co godzine z danaco-web).
- Stan i pomiary z 04.09: `dokumentacja/prace-20260904.md`.
- Zrodla witryny: lustro `/srv/danaco/repozytoria/e-kancelaria.git` (odswiezane co godzine z danaco-web); odtworzenie: `git clone` do `/srv/danaco/e-kancelaria/aplikacja`, `npm install`, `.env.production` w drzewie (NEXT_PUBLIC_*) i budowa wg `dokumentacja/PROCEDURA-WDROZENIA.md`.
- Silnik (danaco-system): `silnik/` = stan produkcji z 03–04.09 (`serwer.py`, 5 promptow, `mcp-lex.json`, jednostka z izolacja, przyklad konfiguracji z czterema profilami). NIE w repo: tokeny profili (`/var/lib/ekancelaria-silnik/profil-*`, kopie z Huba) i wtyczka `/opt/danaco/silniki/e-kancelaria.app/wtyczka-danaco-core-crs` (104 MB; zrodlo `danaco-system:/home/ubuntu/danaco-core-crs-2.0.0.plugin`).
- To repozytorium ma lustro na danaco-web: `ubuntu@10.66.0.3:repozytoria/ekancelaria-konfiguracja.git` (push co godzine, crontab `ubuntu` na danaco-data, 23 min po pelnej). Przy utracie danaco-data: `git clone` stamtad.
