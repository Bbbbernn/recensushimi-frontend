import { Component, computed, effect, ElementRef, inject, input, numberAttribute, signal, untracked, viewChild } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Api, messaggioErrore } from '../../core/api';
import { Archivio } from '../../core/archivio';
import { Auth } from '../../core/auth';
import { Avvisi } from '../../core/avvisi';
import { StatoVista } from '../../core/filtri';
import { F } from '../../core/formati';
import { recensioneDi, Ristorante, UTENTI } from '../../core/modelli';
import { Confronto } from '../../shared/confronto';
import { FotoImg } from '../../shared/foto-img';
import { Icona, Illustrazione } from '../../shared/icone';
import { Lightbox } from '../../shared/lightbox';
import { Avatar, Hanko, Prezzo } from '../../shared/piccoli';
import { StatoVuoto } from '../../shared/stato-vuoto';
import { Stelle } from '../../shared/stelle';

@Component({
  selector: 'app-dettaglio',
  imports: [RouterLink, Avatar, Confronto, FotoImg, Hanko, Icona, Illustrazione, Lightbox, Prezzo, StatoVuoto, Stelle],
  templateUrl: './dettaglio.html',
  styleUrl: './dettaglio.css',
  host: { class: 'page-enter' },
})
export class Dettaglio {
  readonly id = input.required({ transform: numberAttribute });
  private readonly api = inject(Api);
  private readonly archivio = inject(Archivio);
  private readonly avvisi = inject(Avvisi);
  private readonly router = inject(Router);
  private readonly stato = inject(StatoVista);
  private readonly titolo = inject(Title);
  protected readonly io = inject(Auth).io;
  protected readonly F = F;

  private readonly scaricato = signal<Ristorante | null>(null);
  protected readonly ristorante = computed(() => this.archivio.trova(this.id()) ?? this.scaricato());
  protected readonly errore = signal('');
  protected readonly pagina = signal(0);
  protected readonly aperta = signal<number | null>(null);
  private readonly galleria = viewChild<ElementRef<HTMLElement>>('galleria');

  protected readonly recensioni = computed(() => {
    const r = this.ristorante();
    return r ? UTENTI.map((utente) => ({ utente, recensione: recensioneDi(r, utente.username) })) : [];
  });
  protected readonly piatti = computed(() =>
    [...(this.ristorante()?.piatti ?? [])].sort((a, b) => Number(b.consigliato) - Number(a.consigliato)),
  );
  protected readonly mappa = computed(() => {
    const r = this.ristorante();
    const luogo = [r?.nome, r?.indirizzo, r?.citta].filter(Boolean).join(', ');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(luogo)}`;
  });

  constructor() {
    // si vede subito la copia in memoria, intanto arriva quella aggiornata (magari l'altro ha appena scritto)
    effect(() => {
      const id = this.id();
      untracked(() => void this.carica(id));
    });
    effect(() => {
      const r = this.ristorante();
      if (r) this.titolo.setTitle(`${r.nome} · Recensushimi`);
    });
  }

  private async carica(id: number): Promise<void> {
    this.errore.set('');
    try {
      const r = await this.api.ristorante(id);
      if (id !== this.id()) return;
      this.scaricato.set(r);
      this.archivio.metti(r);
    } catch (e) {
      if (e instanceof HttpErrorResponse && e.status === 404) {
        this.archivio.togli(id);
        this.scaricato.set(null);
      }
      this.errore.set(messaggioErrore(e));
    }
  }

  protected scorso(): void {
    const g = this.galleria()!.nativeElement;
    this.pagina.set(Math.round(g.scrollLeft / Math.max(1, g.clientWidth)));
  }
  protected sfoglia(verso: number): void {
    const g = this.galleria()!.nativeElement;
    g.scrollTo({ left: (this.pagina() + verso) * g.clientWidth, behavior: 'smooth' });
  }
  protected filtraTag(t: string, r: Ristorante): void {
    this.stato.soloTag(t, r.stato);
    void this.router.navigate(['/']);
  }
  protected async cuore(r: Ristorante): Promise<void> {
    try {
      await this.archivio.cambiaPreferito(r);
      this.scaricato.set(this.archivio.trova(r.id) ?? { ...r, preferito: !r.preferito });
    } catch (e) {
      this.avvisi.mostra(messaggioErrore(e), 'error');
    }
  }

  protected async elimina(r: Ristorante): Promise<void> {
    const si = await this.avvisi.chiedi({
      titolo: 'Eliminare il ristorante?',
      testo: `Stai per eliminare «${r.nome}» (${r.citta}) con le recensioni e le foto di entrambi.`,
      conferma: 'Elimina',
      pericolo: true,
    });
    if (!si) return;
    try {
      await this.api.elimina(r.id);
    } catch (e) {
      return this.avvisi.mostra(messaggioErrore(e), 'error');
    }
    this.archivio.togli(r.id);
    await this.router.navigate(['/'], { replaceUrl: true });
    this.avvisi.mostra(`«${r.nome}» eliminato.`, 'info', {
      nome: 'Annulla',
      esegui: async () => {
        try {
          await this.api.ripristina(r.id);
          await this.archivio.carica();
          this.avvisi.mostra(`«${r.nome}» ripristinato.`, 'success');
        } catch (e) {
          this.avvisi.mostra(messaggioErrore(e), 'error');
        }
      },
    });
  }
}
