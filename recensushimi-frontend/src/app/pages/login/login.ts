import { Component, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Api, messaggioErrore } from '../../core/api';
import { Archivio } from '../../core/archivio';
import { Auth } from '../../core/auth';
import { Username, UTENTI } from '../../core/modelli';
import { Illustrazione } from '../../shared/icone';
import { Avatar } from '../../shared/piccoli';

const ULTIMO = 'recensushimi.ultimo-utente';

@Component({
  selector: 'app-login',
  imports: [Avatar, Illustrazione],
  templateUrl: './login.html',
  styleUrl: './login.css',
  host: { class: 'page-enter' },
})
export class Login {
  private readonly api = inject(Api);
  private readonly auth = inject(Auth);
  private readonly archivio = inject(Archivio);
  private readonly router = inject(Router);
  /** pagina da cui si e' stati mandati qui */
  readonly ritorno = input<string>();

  protected readonly utenti = UTENTI;
  protected readonly chi = signal<Username | null>(UTENTI.find((u) => u.username === localStorage.getItem(ULTIMO))?.username ?? null);
  protected readonly errore = signal('');
  protected readonly attesa = signal(false);
  private readonly password = viewChild<ElementRef<HTMLInputElement>>('password');

  protected scegli(u: Username): void {
    this.chi.set(u);
    this.errore.set('');
    setTimeout(() => this.password()?.nativeElement.focus());
  }

  protected async entra(e: Event): Promise<void> {
    e.preventDefault();
    const chi = this.chi();
    const password = this.password()?.nativeElement.value ?? '';
    if (!chi || this.attesa()) return;
    if (!password) return this.errore.set('Inserisci la password.');
    this.errore.set('');
    this.attesa.set(true);
    try {
      await this.auth.entra(this.api, chi, password);
      localStorage.setItem(ULTIMO, chi);
      this.archivio.svuota();
      const ritorno = this.ritorno();
      await this.router.navigateByUrl(ritorno?.startsWith('/') && !ritorno.startsWith('/login') ? ritorno : '/', { replaceUrl: true });
    } catch (err) {
      this.errore.set(messaggioErrore(err));
    } finally {
      this.attesa.set(false);
    }
  }
}
