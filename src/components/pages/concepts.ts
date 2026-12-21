import {projects as samples} from '@/lib/defaults'
import type {Locale, Project} from '@/types/site'

type Topics = Record<Locale, [string, string][]>
const workspace: Topics = {
  pl: [
    ['Zespół w terenie', 'Monter kończy pracę u klienta. Potrzebuje odpowiedzi na jedno pytanie. Czy biuro dostało już protokół i zdjęcia?'],
    ['Dwa widoki zlecenia', 'W biurze liczy się przegląd wszystkich otwartych spraw. W terenie potrzebny jest krótki widok najbliższego zadania z adresem i dokumentami.'],
    ['Identyfikator sprawy', 'Każda wiadomość, wersja protokołu i decyzja powinna wskazywać to samo zlecenie. Wyszukiwanie po numerze zastępuje zgadywanie nazwy pliku.'],
    ['Właściciel zadania', 'Przy przekazaniu sprawy zapisujemy osobę odpowiedzialną i kolejny krok. Sprawa bez właściciela trafia na listę wymagającą uwagi.'],
    ['Stany pracy', 'W demonstracji można dodać zadanie i zmieniać jego stan. W docelowym systemie przejście do odbioru może wymagać załączonego protokołu.'],
    ['Kolejka wyjątków', 'Najpierw pokazujemy brakujące dokumenty i spóźnione odbiory. Zakończone zlecenia pozostają dostępne po zmianie filtra.'],
    ['Uprawnienia', 'Monter powinien widzieć przydzielone prace. Kierownik odpowiada za cały zespół. Wdrożenie wymaga sprawdzania dostępu do każdego zlecenia po stronie serwera.'],
    ['Zmiany równoległe', 'Jeżeli dwie osoby edytują protokół, warto porównać wersje przed zapisem. Druga osoba może wtedy zachować swoje zmiany i uwzględnić poprawkę kolegi.'],
    ['Praca bez zasięgu', 'Przy słabym połączeniu aplikacja powinna odróżniać lokalny szkic od potwierdzenia odbioru przez biuro. Dopiero odpowiedź serwera kończy wysyłkę.'],
    ['Test przekazania', 'Do sprawdzenia jest pełna droga protokołu od telefonu montera do akceptacji kierownika, również po utracie połączenia w trakcie wysyłki.'],
    ['Co mierzyć', 'W pilotażu można mierzyć czas od wykonania pracy do odbioru i liczbę spraw wracających z powodu braków w dokumentacji.'],
    ['Pierwszy etap', 'Wybierz jeden typ zlecenia i trzy przykłady zanonimizowanych protokołów. Pozwolą ustalić wymagane pola, role i wyjątki na rzeczywistym procesie.'],
  ],
  en: [
    ['A field team', 'An installer finishes a visit. One question remains. Has the office received the report and the photos?'],
    ['Two views of one job', 'The office needs an overview of open jobs. The installer needs the next task, its address and the relevant documents.'],
    ['A shared reference', 'Every message, report version and decision should point to the same job. A single reference makes files easy to find.'],
    ['Task ownership', 'At handover, record the owner and the next step. Work without an owner goes into a separate queue for review.'],
    ['Work states', 'The demo lets you add tasks and change their status. A production workflow could require a report before review.'],
    ['Exception queue', 'Missing documents and overdue sign-offs come first. The filter keeps completed jobs accessible.'],
    ['Access control', 'Installers need their assigned jobs. Managers need team visibility. Every request for a job must be checked on the server.'],
    ['Concurrent edits', 'When two people edit one report, comparing versions before saving lets the second person incorporate a colleague’s changes.'],
    ['Weak connections', 'The interface should distinguish a local draft from a confirmed delivery. A server acknowledgement completes the transfer.'],
    ['Handover test', 'Follow the report from the installer’s phone to manager approval, including a connection failure during upload.'],
    ['What to measure', 'A pilot can track time to sign-off and cases returned for missing documents.'],
    ['First step', 'Choose one type of job and three anonymised reports to help define fields, responsibilities and exceptions.'],
  ],
}
const commerce: Topics = {
  pl: [
    ['Sprzedaż i magazyn', 'Klient zamawia ostatnią sztukę notesu. W tej samej chwili inna osoba dodaje ją do koszyka. Kiedy produkt powinien zniknąć z oferty?'],
    ['Karta produktu', 'Na małym ekranie przed zakupem widać cenę, wariant i dostępność. Szczegóły wysyłki można rozwinąć bez opuszczania karty produktu.'],
    ['Koszyk', 'W demo zmień liczbę produktów i sprawdź, jak zmienia się suma. Liczba sztuk jest ograniczona przykładowym stanem magazynowym.'],
    ['Kwoty', 'Wartości w obliczeniach reprezentujemy w groszach. Zasady rozliczania rabatów i dostawy uzgadniamy z księgowością przed integracją.'],
    ['Rezerwacja', 'Właściwy sklep powinien ponownie sprawdzić dostępność przy złożeniu zamówienia. Dwie osoby nie mogą skutecznie zarezerwować ostatniej sztuki.'],
    ['Płatność', 'Powrót z bramki wyświetla etap rozliczenia. W produkcji status płatności potwierdza weryfikowane powiadomienie operatora. Demo nie pobiera pieniędzy.'],
    ['Powtórne kliknięcie', 'Każde złożenie zamówienia wymaga unikalnego identyfikatora. Ponowienie tego samego żądania po przerwie w sieci powinno zwrócić istniejący numer.'],
    ['Kompletacja', 'Magazyn dostaje listę pozycji i ilości. Oznaczenie zamówienia jako wysłanego zamyka ten krok w demonstracji.'],
    ['Zwrot', 'Przyjęcie przesyłki zwrotnej, ocena towaru i oddanie pieniędzy to trzy osobne zdarzenia. Każde może wymagać innej osoby.'],
    ['Test skrajny', 'Sprawdzamy dwa koszyki konkurujące o jedną sztukę, przerwę po płatności i powtórne powiadomienie od operatora.'],
    ['Co mierzyć', 'W pilotażu warto śledzić porzucone koszyki, różnice magazynowe i czas od zapłaty do przygotowania paczki.'],
    ['Pierwsza integracja', 'Zaczynamy od mapowania kodów produktów na identyfikatory w magazynie. To pozwala ustalić, który system decyduje o dostępności.'],
  ],
  en: [
    ['Sales and inventory', 'One customer buys the last notebook while another adds it to the cart. When should the store mark the item as unavailable?'],
    ['Product page', 'Price, variant and availability come first on mobile. Shipping details can open within the same view.'],
    ['Cart', 'Try changing quantities in the demo and check how the total responds. The sample inventory limits the quantity you can order.'],
    ['Money', 'We calculate in minor currency units. Discount and shipping rules need accounting input before integration.'],
    ['Reservation', 'A real store should check stock again at checkout. Only one person can reserve the last item.'],
    ['Payment', 'The return page shows payment progress. A verified provider notification would confirm the payment in production. The demo charges nothing.'],
    ['Repeated clicks', 'Each order submission needs a unique identifier. A retry after a network interruption should return the existing order number.'],
    ['Fulfilment', 'The warehouse receives products and quantities. Marking the order as shipped completes this step in the demo.'],
    ['Returns', 'Receiving the parcel, inspecting the product and issuing a refund are separate events that can involve different people.'],
    ['Edge cases', 'Test two competing orders, a disconnection after payment and a duplicate notification from the payment provider.'],
    ['What to measure', 'A pilot can track cart abandonment, stock discrepancies and time from payment to packing.'],
    ['First integration', 'Map product codes to warehouse identifiers and agree which system owns availability.'],
  ],
}
const approval: Topics = {
  pl: [
    ['Faktura do sprawdzenia', 'Kwota na fakturze za wyposażenie biura różni się od kwoty na zamówieniu. Do kogo trafi sprawa i kto może ją zamknąć?'],
    ['Dokument źródłowy', 'Przy imporcie trzeba zachować dokument i jego pochodzenie. Osoba podejmująca decyzję musi móc wrócić do oryginału.'],
    ['Odczyt danych', 'Numer zamówienia, kontrahent, waluta i kwota tworzą zestaw do porównania. Niepewny odczyt powinien trafić do ręcznej weryfikacji.'],
    ['Reguły porównania', 'Najpierw sprawdzamy, czy dokument dotyczy właściwego zamówienia. Dopiero później porównujemy pozycje i kwoty według uzgodnionych reguł.'],
    ['Rola modelu', 'Model może streścić rozbieżność i przygotować szkic odpowiedzi. Sprawdzenie kwoty oraz praw dostępu należy do logiki aplikacji.'],
    ['Widok decyzji', 'Na jednym ekranie pokazujemy powód zatrzymania, źródło danych i proponowany krok. Osoba decydująca widzi jego skutki przed zatwierdzeniem.'],
    ['Zakres zgody', 'W przykładzie akceptujesz przekazanie faktury do działu zakupów. Decyzja nie uruchamia przelewu.'],
    ['Odrzucenie', 'W demonstracji można odrzucić propozycję. W docelowym procesie warto ustalić, kto dostanie uzasadnienie i czy przygotuje nową wersję.'],
    ['Historia', 'W systemie produkcyjnym decyzję łączymy z osobą, czasem i wersją dokumentu. Zmieniona faktura wymaga ponownego sprawdzenia.'],
    ['Granice prezentacji', 'Demo korzysta z przygotowanych przykładów i działa w przeglądarce. Nie odczytuje prywatnej poczty i nie przesyła dokumentów do modelu.'],
    ['Co mierzyć', 'Przed pilotażem warto określić dopuszczalny poziom błędów odczytu i sprawdzać, które typy dokumentów najczęściej wymagają korekty.'],
    ['Pierwsza próba', 'Przygotuj zanonimizowane przykłady zgodnej faktury, duplikatu i dokumentu z błędną kwotą. Dla każdego ustalimy właściwą ścieżkę decyzji.'],
  ],
  en: [
    ['An invoice for review', 'A supplier’s invoice differs from the purchase order. Who receives the case and who can close it?'],
    ['Source document', 'Preserve the document and its origin during import. The reviewer must be able to check the original.'],
    ['Data extraction', 'The order reference, supplier, currency and amount form the comparison set. Uncertain readings should go to a person for review.'],
    ['Comparison rules', 'Check that the invoice belongs to the correct order before comparing line items and amounts against the agreed rules.'],
    ['Model role', 'A model can summarise the issue and draft a reply. Application logic checks the amounts and access rights.'],
    ['Decision screen', 'Show the reason for the hold, source data and proposed next step together. The reviewer sees what approval would do.'],
    ['Scope of approval', 'In the example, approval sends the invoice for a purchasing review. It does not initiate a payment.'],
    ['Rejection', 'You can reject a proposal in the demo. An implementation needs an owner for the feedback and a policy for revisions.'],
    ['History', 'Link a production decision to its reviewer, timestamp and document version. An updated invoice needs another review.'],
    ['Demo boundaries', 'Prepared examples run in your browser. The demo has no access to private mail and sends no documents to a model.'],
    ['What to measure', 'Before a pilot, define an acceptable error rate and track the document types that most often require a correction.'],
    ['First trial', 'Gather anonymised examples of a matching invoice, a duplicate and one with an incorrect amount. Map the expected decision for each.'],
  ],
}

const topics: Record<string, Topics> = {
  'jeden-panel-cala-firma': workspace,
  'commerce-mobile-first': commerce,
  'dokumenty-i-automatyzacja': approval,
}

/** Existing installations share placeholder chapters. Never replace custom editorial copy. */
export function projectSections(project: Project, locale: Locale) {
  const chapters = project.sections ?? []
  if (!project.concept) return chapters
  const seed = samples[locale].find(p => p.slug === project.slug)
  if (!seed || seed.title !== project.title || seed.summary !== project.summary ||
    seed.category !== project.category || seed.visualStyle !== project.visualStyle ||
    chapters.length !== seed.sections?.length ||
    chapters.some(({heading, body}, i) => heading !== seed.sections?.[i].heading || body !== seed.sections[i].body)) return chapters
  return topics[project.slug]?.[locale].map(([heading, body]) => ({heading, body})) ?? chapters
}
