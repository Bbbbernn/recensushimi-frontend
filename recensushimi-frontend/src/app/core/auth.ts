import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { catchError, from, switchMap, tap, throwError } from 'rxjs';
import { Api, API } from './api';
import { Utente, UTENTI } from './modelli';
import { Sveglia } from './sveglia';

const CHIAVE = 'recensushimi.sessione';

interface Sessione {
  token: string;
  scadenza: string;
  utente: Utente;
}

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly sessione = signal<Sessione | null>(leggi());

  readonly utente = computed(() => this.sessione()?.utente ?? null);
  /** Chi sta usando il sito: da usare solo nelle pagine protette dal login. */
  readonly io = computed(() => this.sessione()?.utente ?? UTENTI[0]);

  get token(): string | null {
    const s = this.sessione();
    return s && Date.parse(s.scadenza) > Date.now() ? s.token : null;
  }

  async entra(api: Api, username: string, password: string): Promise<void> {
    const s = await api.login(username, password);
    localStorage.setItem(CHIAVE, JSON.stringify(s));
    this.sessione.set(s);
  }

  esci(): void {
    localStorage.removeItem(CHIAVE);
    this.sessione.set(null);
  }
}

function leggi(): Sessione | null {
  try {
    const s = JSON.parse(localStorage.getItem(CHIAVE) ?? 'null') as Sessione | null;
    return s?.token && s.utente ? s : null;
  } catch {
    return null;
  }
}

export const soloAutenticati: CanActivateFn = (_, stato) =>
  inject(Auth).token ? true : inject(Router).createUrlTree(['/login'], { queryParams: stato.url === '/' ? {} : { ritorno: stato.url } });

/** Aspetta che il server sia sveglio, aggiunge il token, e con un 401 riporta al login. */
export const interceptorApi: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API)) return next(req);
  const auth = inject(Auth);
  const router = inject(Router);
  const sveglia = inject(Sveglia);
  const login = req.url.endsWith('/auth/login');
  return from(sveglia.pronto()).pipe(
    switchMap(() => {
      const token = login ? null : auth.token;
      return next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req);
    }),
    tap(() => sveglia.haRisposto()),
    catchError((e: unknown) => {
      if (!login && e instanceof HttpErrorResponse && e.status === 401) {
        auth.esci();
        void router.navigate(['/login'], { queryParams: { ritorno: router.url } });
      }
      return throwError(() => e);
    }),
  );
};
