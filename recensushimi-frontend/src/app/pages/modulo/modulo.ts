import { Component, computed, effect, ElementRef, HostListener, inject, input, OnDestroy, signal, untracked, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { Api, campiErrore, messaggioErrore } from '../../core/api';
import { Archivio } from '../../core/archivio';
import { Auth } from '../../core/auth';
import { Avvisi } from '../../core/avvisi';
import { F, leggiImporto, normalizza, oggi, pulisci } from '../../core/formati';
import { comprimi } from '../../core/foto';
import { DatiRecensione, DatiRistorante, LIMITI, Piatto, recensioneDi, Ristorante, Stato } from '../../core/modelli';
import { Percorso } from '../../core/percorso';
import { FotoImg } from '../../shared/foto-img';
import { Icona } from '../../shared/icone';
import { Interruttore } from '../../shared/interruttore';
import { Avatar } from '../../shared/piccoli';
import { StatoVuoto } from '../../shared/stato-vuoto';
import { StelleInput } from '../../shared/stelle-input';
import { TagInput } from '../../shared/tag-input';

/** Una foto gia' sul server ha l'id; una appena scelta ha il file da caricare. */
interface VoceFoto {
  chiave: string;
  id?: string;
  file?: Blob;
  anteprima?: string;
  didascalia: string;
  dimensione: number;
}
interface Mia {
  voto: number | null;
  testo: string;
  spesa: string;
  ciTornerei: boolean | null;
}
interface Campi {
  stato: Stato;
  nome: string;
  citta: string;
  indirizzo: string;
  cucina: string;
  fasciaPrezzo: number | null;
  dataVisita: string;
  tag: string[];
  piatti: Piatto[];
  recensisco: boolean;
  mia: Mia;
}

const BOZZA = 'recensushimi.bozza';
const MIA_VUOTA: Mia = { voto: null, testo: '', spesa: '', ciTornerei: null };
/** Campi in ordine di pagina: al salvataggio il focus va al primo con un errore. */
const NOMI: [string, string][] = [
  ['nome', 'nome'], ['citta', 'città'], ['cucina', 'cucina'], ['indirizzo', 'indirizzo'], ['fasciaPrezzo', 'fascia di prezzo'],
  ['dataVisita', 'data della visita'], ['piatti', 'piatti'], ['tag', 'tag'], ['foto', 'foto'],
  ['recensisco', 'la tua recensione'], ['voto', 'voto'], ['testo', 'testo della recensione'], ['spesaATesta', 'spesa a testa'],
];

@Component({
  selector: 'app-modulo',
  imports: [Avatar, FotoImg, Icona, Interruttore, StatoVuoto, StelleInput, TagInput],
  templateUrl: './modulo.html',
  styleUrl: './modulo.css',
  host: { class: 'page-enter' },
})
export class Modulo implements OnDestroy {
  readonly modo = input.required<'nuovo' | 'modifica' | 'visita'>();
  readonly id = input<string>();
  /** solo per "nuovo": scheda da cui si arriva */
  readonly stato = input<string>();
  /** "mia" porta direttamente alla propria recensione */
  readonly sezione = input<string>();

  private readonly api = inject(Api);
  private readonly archivio = inject(Archivio);
  private readonly avvisi = inject(Avvisi);
  private readonly router = inject(Router);
  private readonly percorso = inject(Percorso);
  private readonly pagina = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly tagInput = viewChild(TagInput);
  protected readonly io = inject(Auth).io;
  protected readonly F = F;
  protected readonly L = LIMITI;
  protected readonly oggi = oggi();

  protected readonly campi = signal<Campi | null>(null);
  protected readonly foto = signal<VoceFoto[]>([]);
  protected readonly errori = signal<Record<string, string>>({});
  protected readonly erroreCaricamento = signal('');
  protected readonly salvataggio = signal('');
  protected readonly elaborazione = signal('');
  /** Scheda com'e' sul server: ogni salvataggio manda solo le differenze, quindi dopo un errore si puo' riprovare. */
  private readonly server = signal<Ristorante | null>(null);
  private iniziale = '';
  private fatto = false;

  protected readonly suggerimenti = {
    citta: computed(() => this.archivio.citta().map((v) => v.valore)),
    cucine: computed(() => this.archivio.cucine().map((v) => v.valore)),
    tag: computed(() => this.archivio.tag().map((v) => v.valore)),
  };
  protected readonly titolo = computed(() => {
    const nome = this.server()?.nome;
    switch (this.modo()) {
      case 'nuovo': return 'Nuovo ristorante';
      case 'visita': return `Com'è andata da «${nome}»?`;
      case 'modifica': return `Modifica «${nome}»`;
    }
  });
  /** Se c'e' anche quella dell'altro, la propria recensione e' facoltativa. */
  protected readonly recensioneFacoltativa = computed(
    () => this.modo() === 'modifica' && !!this.server()?.recensioni.some((r) => r.utente.username !== this.io().username),
  );
  protected readonly doppione = computed(() => {
    const c = this.campi();
    const nome = normalizza(c?.nome);
    const citta = normalizza(c?.citta);
    if (!nome || !citta) return null;
    return this.archivio.ristoranti()?.find((r) => r.id !== this.server()?.id && normalizza(r.nome) === nome && normalizza(r.citta) === citta) ?? null;
  });
  protected readonly pesoFoto = computed(() => this.foto().reduce((n, f) => n + f.dimensione, 0));

  constructor() {
    if (!this.archivio.ristoranti()) void this.archivio.carica();
    effect(() => {
      this.modo();
      this.id();
      untracked(() => void this.apri());
    });
    // bozza automatica di un ristorante nuovo, senza le foto
    effect((pulisci) => {
      const c = this.campi();
      if (this.modo() !== 'nuovo' || !c) return;
      const timer = setTimeout(() => {
        if (!this.fatto && !this.server() && JSON.stringify(c) !== this.iniziale) scriviBozza({ quando: new Date().toISOString(), campi: c });
      }, 600);
      pulisci(() => clearTimeout(timer));
    });
  }

  ngOnDestroy(): void {
    this.foto().forEach((f) => f.anteprima && URL.revokeObjectURL(f.anteprima));
  }

  // ---------- apertura ----------

  protected async apri(): Promise<void> {
    if (this.modo() === 'nuovo') {
      this.imposta({
        stato: this.stato() === 'DA_PROVARE' ? 'DA_PROVARE' : 'VISITATO', nome: '', citta: '', indirizzo: '', cucina: '', fasciaPrezzo: null,
        dataVisita: this.oggi, tag: [], piatti: [], recensisco: true, mia: MIA_VUOTA,
      });
      return this.proponiBozza();
    }
    this.erroreCaricamento.set('');
    try {
      const r = await this.api.ristorante(Number(this.id()));
      if (this.modo() === 'visita' && r.stato === 'VISITATO') {
        // l'altro l'ha gia' segnato: qui resta solo da aggiungere la propria recensione
        await this.router.navigate(['/modifica', r.id], { queryParams: { sezione: 'mia' }, replaceUrl: true });
        return;
      }
      this.server.set(r);
      this.foto.set(r.foto.map((f) => ({ chiave: f.id, id: f.id, didascalia: f.didascalia ?? '', dimensione: f.dimensione })));
      const mia = recensioneDi(r, this.io().username);
      this.imposta({
        stato: this.modo() === 'visita' ? 'VISITATO' : r.stato,
        nome: r.nome, citta: r.citta, indirizzo: r.indirizzo ?? '', cucina: r.cucina, fasciaPrezzo: r.fasciaPrezzo,
        dataVisita: r.dataVisita ?? this.oggi, tag: r.tag, piatti: r.piatti,
        recensisco: this.modo() === 'visita' || this.sezione() === 'mia' || !!mia,
        mia: mia
          ? { voto: mia.voto, testo: mia.testo, spesa: mia.spesaATesta?.toString().replace('.', ',') ?? '', ciTornerei: mia.ciTornerei }
          : MIA_VUOTA,
      });
      if (this.sezione() === 'mia' || this.modo() === 'visita') setTimeout(() => this.vaiA('voto'), 50);
    } catch (e) {
      this.erroreCaricamento.set(messaggioErrore(e));
    }
  }

  private imposta(c: Campi): void {
    this.campi.set(c);
    this.iniziale = JSON.stringify(c);
  }

  private async proponiBozza(): Promise<void> {
    const bozza = leggiBozza();
    if (!bozza) return;
    const riprendi = await this.avvisi.chiedi({
      titolo: 'Riprendere la bozza?',
      testo: `C'è un ristorante non salvato del ${F.dataOra(bozza.quando)}${bozza.campi.nome ? ` («${bozza.campi.nome}»)` : ''}. Le foto vanno scelte di nuovo.`,
      conferma: 'Riprendi la bozza',
      annulla: 'Ricomincia',
    });
    if (riprendi) this.campi.set(bozza.campi);
    else togliBozza();
  }

  // ---------- modifiche ai campi ----------

  protected cambia(p: Partial<Campi>): void {
    this.campi.update((c) => c && { ...c, ...p });
    this.togliErrori(Object.keys(p));
  }
  protected cambiaMia(p: Partial<Mia>): void {
    this.campi.update((c) => c && { ...c, mia: { ...c.mia, ...p } });
    this.togliErrori(Object.keys(p).map((k) => (k === 'spesa' ? 'spesaATesta' : k)));
  }
  private togliErrori(chiavi: string[]): void {
    this.errori.update((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !chiavi.includes(k))));
  }
  /** "roma" diventa "Roma", o la grafia gia' usata: lo stesso fa il backend. */
  protected sistema(campo: 'citta' | 'cucina', valore: string): void {
    const v = pulisci(valore);
    const usate = campo === 'citta' ? this.suggerimenti.citta() : this.suggerimenti.cucine();
    const maiuscola = v.charAt(0).toUpperCase() + v.slice(1);
    this.cambia({ [campo]: usate.find((x) => x.toLowerCase() === v.toLowerCase()) ?? maiuscola });
  }

  protected aggiungiPiatto(): void {
    this.cambia({ piatti: [...this.campi()!.piatti, { nome: '', consigliato: false }] });
    setTimeout(() => this.pagina.querySelector<HTMLElement>('.dish-row:last-child input')?.focus());
  }
  protected cambiaPiatto(i: number, p: Partial<Piatto>): void {
    this.cambia({ piatti: this.campi()!.piatti.map((x, j) => (j === i ? { ...x, ...p } : x)) });
  }
  protected togliPiatto(i: number): void {
    this.cambia({ piatti: this.campi()!.piatti.filter((_, j) => j !== i) });
  }

  protected async scegliFoto(casella: HTMLInputElement): Promise<void> {
    const scelti = [...(casella.files ?? [])];
    casella.value = '';
    const immagini = scelti.filter((f) => f.type.startsWith('image/'));
    if (immagini.length < scelti.length) this.avvisi.mostra('I file che non sono immagini sono stati scartati.', 'error');
    const posti = LIMITI.foto - this.foto().length;
    if (immagini.length > posti) this.avvisi.mostra(`Massimo ${LIMITI.foto} foto: ne aggiungo ${posti}.`);
    const daFare = immagini.slice(0, posti);
    for (const [i, file] of daFare.entries()) {
      this.elaborazione.set(`Preparo la foto ${i + 1} di ${daFare.length}…`);
      try {
        const blob = await comprimi(file);
        this.foto.update((l) => [...l, { chiave: crypto.randomUUID(), file: blob, anteprima: URL.createObjectURL(blob), didascalia: '', dimensione: blob.size }]);
      } catch (e) {
        this.avvisi.mostra(messaggioErrore(e), 'error');
      }
    }
    this.elaborazione.set('');
  }
  protected spostaFoto(i: number, verso: number): void {
    const l = [...this.foto()];
    [l[i], l[i + verso]] = [l[i + verso], l[i]];
    this.foto.set(l);
  }
  protected togliFoto(i: number): void {
    const f = this.foto()[i];
    if (f.anteprima) URL.revokeObjectURL(f.anteprima);
    this.foto.update((l) => l.filter((x) => x !== f));
  }
  protected didascalia(i: number, didascalia: string): void {
    this.foto.update((l) => l.map((f, j) => (j === i ? { ...f, didascalia } : f)));
  }

  // ---------- salvataggio ----------

  private valida(c: Campi): Record<string, string> {
    const e: Record<string, string> = {};
    if (!pulisci(c.nome)) e['nome'] = 'Inserisci il nome del ristorante.';
    if (!pulisci(c.citta)) e['citta'] = 'Inserisci la città.';
    if (!pulisci(c.cucina)) e['cucina'] = 'Indica il tipo di cucina.';
    if (c.stato === 'VISITATO') {
      if (!c.fasciaPrezzo) e['fasciaPrezzo'] = 'Scegli la fascia di prezzo.';
      if (!c.dataVisita) e['dataVisita'] = 'Inserisci la data della visita.';
      else if (c.dataVisita > oggi()) e['dataVisita'] = 'La data della visita non può essere nel futuro.';
      if (c.recensisco) {
        const n = c.mia.testo.trim().length;
        if (c.mia.voto === null) e['voto'] = 'Scegli un voto da 0,5 a 5 stelle.';
        if (n < LIMITI.testoMin) e['testo'] = `Scrivi almeno ${LIMITI.testoMin} caratteri${n ? ` (ora ${n})` : ''}.`;
        if (Number.isNaN(leggiImporto(c.mia.spesa))) e['spesaATesta'] = 'Scrivi un importo, per esempio 32,50.';
      } else if (!this.recensioneFacoltativa()) {
        e['recensisco'] = 'Serve la tua recensione: per ora è l’unica.';
      }
    }
    return e;
  }

  protected async salva(evento: Event): Promise<void> {
    evento.preventDefault();
    if (this.salvataggio()) return;
    if (this.elaborazione()) return this.avvisi.mostra('Aspetta che le foto siano pronte.');
    this.tagInput()?.conferma();
    const c = this.campi()!;
    const errori = this.valida(c);
    this.errori.set(errori);
    if (Object.keys(errori).length) return this.mostraErrori(errori);

    try {
      this.salvataggio.set('Salvo…');
      const r = await this.sincronizza(c);
      this.fatto = true;
      if (this.modo() === 'nuovo') togliBozza();
      this.avvisi.mostra(c.stato === 'VISITATO' ? 'Recensione salvata' : 'Aggiunto ai posti da provare', 'success');
      const dettaglio = `/ristorante/${r.id}`;
      if (this.percorso.precedente() === dettaglio) history.back();
      else await this.router.navigateByUrl(dettaglio, { replaceUrl: true });
    } catch (e) {
      const campi = Object.fromEntries(
        Object.entries(campiErrore(e)).map(([k, v]) => [k.replace(/^(ristorante|recensione)\./, '').replace(/\[.*$/, ''), v]),
      );
      this.errori.set(campi);
      if (Object.keys(campi).length) this.mostraErrori(campi);
      else this.avvisi.mostra(messaggioErrore(e), 'error');
    } finally {
      this.salvataggio.set('');
    }
  }

  /** Porta il server allo stato del modulo, un passo alla volta. */
  private async sincronizza(c: Campi): Promise<Ristorante> {
    const visitato = c.stato === 'VISITATO';
    const dati: DatiRistorante = {
      nome: pulisci(c.nome), citta: pulisci(c.citta), indirizzo: pulisci(c.indirizzo) || null, cucina: pulisci(c.cucina),
      fasciaPrezzo: c.fasciaPrezzo, dataVisita: visitato ? c.dataVisita : null, tag: c.tag,
      piatti: c.piatti.map((p) => ({ nome: pulisci(p.nome), consigliato: p.consigliato })).filter((p) => p.nome),
    };
    const mia: DatiRecensione | null =
      visitato && c.recensisco
        ? { voto: c.mia.voto!, testo: c.mia.testo.trim(), spesaATesta: leggiImporto(c.mia.spesa), ciTornerei: c.mia.ciTornerei }
        : null;

    let r = this.server();
    if (!r) {
      r = this.salvato(await this.api.crea(c.stato, dati, mia));
    } else {
      const visita = visitato && r.stato === 'DA_PROVARE';
      // la data arriva con la visita, finche' e' "da provare" non si puo' mandare
      const daMandare = visita ? { ...dati, dataVisita: null } : dati;
      if (!uguali(daMandare, datiDi(r))) r = this.salvato(await this.api.modifica(r.id, r.versione, daMandare));
      const attuale = recensioneDi(r, this.io().username);
      if (visita) r = this.salvato(await this.api.segnaVisitato(r.id, c.dataVisita, c.fasciaPrezzo!, mia!));
      else if (mia && !(attuale && uguali(mia, datiRecensioneDi(attuale)))) r = this.salvato(await this.api.salvaRecensione(r.id, mia));
      else if (!mia && attuale) r = this.salvato(await this.api.eliminaRecensione(r.id));
    }
    return this.sincronizzaFoto(r);
  }

  private async sincronizzaFoto(r: Ristorante): Promise<Ristorante> {
    let salvate = r.foto;
    const aggiorna = (foto: Ristorante['foto']) => {
      salvate = foto;
      this.salvato({ ...r, foto });
    };
    for (const f of salvate.filter((s) => !this.foto().some((v) => v.id === s.id))) {
      await this.api.eliminaFoto(f.id);
      aggiorna(salvate.filter((s) => s !== f));
    }
    const nuove = this.foto().filter((f) => !f.id);
    for (const [i, voce] of nuove.entries()) {
      this.salvataggio.set(`Carico la foto ${i + 1} di ${nuove.length}…`);
      const f = await this.api.caricaFoto(r.id, voce.file!, pulisci(voce.didascalia));
      this.foto.update((l) => l.map((x) => (x.chiave === voce.chiave ? { ...x, id: f.id } : x)));
      aggiorna([...salvate, f]);
    }
    const ordine = this.foto().map((f) => ({ id: f.id!, didascalia: pulisci(f.didascalia) || null }));
    if (!uguali(ordine, salvate.map((f) => ({ id: f.id, didascalia: f.didascalia })))) {
      aggiorna(await this.api.riordinaFoto(r.id, ordine));
    }
    return { ...r, foto: salvate };
  }

  private salvato(r: Ristorante): Ristorante {
    this.server.set(r);
    this.archivio.metti(r);
    return r;
  }

  private mostraErrori(errori: Record<string, string>): void {
    const presenti = NOMI.filter(([k]) => errori[k]);
    this.avvisi.mostra(presenti.length ? `Da sistemare: ${presenti.map(([, n]) => n).join(', ')}.` : Object.values(errori)[0], 'error');
    if (presenti.length) setTimeout(() => this.vaiA(presenti[0][0]));
  }
  private vaiA(campo: string): void {
    const el = this.pagina.querySelector<HTMLElement>(`[data-campo="${campo}"]`);
    el?.scrollIntoView({ block: 'center' });
    el?.querySelector<HTMLElement>('input, textarea, [role="slider"], button')?.focus({ preventScroll: true });
  }

  // ---------- uscita ----------

  private modificato(): boolean {
    if (this.fatto || !this.campi()) return false;
    const foto = this.foto().map((f) => [f.id, pulisci(f.didascalia)]);
    const prima = (this.server()?.foto ?? []).map((f) => [f.id, f.didascalia ?? '']);
    return JSON.stringify(this.campi()) !== this.iniziale || !uguali(foto, prima);
  }

  async puoUscire(): Promise<boolean> {
    if (!this.modificato()) return true;
    const si = await this.avvisi.chiedi({
      titolo: 'Scartare le modifiche?',
      testo: 'Le modifiche non salvate andranno perse.',
      conferma: 'Scarta',
      annulla: 'Continua a modificare',
      pericolo: true,
    });
    if (si) {
      this.fatto = true;
      if (this.modo() === 'nuovo') togliBozza();
    }
    return si;
  }
  protected annulla(): void {
    if (this.percorso.precedente()) history.back();
    else void this.router.navigateByUrl(this.id() ? `/ristorante/${this.id()}` : '/');
  }
  @HostListener('window:beforeunload', ['$event'])
  protected chiusura(e: BeforeUnloadEvent): void {
    if (this.modificato()) e.preventDefault();
  }
}

const uguali = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function datiDi(r: Ristorante): DatiRistorante {
  return {
    nome: r.nome, citta: r.citta, indirizzo: r.indirizzo, cucina: r.cucina, fasciaPrezzo: r.fasciaPrezzo, dataVisita: r.dataVisita, tag: r.tag,
    piatti: r.piatti.map((p) => ({ nome: p.nome, consigliato: p.consigliato })),
  };
}
function datiRecensioneDi(r: DatiRecensione): DatiRecensione {
  return { voto: r.voto, testo: r.testo, spesaATesta: r.spesaATesta, ciTornerei: r.ciTornerei };
}

interface Bozza {
  quando: string;
  campi: Campi;
}
function leggiBozza(): Bozza | null {
  try {
    const b = JSON.parse(localStorage.getItem(BOZZA) ?? 'null') as Bozza | null;
    return b?.campi?.mia ? b : null;
  } catch {
    return null;
  }
}
function scriviBozza(b: Bozza): void {
  try {
    localStorage.setItem(BOZZA, JSON.stringify(b));
  } catch {
    /* memoria del browser piena: si perde solo la bozza */
  }
}
function togliBozza(): void {
  localStorage.removeItem(BOZZA);
}
