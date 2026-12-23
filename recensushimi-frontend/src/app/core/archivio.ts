import { computed, inject, Injectable, signal } from '@angular/core';
import { Api, messaggioErrore } from './api';
import { Ristorante } from './modelli';

/** Elenco dei ristoranti in memoria: le pagine leggono da qui e ogni salvataggio lo aggiorna. */
@Injectable({ providedIn: 'root' })
export class Archivio {
  private readonly api = inject(Api);

  /** null finche' non e' arrivato il primo elenco */
  readonly ristoranti = signal<Ristorante[] | null>(null);
  readonly errore = signal<string | null>(null);

  readonly citta = computed(() => distinti(this.ristoranti() ?? [], (r) => [r.citta]));
  readonly cucine = computed(() => distinti(this.ristoranti() ?? [], (r) => [r.cucina]));
  readonly tag = computed(() => distinti(this.ristoranti() ?? [], (r) => r.tag));

  /** Con un elenco gia' in memoria aggiorna in silenzio: se fallisce resta quello che c'e'. */
  async carica(): Promise<void> {
    this.errore.set(null);
    try {
      this.ristoranti.set(await this.api.ristoranti());
    } catch (e) {
      if (!this.ristoranti()) this.errore.set(messaggioErrore(e));
    }
  }

  trova(id: number): Ristorante | null {
    return this.ristoranti()?.find((r) => r.id === id) ?? null;
  }

  metti(r: Ristorante): void {
    const lista = this.ristoranti();
    if (lista) this.ristoranti.set(lista.some((x) => x.id === r.id) ? lista.map((x) => (x.id === r.id ? r : x)) : [r, ...lista]);
  }

  togli(id: number): void {
    this.ristoranti.update((l) => l?.filter((r) => r.id !== id) ?? null);
  }

  svuota(): void {
    this.ristoranti.set(null);
  }

  async cambiaPreferito(r: Ristorante): Promise<void> {
    this.metti({ ...r, preferito: !r.preferito });
    try {
      this.metti(await this.api.preferito(r.id, !r.preferito));
    } catch (e) {
      this.metti(r);
      throw e;
    }
  }
}

export interface Voce {
  valore: string;
  numero: number;
}

/** Valori usati, senza distinguere le maiuscole, dal piu' frequente. */
export function distinti(lista: Ristorante[], leggi: (r: Ristorante) => string[]): Voce[] {
  const mappa = new Map<string, Voce>();
  for (const v of lista.flatMap(leggi)) {
    const k = v.toLowerCase();
    const voce = mappa.get(k) ?? { valore: v, numero: 0 };
    voce.numero++;
    mappa.set(k, voce);
  }
  return [...mappa.values()].sort((a, b) => b.numero - a.numero || a.valore.localeCompare(b.valore, 'it'));
}
