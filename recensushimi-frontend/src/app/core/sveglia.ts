import { Injectable, signal } from '@angular/core';
import { API } from './api';

const SVEGLIO_PER = 10 * 60_000; // Render si addormenta dopo 15 minuti: prima di allora non serve controllare
const LENTO_DOPO = 1_500;
const RINUNCIA_DOPO = 4 * 60_000;

/** Sul piano gratuito il backend si addormenta: le chiamate aspettano qui che risponda, invece di fallire. */
@Injectable({ providedIn: 'root' })
export class Sveglia {
  /** true mentre l'attesa si fa notare: mostra "Sto svegliando la cucina..." */
  readonly inAttesa = signal(false);
  private ultimaRisposta = 0;
  private inCorso: Promise<void> | null = null;

  pronto(): Promise<void> {
    if (Date.now() - this.ultimaRisposta < SVEGLIO_PER) return Promise.resolve();
    return (this.inCorso ??= this.bussa().finally(() => (this.inCorso = null)));
  }

  haRisposto(): void {
    this.ultimaRisposta = Date.now();
  }

  private async bussa(): Promise<void> {
    const inizio = Date.now();
    const timer = setTimeout(() => this.inAttesa.set(true), LENTO_DOPO);
    try {
      while (Date.now() - inizio < RINUNCIA_DOPO) {
        if (!navigator.onLine) throw new Error('Sei offline: controlla la connessione e riprova.');
        try {
          const r = await fetch(`${API}/salute`, { cache: 'no-store', signal: AbortSignal.timeout(90_000) });
          if (r.ok) return this.haRisposto();
        } catch {
          /* ancora addormentato: si riprova */
        }
        await new Promise((ok) => setTimeout(ok, 2_500));
      }
      throw new Error('Il server non si sveglia: riprova tra qualche minuto.');
    } finally {
      clearTimeout(timer);
      this.inAttesa.set(false);
    }
  }
}
