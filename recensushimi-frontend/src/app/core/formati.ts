const PAROLE_VOTO = ['Da evitare', 'Deludente', 'Nella media', 'Molto buono', 'Da tornarci subito'];

/** Numeri, date e testi in formato italiano. */
export const F = {
  voto: (n: number) => n.toLocaleString('it-IT', { maximumFractionDigits: 1 }),
  uno: (n: number) => n.toLocaleString('it-IT', { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
  euro: (n: number) =>
    n.toLocaleString('it-IT', { style: 'currency', currency: 'EUR', minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }),
  peso: (byte: number) => (byte < 1024 * 1024 ? `${Math.round(byte / 1024)} KB` : `${F.uno(byte / 1024 / 1024)} MB`),
  plurale: (n: number, uno: string, molti: string) => `${n.toLocaleString('it-IT')} ${n === 1 ? uno : molti}`,
  parolaVoto: (v: number) => PAROLE_VOTO[Math.min(4, Math.max(0, Math.floor(v) - 1))],
  /** Data di visita AAAA-MM-GG: sempre locale, mai interpretata come UTC. */
  data: (ymd: string) => {
    const [a, m, g] = ymd.split('-').map(Number);
    return new Date(a, m - 1, g).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' });
  },
  dataOra: (iso: string) =>
    new Date(iso).toLocaleString('it-IT', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }),
  mese: (ym: string, formato: 'short' | 'long') => {
    const [a, m] = ym.split('-').map(Number);
    return new Date(a, m - 1, 1)
      .toLocaleDateString('it-IT', formato === 'short' ? { month: 'short' } : { month: 'long', year: 'numeric' })
      .replace('.', '');
  },
};

export function oggi(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Minuscolo, senza accenti, spazi compressi: per ricerca e confronti. */
export function normalizza(s: string | null | undefined): string {
  return (s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
}
export function pulisci(s: string): string {
  return s.replace(/\s+/g, ' ').trim();
}

/** "12,50" -> 12.5; vuoto -> null; non valido -> NaN */
export function leggiImporto(s: string): number | null {
  const t = s.replace('€', '').trim();
  if (!t) return null;
  return /^\d{1,5}([.,]\d{1,2})?$/.test(t) ? Number(t.replace(',', '.')) : NaN;
}
