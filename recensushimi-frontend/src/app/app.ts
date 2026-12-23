import { Component, computed, effect, ElementRef, inject, viewChild } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { Auth } from './core/auth';
import { Avvisi } from './core/avvisi';
import { Percorso } from './core/percorso';
import { Sveglia } from './core/sveglia';
import { Icona, Illustrazione, NomeIcona } from './shared/icone';
import { Modale } from './shared/modale';

interface Voce {
  link: string;
  nome: string;
  icona: NomeIcona;
  attiva: (url: string) => boolean;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, Icona, Illustrazione, Modale],
  templateUrl: './app.html',
  styleUrls: ['./app.css', './shared/toast.css'],
})
export class App {
  protected readonly auth = inject(Auth);
  protected readonly avvisi = inject(Avvisi);
  protected readonly sveglia = inject(Sveglia);
  private readonly percorso = inject(Percorso);
  private readonly principale = viewChild.required<ElementRef<HTMLElement>>('principale');

  protected readonly menu: Voce[] = [
    { link: '/', nome: 'Ristoranti', icona: 'bowl', attiva: (u) => /^\/(\?|$|ristorante)/.test(u) },
    { link: '/statistiche', nome: 'Statistiche', icona: 'chart', attiva: (u) => u.startsWith('/statistiche') },
    { link: '/impostazioni', nome: 'Impostazioni', icona: 'user', attiva: (u) => u.startsWith('/impostazioni') },
  ];
  protected readonly url = this.percorso.attuale;
  protected readonly dentro = computed(() => this.auth.utente() !== null && !this.url().startsWith('/login'));
  /** Nei moduli la barra in basso lascia il posto a Salva e Annulla. */
  protected readonly inModulo = computed(() => /^\/(nuovo|modifica|visita)/.test(this.url()));

  constructor() {
    // sveglia subito il server, mentre si guarda ancora la prima schermata
    this.sveglia.pronto().catch(() => undefined);
    effect(() => {
      if (this.percorso.precedente() !== null) {
        this.url();
        this.principale().nativeElement.focus({ preventScroll: true });
      }
    });
    inject(SwUpdate).versionUpdates.subscribe((e) => {
      if (e.type === 'VERSION_READY') {
        this.avvisi.mostra("C'è una versione nuova del sito.", 'info', { nome: 'Aggiorna', esegui: () => location.reload() });
      }
    });
  }
}
