# Aktualizacja witryny CodeMasterLabs na VPS

Procedura dotyczy działającej instalacji utworzonej przez `vps/manage.py` dla domeny `codemasterlabs.pl`. Obraz wymaga Linuksa x86_64. Na serwerze muszą być Git, Python 3.10+, systemd, curl, Docker Compose i działająca usługa z ClamAV. Skrypt sprawdza istniejące pliki w `/etc/codemaster`, źródła w `/opt/codemaster/releases`, wolumeny w `/var/lib/codemaster`, obrazy, historię migracji SQLite i lokalny vhost HTTPS. Brak zgodności kończy procedurę przed przełączeniem. Osobnej procedury wymagają instalacje z innym układem Compose lub zmiany schematu.

Zapewnij co najmniej 12 GiB wolnego miejsca w katalogu Dockera oraz miejsce na spójną kopię bazy i plików, jej rozpakowanie i raporty. Budowanie i testy odbywają się przy aktywnej witrynie. Zaplanuj przerwę na czas kopii SQLite, mediów i prywatnych załączników oraz drugą przy wymianie skanera i aplikacji. Podczas rozruchu ClamAV załączniki mogą być niedostępne. Czas kopiowania zależy od wielkości plików. Skrypt korzysta z istniejącej konfiguracji Restic, jeśli została skonfigurowana. Nie usuwa starszych kopii.

## Uruchomienie

Wstaw pełne 40 znaków SHA wybranego commita z `piomon/CodeMasterLabs` i wykonaj poniższy blok w powłoce Bash na docelowym serwerze. Usługa systemd działa również po zerwaniu połączenia SSH.

```bash
sudo bash <<'CML'
set -Eeuo pipefail
set +x
umask 077
SHA=TU_WSTAW_PELNY_SHA
[[ $SHA =~ ^[0-9a-f]{40}$ ]] || { echo 'STOP Podaj pełne SHA'; exit 2; }
[[ $(uname -m) == x86_64 ]] || { echo 'STOP Obraz wymaga x86_64'; exit 2; }
[[ -s /etc/codemaster/state.json && -d /var/lib/codemaster-evidence ]] || { echo 'STOP Brak instalacji CodeMaster'; exit 2; }
D=$(mktemp -d /var/tmp/cml.XXXXXXXX)
U=codemaster-web-${SHA:0:8}-$(date +%s)
L=/var/lib/codemaster-evidence/$U.log
export GIT_TERMINAL_PROMPT=0
git init -q "$D"
git -C "$D" fetch -q --no-tags --depth=1 https://github.com/piomon/CodeMasterLabs.git "$SHA"
git -C "$D" checkout -q --detach FETCH_HEAD
[[ $(git -C "$D" rev-parse HEAD) == "$SHA" ]]
echo "LOG=$L"
: > "$L"
systemd-run --quiet --collect --wait --unit="$U" -p "StandardOutput=append:$L" -p StandardError=inherit /usr/bin/python3 -Bu "$D/vps/upgrade.py" "$SHA" &
P=$!
tail -n+1 -f --pid="$P" "$L"
wait "$P"
rm -rf -- "$D"
CML
```

Po ponownym zalogowaniu odczytasz postęp ostatniej aktualizacji poleceniem

```bash
sudo bash -ec 'cd /var/lib/codemaster-evidence && tail -n 40 "$(ls -t codemaster-web-*.log | head -1)"'
```

## Weryfikacja i powrót do poprzedniego obrazu

1. Skrypt sprawdza czysty katalog Git, weryfikuje tożsamość bieżącego obrazu i mierzy, czy serwis jest publiczny, czy chroniony hasłem.
2. Buduje nowe obrazy aplikacji i narzędzi z przypiętego pliku zależności. Uruchamia audyt npm, testy, kontrolę typów, build, SBOM i skan Trivy. Buduje i skanuje również nowy obraz ClamAV.
3. Uruchamia Playwright względem nowego obrazu z osobną bazą i syntetycznym kontem. Tylko ta jednorazowa baza otrzymuje migracje i dane testowe.
4. Przed przełączeniem tworzy kopię aktualnej bazy oraz plików i sprawdza sumę, integralność SQLite i najważniejsze trasy nowego obrazu na odtworzonej kopii. Dla publicznej witryny uruchamia też kontrolę konfiguracji i kompletności wpisów CMS na kopii.
5. Przełącza ClamAV i aplikację, zachowując wolumen sygnatur, Nginx, domenę, tryb dostępu, dane, konta, pliki środowiska produkcji i harmonogramy systemd. Weryfikuje obrazy, treść HTTP oraz HTTPS z lokalnym adresem i prawidłową nazwą domeny. Test zewnętrznego DNS pozostaje poza zakresem lokalnej próby.
6. Gdy kontrola po przełączeniu wykaże problem, skrypt ponownie uruchamia poprzednie obrazy aplikacji i skanera z dotychczasową konfiguracją. Zachowuje bieżącą bazę, również zgłoszenia zapisane podczas testu. Po gwałtownym przerwaniu operacji plik `/etc/codemaster/upgrade.pending.json` pozwala wznowić powrót przy następnym uruchomieniu BOX-u.

| Wynik | Znaczenie |
| --- | --- |
| `UPGRADE_PASS` | Nowy obraz działa. Wiersz zawiera SHA, tryb dostępu i ID obrazu. |
| `ALREADY_ACTIVE` | To wydanie już działa i przeszło ponowną kontrolę. |
| `UPGRADE_STOP` | Sprawdź etap i chroniony log w katalogu podanym przez skrypt. |
| `ROLLBACK_PASS` | Poprzedni obraz ponownie działa. |
| `ROLLBACK_PENDING` | Powrót wymaga dokończenia. Zachowaj plik stanu, obrazy, bazę i kopie. |

Katalog `/var/lib/codemaster-evidence/upgrade-*` zawiera chronione raporty z danego przebiegu, w tym `run.log`. Nie udostępniaj całego pliku bez sprawdzenia, czy zawiera dane prywatne. Zewnętrzną dostępność domeny, odbiór poczty i alertów sprawdza się osobno. Tryb `private-preview` zachowuje dotychczasową ochronę hasłem. Pierwszą publikację obsługuje istniejąca komenda `publish`.
