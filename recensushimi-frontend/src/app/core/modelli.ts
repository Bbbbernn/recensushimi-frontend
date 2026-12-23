/** Tipi delle API: corrispondono ai DTO del backend. */
export type Stato = 'VISITATO' | 'DA_PROVARE';
export type Username = 'gabriele' | 'denise';

export interface Utente {
  username: Username;
  nome: string;
}
export interface Piatto {
  nome: string;
  consigliato: boolean;
}
export interface Foto {
  id: string;
  didascalia: string | null;
  contentType: string;
  dimensione: number;
}
export interface Recensione {
  utente: Utente;
  voto: number;
  testo: string;
  spesaATesta: number | null;
  ciTornerei: boolean | null;
  creatoIl: string;
  aggiornatoIl: string;
}
export interface Ristorante {
  id: number;
  stato: Stato;
  nome: string;
  citta: string;
  indirizzo: string | null;
  cucina: string;
  fasciaPrezzo: number | null;
  dataVisita: string | null;
  preferito: boolean;
  tag: string[];
  piatti: Piatto[];
  foto: Foto[];
  recensioni: Recensione[];
  mediaCoppia: number | null;
  divergenza: number | null;
  opinioniDivergenti: boolean;
  creatoIl: string;
  aggiornatoIl: string;
  versione: number;
}

export interface DatiRistorante {
  nome: string;
  citta: string;
  indirizzo: string | null;
  cucina: string;
  fasciaPrezzo: number | null;
  dataVisita: string | null;
  tag: string[];
  piatti: Piatto[];
}
export interface DatiRecensione {
  voto: number;
  testo: string;
  spesaATesta: number | null;
  ciTornerei: boolean | null;
}

export interface Gruppo {
  nome: string;
  numero: number;
  media: number | null;
}
export interface Conteggio {
  nome: string;
  numero: number;
}
export interface StatisticheUtente {
  utente: Utente;
  recensioni: number;
  media: number | null;
  mediaSuComuni: number | null;
  spesaMedia: number | null;
  percentualeCiTornerei: number | null;
  distribuzione: { voto: number; numero: number }[];
}
export interface Statistiche {
  visitati: number;
  daProvare: number;
  preferiti: number;
  recensioni: number;
  recensitiDaEntrambi: number;
  mediaCoppia: number | null;
  utenti: StatisticheUtente[];
  top: Ristorante[];
  flop: Ristorante[];
  cucine: Gruppo[];
  citta: Gruppo[];
  fascePrezzo: Gruppo[];
  mesi: { mese: string; numero: number }[];
  confronto: { percentualeAccordo: number | null; divergenzaMedia: number | null; maggioriDisaccordi: Ristorante[] };
  tag: Conteggio[];
  piattiConsigliati: Conteggio[];
}

/** I due utenti sono fissi. */
export const UTENTI: readonly Utente[] = [
  { username: 'gabriele', nome: 'Gabriele' },
  { username: 'denise', nome: 'Denise' },
];

/** Gli stessi limiti che controlla il backend. */
export const LIMITI = {
  nome: 80, citta: 60, indirizzo: 120, cucina: 40, piatto: 80, piatti: 50, tag: 30, tagMassimi: 10,
  didascalia: 120, testoMin: 10, testoMax: 2000, foto: 6,
} as const;

export function recensioneDi(r: Ristorante, username: Username): Recensione | null {
  return r.recensioni.find((x) => x.utente.username === username) ?? null;
}
