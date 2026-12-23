import { Component, computed, inject, output } from '@angular/core';
import { Archivio, distinti } from '../../core/archivio';
import { applica, AUTORI, Filtri, StatoVista } from '../../core/filtri';
import { F } from '../../core/formati';
import { Interruttore } from '../../shared/interruttore';
import { Modale } from '../../shared/modale';

type Multipli = 'cucine' | 'citta' | 'tag';

/** Le modifiche si applicano subito: il bottone mostra quanti risultati restano. */
@Component({
  selector: 'app-filtri-pannello',
  imports: [Modale, Interruttore],
  templateUrl: './filtri-pannello.html',
  styleUrl: './filtri-pannello.css',
})
export class FiltriPannello {
  readonly chiudi = output<void>();
  protected readonly stato = inject(StatoVista);
  private readonly archivio = inject(Archivio);
  protected readonly autori = AUTORI;
  protected readonly filtri = computed(() => this.stato.vista().filtri);
  protected readonly visitati = computed(() => this.stato.vista().stato === 'VISITATO');

  private readonly lista = computed(() => (this.archivio.ristoranti() ?? []).filter((r) => r.stato === this.stato.vista().stato));
  protected readonly gruppi = computed<{ chiave: Multipli; titolo: string; prefisso: string; voci: { valore: string; numero: number }[] }[]>(() => [
    { chiave: 'cucine', titolo: 'Cucina', prefisso: '', voci: distinti(this.lista(), (r) => [r.cucina]) },
    { chiave: 'citta', titolo: 'Città', prefisso: '', voci: distinti(this.lista(), (r) => [r.citta]) },
    { chiave: 'tag', titolo: 'Tag', prefisso: '#', voci: distinti(this.lista(), (r) => r.tag) },
  ]);
  protected readonly testoMedia = computed(() => (this.filtri().mediaMinima ? `≥ ${F.voto(this.filtri().mediaMinima)} ★` : 'Qualsiasi'));
  protected readonly bottone = computed(() => {
    const n = applica(this.archivio.ristoranti() ?? [], this.stato.vista()).length;
    return n === 1 ? 'Mostra 1 risultato' : `Mostra ${n} risultati`;
  });

  protected alterna(chiave: Multipli, valore: string): void {
    this.stato.filtra({ [chiave]: scambia(this.filtri()[chiave], valore) } as Partial<Filtri>);
  }
  protected alternaFascia(f: number): void {
    this.stato.filtra({ fasce: scambia(this.filtri().fasce, f) });
  }
}

function scambia<T>(lista: T[], v: T): T[] {
  return lista.includes(v) ? lista.filter((x) => x !== v) : [...lista, v];
}
