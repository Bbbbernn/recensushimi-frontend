import { Injectable, computed, effect, signal } from '@angular/core';
import { normalizza } from './formati';
import { recensioneDi, Ristorante, Stato, Username } from './modelli';

export const ORDINAMENTI = [
  { id: 'recenti', nome: 'Più recenti' },
  { id: 'vecchi', nome: 'Meno recenti' },
  { id: 'media-alta', nome: 'Media più alta' },
  { id: 'media-bassa', nome: 'Media più bassa' },
  { id: 'gabriele', nome: 'Voto Gabriele' },
  { id: 'denise', nome: 'Voto Denise' },
  { id: 'divergenti', nome: 'Più divergenti' },
  { id: 'nome', nome: 'Nome A–Z' },
] as const;
export type Ordinamento = (typeof ORDINAMENTI)[number]['id'];
/** Senza voti ha senso ordinare solo per data di inserimento o nome. */
export const ORDINAMENTI_DA_PROVARE: Ordinamento[] = ['recenti', 'vecchi', 'nome'];

export const AUTORI = [
  { id: 'tutti', nome: 'Tutti' },
  { id: 'gabriele', nome: 'Recensiti da Gabriele' },
  { id: 'denise', nome: 'Recensiti da Denise' },
  { id: 'entrambi', nome: 'Recensiti da entrambi' },
  { id: 'manca-gabriele', nome: 'Manca il voto di Gabriele' },
  { id: 'manca-denise', nome: 'Manca il voto di Denise' },
] as const;
export type Autore = (typeof AUTORI)[number]['id'];

export interface Filtri {
  cucine: string[];
  citta: string[];
  fasce: number[];
  tag: string[];
  mediaMinima: number;
  autore: Autore;
  soloPreferiti: boolean;
  soloDivergenti: boolean;
  soloConsigliati: boolean;
  soloCiTornerei: boolean;
}
export const NESSUN_FILTRO: Filtri = {
  cucine: [], citta: [], fasce: [], tag: [], mediaMinima: 0, autore: 'tutti',
  soloPreferiti: false, soloDivergenti: false, soloConsigliati: false, soloCiTornerei: false,
};

export interface Vista {
  stato: Stato;
  testo: string;
  ordine: Ordinamento;
  filtri: Filtri;
}

/** I filtri sui voti non valgono per i "da provare", che di voti non ne hanno. */
function effettivi(v: Vista): Filtri {
  return v.stato === 'VISITATO'
    ? v.filtri
    : { ...v.filtri, mediaMinima: 0, autore: 'tutti', soloDivergenti: false, soloConsigliati: false, soloCiTornerei: false };
}

export function filtriAttivi(v: Vista): number {
  const f = effettivi(v);
  return [f.cucine.length, f.citta.length, f.fasce.length, f.tag.length, f.mediaMinima, f.autore !== 'tutti',
    f.soloPreferiti, f.soloDivergenti, f.soloConsigliati, f.soloCiTornerei].filter(Boolean).length;
}

const indice = new WeakMap<Ristorante, string>();
function testoCercabile(r: Ristorante): string {
  let t = indice.get(r);
  if (t === undefined) {
    t = normalizza([r.nome, r.citta, r.indirizzo, r.cucina, ...r.tag, ...r.piatti.map((p) => p.nome), ...r.recensioni.map((x) => x.testo)].join(' | '));
    indice.set(r, t);
  }
  return t;
}

export function applica(lista: Ristorante[], v: Vista): Ristorante[] {
  const f = effettivi(v);
  const parole = normalizza(v.testo).split(' ').filter(Boolean);
  const voto = (r: Ristorante, u: Username) => recensioneDi(r, u)?.voto ?? null;
  const filtrati = lista.filter((r) => {
    if (r.stato !== v.stato) return false;
    if (!parole.every((p) => testoCercabile(r).includes(p))) return false;
    if (f.cucine.length && !f.cucine.includes(r.cucina)) return false;
    if (f.citta.length && !f.citta.includes(r.citta)) return false;
    if (f.fasce.length && !f.fasce.includes(r.fasciaPrezzo ?? 0)) return false;
    if (f.tag.length && !r.tag.some((t) => f.tag.includes(t))) return false;
    if (f.mediaMinima && (r.mediaCoppia ?? 0) < f.mediaMinima) return false;
    if (f.soloPreferiti && !r.preferito) return false;
    if (f.soloDivergenti && !r.opinioniDivergenti) return false;
    if (f.soloConsigliati && !r.piatti.some((p) => p.consigliato)) return false;
    if (f.soloCiTornerei && !r.recensioni.some((x) => x.ciTornerei)) return false;
    const g = voto(r, 'gabriele') !== null;
    const d = voto(r, 'denise') !== null;
    switch (f.autore) {
      case 'tutti': return true;
      case 'gabriele': return g;
      case 'denise': return d;
      case 'entrambi': return g && d;
      case 'manca-gabriele': return !g;
      case 'manca-denise': return !d;
    }
  });

  const quando = (r: Ristorante) => `${r.dataVisita ?? ''}|${r.creatoIl}`;
  const recenti = (a: Ristorante, b: Ristorante) => quando(b).localeCompare(quando(a));
  /** I valori mancanti vanno sempre in fondo; a parita' vince il piu' recente. */
  const numero = (leggi: (r: Ristorante) => number | null, verso = -1) => (a: Ristorante, b: Ristorante) => {
    const x = leggi(a);
    const y = leggi(b);
    if (x === null || y === null) return x === y ? recenti(a, b) : x === null ? 1 : -1;
    return (x - y) * verso || recenti(a, b);
  };
  const confronti: Record<Ordinamento, (a: Ristorante, b: Ristorante) => number> = {
    recenti,
    vecchi: (a, b) => recenti(b, a),
    'media-alta': numero((r) => r.mediaCoppia),
    'media-bassa': numero((r) => r.mediaCoppia, 1),
    gabriele: numero((r) => voto(r, 'gabriele')),
    denise: numero((r) => voto(r, 'denise')),
    divergenti: numero((r) => r.divergenza),
    nome: (a, b) => a.nome.localeCompare(b.nome, 'it') || recenti(a, b),
  };
  const ordine = v.stato === 'DA_PROVARE' && !ORDINAMENTI_DA_PROVARE.includes(v.ordine) ? 'recenti' : v.ordine;
  return filtrati.sort(confronti[ordine]);
}

const CHIAVE = 'recensushimi.vista';

/** Ricerca, filtri e ordinamento: restano quando si torna dal dettaglio. */
@Injectable({ providedIn: 'root' })
export class StatoVista {
  readonly vista = signal<Vista>(ripristina());
  readonly attivi = computed(() => filtriAttivi(this.vista()));

  constructor() {
    effect(() => {
      try {
        sessionStorage.setItem(CHIAVE, JSON.stringify(this.vista()));
      } catch {
        /* sessione non disponibile: restano solo in memoria */
      }
    });
  }

  cambia(p: Partial<Vista>): void {
    this.vista.update((v) => ({ ...v, ...p }));
  }
  filtra(p: Partial<Filtri>): void {
    this.vista.update((v) => ({ ...v, filtri: { ...v.filtri, ...p } }));
  }
  azzera(): void {
    this.cambia({ testo: '', filtri: NESSUN_FILTRO });
  }
  soloTag(tag: string, stato: Stato): void {
    this.cambia({ stato, testo: '', filtri: { ...NESSUN_FILTRO, tag: [tag] } });
  }
}

function ripristina(): Vista {
  const base: Vista = { stato: 'VISITATO', testo: '', ordine: 'recenti', filtri: NESSUN_FILTRO };
  try {
    const s = JSON.parse(sessionStorage.getItem(CHIAVE) ?? '{}') as Partial<Vista>;
    return { ...base, ...s, filtri: { ...NESSUN_FILTRO, ...s.filtri } };
  } catch {
    return base;
  }
}
