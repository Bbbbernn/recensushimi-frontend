import { inject, Injectable, signal } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';

/** Pagina attuale e precedente: serve per tornare indietro senza lasciare doppioni nella cronologia. */
@Injectable({ providedIn: 'root' })
export class Percorso {
  readonly attuale = signal('');
  readonly precedente = signal<string | null>(null);

  constructor() {
    inject(Router).events.subscribe((e) => {
      if (e instanceof NavigationEnd && e.urlAfterRedirects !== this.attuale()) {
        this.precedente.set(this.attuale() || null);
        this.attuale.set(e.urlAfterRedirects);
      }
    });
  }
}
