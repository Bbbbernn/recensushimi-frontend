import { Component, computed, inject, OnDestroy, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { messaggioErrore } from '../../core/api';
import { Archivio } from '../../core/archivio';
import { Avvisi } from '../../core/avvisi';
import { applica, Ordinamento, ORDINAMENTI, ORDINAMENTI_DA_PROVARE, StatoVista } from '../../core/filtri';
import { F } from '../../core/formati';
import { Ristorante, Stato } from '../../core/modelli';
import { Icona } from '../../shared/icone';
import { RistoranteCard } from '../../shared/ristorante-card';
import { StatoVuoto } from '../../shared/stato-vuoto';
import { FiltriPannello } from './filtri-pannello';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Icona, RistoranteCard, StatoVuoto, FiltriPannello],
  templateUrl: './home.html',
  styleUrl: './home.css',
  host: { class: 'page-enter' },
})
export class Home implements OnDestroy {
  protected readonly archivio = inject(Archivio);
  protected readonly stato = inject(StatoVista);
  private readonly avvisi = inject(Avvisi);

  protected readonly vista = this.stato.vista;
  protected readonly pannello = signal(false);
  protected readonly totali = computed(() => {
    const lista = this.archivio.ristoranti() ?? [];
    const visitati = lista.filter((r) => r.stato === 'VISITATO').length;
    return { VISITATO: visitati, DA_PROVARE: lista.length - visitati };
  });
  protected readonly risultati = computed(() => applica(this.archivio.ristoranti() ?? [], this.vista()));
  protected readonly ordinamenti = computed(() =>
    ORDINAMENTI.filter((o) => this.vista().stato === 'VISITATO' || ORDINAMENTI_DA_PROVARE.includes(o.id)),
  );
  protected readonly ordine = computed(() =>
    this.ordinamenti().some((o) => o.id === this.vista().ordine) ? this.vista().ordine : 'recenti',
  );
  protected readonly conteggio = computed(() => {
    const tutti = this.totali()[this.vista().stato];
    const n = this.risultati().length;
    return this.vista().testo.trim() || this.stato.attivi()
      ? `${F.plurale(n, 'risultato', 'risultati')} su ${tutti}`
      : F.plurale(tutti, 'ristorante', 'ristoranti');
  });
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    void this.archivio.carica();
  }
  ngOnDestroy(): void {
    clearTimeout(this.timer);
  }

  protected cerca(testo: string): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.stato.cambia({ testo }), 200);
  }
  protected svuotaRicerca(campo: HTMLInputElement): void {
    clearTimeout(this.timer);
    campo.value = '';
    this.stato.cambia({ testo: '' });
    campo.focus();
  }
  protected scheda(stato: Stato): void {
    this.stato.cambia({ stato });
  }
  protected ordina(id: string): void {
    this.stato.cambia({ ordine: id as Ordinamento });
  }
  protected async cuore(r: Ristorante): Promise<void> {
    try {
      await this.archivio.cambiaPreferito(r);
    } catch (e) {
      this.avvisi.mostra(messaggioErrore(e), 'error');
    }
  }
}
