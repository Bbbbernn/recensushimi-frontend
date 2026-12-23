import { Injectable, signal } from '@angular/core';

export interface Avviso {
  id: number;
  testo: string;
  tipo: 'info' | 'success' | 'error';
  azione?: { nome: string; esegui: () => void };
}
export interface Domanda {
  titolo: string;
  testo: string;
  conferma: string;
  annulla?: string;
  pericolo?: boolean;
}

/** Messaggi in basso e richieste di conferma: li disegna App. */
@Injectable({ providedIn: 'root' })
export class Avvisi {
  readonly avvisi = signal<Avviso[]>([]);
  readonly domanda = signal<(Domanda & { rispondi: (si: boolean) => void }) | null>(null);
  private prossimo = 0;

  mostra(testo: string, tipo: Avviso['tipo'] = 'info', azione?: Avviso['azione']): void {
    const id = this.prossimo++;
    this.avvisi.update((l) => [...l.slice(-2), { id, testo, tipo, azione }]);
    setTimeout(() => this.chiudi(id), azione || tipo === 'error' ? 6000 : 3500);
  }
  chiudi(id: number): void {
    this.avvisi.update((l) => l.filter((a) => a.id !== id));
  }

  chiedi(d: Domanda): Promise<boolean> {
    return new Promise((ok) =>
      this.domanda.set({
        ...d,
        rispondi: (si) => {
          this.domanda.set(null);
          ok(si);
        },
      }),
    );
  }
}
