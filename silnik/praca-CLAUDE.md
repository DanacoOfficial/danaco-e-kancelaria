# Katalog pracy silnika e-kancelaria.app

Silnik uruchamiany jest bez narzędzi (`--tools ""`) albo z jednym dedykowanym serwerem MCP bazy prawa LEX (`--strict-mcp-config`). Katalog jest pusty celowo — nie ma tu repozytorium, akt ani danych klientów.

Zasady obowiązujące w tym katalogu:
- nie tworzyć plików roboczych;
- nie sięgać poza katalog;
- jedynym wynikiem biegu jest obiekt JSON zgodny ze schematem żądania.
