import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Api, messaggioErrore } from '../../core/api';
import { StatoVista } from '../../core/filtri';
import { F } from '../../core/formati';
import { Statistiche } from '../../core/modelli';
import { Confronto } from '../../shared/confronto';
import { Icona } from '../../shared/icone';
import { Avatar } from '../../shared/piccoli';
import { StatoVuoto } from '../../shared/stato-vuoto';
import { Stelle } from '../../shared/stelle';
import { Colonna, Grafico } from './grafico';

@Component({
  selector: 'app-statistiche',
  imports: [RouterLink, Avatar, Confronto, Grafico, Icona, StatoVuoto, Stelle],
  templateUrl: './statistiche.html',
  styleUrl: './statistiche.css',
  host: { class: 'page-enter' },
})
export class PaginaStatistiche {
  private readonly api = inject(Api);
  private readonly stato = inject(StatoVista);
  private readonly router = inject(Router);
  protected readonly F = F;
  protected readonly dati = signal<Statistiche | null>(null);
  protected readonly errore = signal('');

  protected readonly voti = computed<Colonna[]>(() => {
    const [g, d] = this.dati()?.utenti ?? [];
    return (g?.distribuzione ?? []).map((v, i) => ({
      etichetta: F.voto(v.voto),
      descrizione: `${F.voto(v.voto)} ★ — Gabriele: ${v.numero}, Denise: ${d.distribuzione[i].numero}`,
      valori: [{ numero: v.numero, classe: 'bar-g' }, { numero: d.distribuzione[i].numero, classe: 'bar-d' }],
    }));
  });
  protected readonly mesi = computed<Colonna[]>(() =>
    (this.dati()?.mesi ?? []).map((m) => ({
      etichetta: F.mese(m.mese, 'short'),
      descrizione: `${F.mese(m.mese, 'long')}: ${F.plurale(m.numero, 'ristorante', 'ristoranti')}`,
      valori: [{ numero: m.numero, classe: 'bar-m' }],
    })),
  );
  protected readonly barre = computed(() => {
    const d = this.dati();
    if (!d) return [];
    return [
      { titolo: 'Per cucina', voci: d.cucine.slice(0, 10) },
      { titolo: 'Per città', voci: d.citta.slice(0, 10) },
      { titolo: 'Per fascia di prezzo', voci: d.fascePrezzo.filter((g) => g.numero) },
    ].map((b) => ({ ...b, massimo: Math.max(1, ...b.voci.map((v) => v.numero)) }));
  });
  /** Confronto fatto solo sui ristoranti recensiti da entrambi. */
  protected readonly severita = computed(() => {
    const d = this.dati();
    const [g, e] = d?.utenti ?? [];
    if (!d || g?.mediaSuComuni == null || e?.mediaSuComuni == null) return 'Per capire chi è più severo servono ristoranti recensiti da entrambi.';
    const dove = `sui ${d.recensitiDaEntrambi} ristoranti recensiti da entrambi`;
    const diff = g.mediaSuComuni - e.mediaSuComuni;
    if (Math.abs(diff) < 0.05) return `Siete severi uguale: ${dove} date in media lo stesso voto.`.replace('sui 1 ristoranti recensiti', "sull'unico ristorante recensito");
    const chi = diff > 0 ? 'Denise è più severa' : 'Gabriele è più severo';
    return `${chi}: ${dove} dà in media ${F.uno(Math.abs(diff))} stelle in meno.`.replace('sui 1 ristoranti recensiti', "sull'unico ristorante recensito");
  });

  constructor() {
    void this.carica();
  }
  protected async carica(): Promise<void> {
    this.errore.set('');
    try {
      this.dati.set(await this.api.statistiche());
    } catch (e) {
      this.errore.set(messaggioErrore(e));
    }
  }
  protected filtraTag(t: string): void {
    this.stato.soloTag(t, 'VISITATO');
    void this.router.navigate(['/']);
  }
}
