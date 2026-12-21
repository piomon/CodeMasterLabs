import type {Locale} from '@/types/site'

/** Only show known, localized messages. Never render a raw exception or an upstream response. */
export function formMessage(locale:Locale, code?:string, pending=false) {
  const en = locale === 'en'
  if (code==='IDEMPOTENCY_CONFLICT') return en
    ? 'A different version has already been saved. Reload the page before sending a new enquiry.'
    : 'Zapisaliśmy już inną wersję. Przed wysłaniem nowego zapytania odśwież stronę.'
  if (pending) return en
    ? 'We could not confirm delivery. Try again on this page so we can check the original submission first.'
    : 'Nie udało się potwierdzić zapisu. Ponów próbę bez odświeżania strony. Najpierw sprawdzimy poprzednie zgłoszenie.'
  if (code==='CHALLENGE' || code==='CHALLENGE_UNAVAILABLE') return en
    ? 'Verification did not finish. Check your connection and try again.'
    : 'Nie udało się ukończyć weryfikacji. Sprawdź połączenie i spróbuj ponownie.'
  if (code==='RATE_LIMIT') return en ? 'Too many attempts. Try again in 15 minutes.' : 'Zbyt wiele prób. Spróbuj za 15 minut.'
  if (code==='VALIDATION') return en ? 'Check the highlighted fields.' : 'Sprawdź zaznaczone pola.'
  if (code?.startsWith('TOKEN_')) return en ? 'Your session expired. Please submit again.' : 'Sesja wygasła. Wyślij formularz ponownie.'
  if (code==='ATTACHMENT_SIZE') return en ? 'The file must be 5 MB or smaller.' : 'Załącznik może mieć maksymalnie 5 MB.'
  if (code?.startsWith('ATTACHMENT_')) return en ? 'We could not accept this file. Remove it or choose another one.' : 'Nie możemy przyjąć tego pliku. Usuń go lub wybierz inny.'
  return en ? 'Could not send your message. Please try again.' : 'Nie udało się wysłać wiadomości. Spróbuj ponownie.'
}
