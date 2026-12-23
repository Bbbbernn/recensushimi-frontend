import { Component, input } from '@angular/core';
import { Utente } from '../core/modelli';

@Component({
  selector: 'app-avatar',
  template: '{{ utente().nome.charAt(0) }}',
  host: { '[class]': "'avatar avatar-' + utente().username + (grande() ? ' avatar-lg' : '')", 'aria-hidden': 'true' },
})
export class Avatar {
  readonly utente = input.required<Utente>();
  readonly grande = input(false);
}

@Component({
  selector: 'app-prezzo',
  template: `<span aria-hidden="true">{{ '€'.repeat(fascia()) }}</span><span class="off" aria-hidden="true">{{ '€'.repeat(4 - fascia()) }}</span>`,
  host: { class: 'price', role: 'img', '[attr.aria-label]': "'Fascia di prezzo ' + fascia() + ' su 4'" },
})
export class Prezzo {
  readonly fascia = input.required<number>();
}

/** Timbro "Opinioni divergenti": il cerchio e il rombo che si allontanano. Dentro si puo' aggiungere la distanza. */
@Component({
  selector: 'app-hanko',
  template: `
    <svg class="segno" viewBox="0 0 34 20" fill="currentColor" aria-hidden="true"><circle cx="8" cy="10" r="7" /><path d="M25 1l9 9-9 9-9-9z" /></svg>
    <span>Opinioni divergenti<ng-content /></span>
  `,
  host: { class: 'hanko' },
})
export class Hanko {}
