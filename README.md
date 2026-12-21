# CodeMasterLabs

Dwujęzyczna witryna software house’u w Next.js i Payload CMS. Na stronie głównej działają trzy niezależne warstwy animacji. Węzeł i typografia korzystają z Canvas 2D. Sekcja realizacji ładuje Three.js dopiero w pobliżu widoku. Każda prezentacja jest stroną HTML z osobnym adresem, własnymi interakcjami i wersją mobilną.

- [Pierwsze uruchomienie i testy lokalne](START-LOKALNIE.md)
- [Aktualizacja istniejącej instalacji na VPS](docs/UPGRADE-STUDIO.md)
- [Źródła materiałów graficznych](ASSET-PROVENANCE.md)

## Co i gdzie edytować

| Obszar | Pliki lub ustawienia |
| --- | --- |
| Nawigacja, stopka i dane firmy | Globale w panelu `/admin`, komponenty `SiteHeader` i `SiteFooter` |
| Tekst otwierający | Ustawienia strony w CMS. Funkcja `src/lib/studio-copy.ts` rozpoznaje poprzednie teksty startowe, zachowuje zmienione pola i nie zapisuje ich do bazy. |
| Układ i ruch | `src/app/(frontend)/frontend.css`, `src/components/homepage.css`, `src/components/animation` |
| Realizacje na urządzeniach | `src/components/portfolio` oraz `src/app/(showcase)` |
| Usługi, realizacje, artykuły | Kolekcje Payload, `src/components/pages` i `src/components/services` |
| Kontakt i brief | `ContactForm`, `RobotChat`, `src/lib/reliable-submission.ts` i `src/app/api` |

## Podgląd projektów

| Adres PL | Interakcja |
| --- | --- |
| `/showcase/pl/atelier` | Wybór projektu architektonicznego i galeria |
| `/showcase/pl/maison` | Oglądanie pokoi i planowanie pobytu |
| `/showcase/pl/velo` | Konfigurator roweru |
| `/showcase/pl/nora` | Wybór produktów na zdjęciu i dobór pielęgnacji |
| `/showcase/pl/ember` | Karta dań i plan wizyty |
| `/showcase/pl/aura` | Kierunki podróży i zapis planu |

Zamiana `pl` na `en` otwiera wersję angielską. Dodanie `?embed=1` wyświetla zawartość wewnątrz urządzenia. Projekty koncepcyjne używają lokalnych danych. Wybór pokoju, produktu lub terminu nie tworzy rzeczywistej rezerwacji ani zamówienia.

Obszar strony w przeglądarce laptopa ma 1440 × 840 px, a w telefonie 390 × 761 px. Geometria 3D i ramki CSS korzystają z tych samych powierzchni. Do 700 px włącznie przełącznik pozwala wybrać urządzenie. Przy szerokości do 1100 px, na ekranach dotykowych z niedokładnym wskaźnikiem lub przy niedostępnym WebGL działają lekkie ramki CSS. Ręczny wybór zatrzymuje automatyczną rotację. Escape oddaje klawiaturę stronie po aktywacji podglądu.

## Weryfikacja zmian

W czystej kopii po instalacji zależności wykonaj poniższe kontrole.

```bash
npm run verify:static
npm run lint
npm run typecheck
npm run audit:deps
python3 -m unittest discover -s tests/vps -v
python3 scripts/secret-scan.py
```

Testy w `tests/e2e/studio.spec.ts` mierzą rozmiary stron i położenie ramek, sprawdzają zmianę urządzeń oraz pauzę. Testy `showcase.spec.ts` obejmują WebGL, nawigację, pełne demonstracje i obsługę bez JavaScriptu. Testy zapisu wymagają oddzielnej bazy, testowych kluczy Turnstile, połączenia z usługą i dostępnego skanera ClamAV.

Raporty historyczne w `docs` i `reports` opisują wskazane w nich rewizje. Dla wdrożenia liczą się raporty aktualnego commita i obrazów zbudowanych na serwerze. Nie uruchamiaj testów modyfikujących zawartość CMS na produkcyjnej bazie.
