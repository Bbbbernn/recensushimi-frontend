import { applica, filtriAttivi, NESSUN_FILTRO, Vista } from './filtri';
import { leggiImporto } from './formati';
import { Ristorante } from './modelli';

const voto = (username: 'gabriele' | 'denise', v: number) => ({
  utente: { username, nome: username }, voto: v, testo: 'Perché no: ottimo brodo', spesaATesta: null, ciTornerei: null, creatoIl: '', aggiornatoIl: '',
});
const scheda = (p: Partial<Ristorante>): Ristorante => ({
  id: 1, stato: 'VISITATO', nome: 'A', citta: 'Roma', indirizzo: null, cucina: 'Romana', fasciaPrezzo: 2, dataVisita: '2026-01-01', preferito: false,
  tag: [], piatti: [], foto: [], recensioni: [], mediaCoppia: 3, divergenza: null, opinioniDivergenti: false, creatoIl: '2026-01-01', aggiornatoIl: '', versione: 0, ...p,
});
const lista = [
  scheda({ nome: 'Ko', dataVisita: '2026-03-01', recensioni: [voto('gabriele', 4)], mediaCoppia: 4, tag: ['sushi'] }),
  scheda({ nome: 'Enzo', dataVisita: '2026-02-01', recensioni: [voto('gabriele', 5), voto('denise', 2)], mediaCoppia: 3.5, preferito: true }),
  scheda({ nome: 'Akira', stato: 'DA_PROVARE', dataVisita: null, mediaCoppia: null }),
];
const vista = (p: Partial<Vista> = {}): Vista => ({ stato: 'VISITATO', testo: '', ordine: 'recenti', filtri: NESSUN_FILTRO, ...p });
const nomi = (v: Vista) => applica(lista, v).map((r) => r.nome);

describe('filtri', () => {
  it('separa visitati e da provare', () => {
    expect(nomi(vista())).toEqual(['Ko', 'Enzo']);
    expect(nomi(vista({ stato: 'DA_PROVARE' }))).toEqual(['Akira']);
  });
  it('cerca senza accenti anche nelle recensioni', () => {
    expect(nomi(vista({ testo: 'PERCHE brodo' }))).toEqual(['Ko', 'Enzo']);
    expect(nomi(vista({ testo: 'pizza' }))).toEqual([]);
  });
  it('mette in fondo chi non ha il voto', () => {
    expect(nomi(vista({ ordine: 'denise' }))).toEqual(['Enzo', 'Ko']);
    expect(nomi(vista({ ordine: 'gabriele' }))).toEqual(['Enzo', 'Ko']);
  });
  it('combina i filtri', () => {
    expect(nomi(vista({ filtri: { ...NESSUN_FILTRO, autore: 'manca-denise' } }))).toEqual(['Ko']);
    expect(nomi(vista({ filtri: { ...NESSUN_FILTRO, soloPreferiti: true, tag: ['sushi'] } }))).toEqual([]);
  });
  it('ignora i filtri sui voti nei da provare', () => {
    const v = vista({ stato: 'DA_PROVARE', filtri: { ...NESSUN_FILTRO, mediaMinima: 4 } });
    expect(nomi(v)).toEqual(['Akira']);
    expect(filtriAttivi(v)).toBe(0);
  });
});

describe('leggiImporto', () => {
  it('accetta virgola, punto e vuoto', () => {
    expect([leggiImporto('32,50'), leggiImporto('€ 30'), leggiImporto(' ')]).toEqual([32.5, 30, null]);
    expect(leggiImporto('1.250,00')).toBeNaN();
  });
});
