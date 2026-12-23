import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom, Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { DatiRecensione, DatiRistorante, Foto, Ristorante, Stato, Statistiche, Utente } from './modelli';

export const API = `${environment.apiUrl}/api`;

/** Una funzione per ogni rotta del backend. */
@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  login(username: string, password: string) {
    return this.p(this.http.post<{ token: string; scadenza: string; utente: Utente }>(`${API}/auth/login`, { username, password }));
  }
  cambiaPassword(passwordAttuale: string, nuovaPassword: string) {
    return this.p(this.http.put<void>(`${API}/auth/password`, { passwordAttuale, nuovaPassword }));
  }

  ristoranti() {
    return this.p(this.http.get<Ristorante[]>(`${API}/ristoranti`));
  }
  ristorante(id: number) {
    return this.p(this.http.get<Ristorante>(`${API}/ristoranti/${id}`));
  }
  crea(stato: Stato, ristorante: DatiRistorante, recensione: DatiRecensione | null) {
    return this.p(this.http.post<Ristorante>(`${API}/ristoranti`, { stato, ristorante, recensione }));
  }
  modifica(id: number, versione: number, ristorante: DatiRistorante) {
    return this.p(this.http.put<Ristorante>(`${API}/ristoranti/${id}`, { versione, ristorante }));
  }
  segnaVisitato(id: number, dataVisita: string, fasciaPrezzo: number, recensione: DatiRecensione) {
    return this.p(this.http.post<Ristorante>(`${API}/ristoranti/${id}/visita`, { dataVisita, fasciaPrezzo, recensione }));
  }
  preferito(id: number, preferito: boolean) {
    return this.p(this.http.put<Ristorante>(`${API}/ristoranti/${id}/preferito`, { preferito }));
  }
  elimina(id: number) {
    return this.p(this.http.delete<void>(`${API}/ristoranti/${id}`));
  }
  ripristina(id: number) {
    return this.p(this.http.post<Ristorante>(`${API}/ristoranti/${id}/ripristina`, null));
  }

  salvaRecensione(id: number, recensione: DatiRecensione) {
    return this.p(this.http.put<Ristorante>(`${API}/ristoranti/${id}/recensioni/mia`, recensione));
  }
  eliminaRecensione(id: number) {
    return this.p(this.http.delete<Ristorante>(`${API}/ristoranti/${id}/recensioni/mia`));
  }

  caricaFoto(id: number, file: Blob, didascalia: string) {
    const corpo = new FormData();
    corpo.append('file', file, 'foto.jpg');
    if (didascalia) corpo.append('didascalia', didascalia);
    return this.p(this.http.post<Foto>(`${API}/ristoranti/${id}/foto`, corpo));
  }
  riordinaFoto(id: number, ordine: { id: string; didascalia: string | null }[]) {
    return this.p(this.http.put<Foto[]>(`${API}/ristoranti/${id}/foto`, ordine));
  }
  scaricaFoto(id: string) {
    return this.p(this.http.get(`${API}/foto/${id}`, { responseType: 'blob' }));
  }
  eliminaFoto(id: string) {
    return this.p(this.http.delete<void>(`${API}/foto/${id}`));
  }

  statistiche() {
    return this.p(this.http.get<Statistiche>(`${API}/statistiche`));
  }

  private p<T>(o: Observable<T>): Promise<T> {
    return firstValueFrom(o);
  }
}

/** Messaggio da mostrare: quello del backend quando c'e'. */
export function messaggioErrore(e: unknown): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) return 'Il server non è raggiungibile: controlla la connessione e riprova.';
    return e.error?.detail ?? `Errore del server (${e.status}).`;
  }
  return e instanceof Error ? e.message : 'Errore imprevisto.';
}

/** Mappa campo -> messaggio degli errori di validazione. */
export function campiErrore(e: unknown): Record<string, string> {
  return e instanceof HttpErrorResponse && e.status === 400 ? (e.error?.campi ?? {}) : {};
}
