import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Api, campiErrore, messaggioErrore } from '../../core/api';
import { Archivio } from '../../core/archivio';
import { Auth } from '../../core/auth';
import { Avvisi } from '../../core/avvisi';
import { oggi } from '../../core/formati';
import { Icona } from '../../shared/icone';
import { Avatar } from '../../shared/piccoli';

@Component({
  selector: 'app-impostazioni',
  imports: [Avatar, Icona],
  templateUrl: './impostazioni.html',
  styleUrl: './impostazioni.css',
  host: { class: 'page-enter' },
})
export class Impostazioni {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  private readonly archivio = inject(Archivio);
  private readonly avvisi = inject(Avvisi);
  private readonly router = inject(Router);
  protected readonly io = this.auth.io;
  protected readonly errori = signal<Record<string, string>>({});
  protected readonly attesa = signal(false);

  protected async cambiaPassword(e: Event, attuale: HTMLInputElement, nuova: HTMLInputElement, ripeti: HTMLInputElement): Promise<void> {
    e.preventDefault();
    if (this.attesa()) return;
    const errori: Record<string, string> = {};
    if (!attuale.value) errori['passwordAttuale'] = 'Inserisci la password attuale.';
    if (nuova.value.length < 10) errori['nuovaPassword'] = 'Servono almeno 10 caratteri.';
    else if (nuova.value !== ripeti.value) errori['ripeti'] = 'Le due password sono diverse.';
    this.errori.set(errori);
    if (Object.keys(errori).length) return;
    this.attesa.set(true);
    try {
      await this.api.cambiaPassword(attuale.value, nuova.value);
      attuale.value = nuova.value = ripeti.value = '';
      this.avvisi.mostra('Password cambiata', 'success');
    } catch (err) {
      const campi = campiErrore(err);
      this.errori.set(campi);
      if (!Object.keys(campi).length) this.avvisi.mostra(messaggioErrore(err), 'error');
    } finally {
      this.attesa.set(false);
    }
  }

  protected async scarica(): Promise<void> {
    try {
      const dati = await this.api.ristoranti();
      const url = URL.createObjectURL(new Blob([JSON.stringify(dati, null, 2)], { type: 'application/json' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: `recensushimi-${oggi()}.json` });
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      this.avvisi.mostra(messaggioErrore(e), 'error');
    }
  }

  protected esci(): void {
    this.auth.esci();
    this.archivio.svuota();
    void this.router.navigate(['/login']);
  }
}
