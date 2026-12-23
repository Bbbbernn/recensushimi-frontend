import { Component, computed, DestroyRef, ElementRef, inject, input, signal } from '@angular/core';

export interface Colonna {
  etichetta: string;
  /** letta dagli screen reader e mostrata toccando la colonna */
  descrizione: string;
  valori: { numero: number; classe: string }[];
}

/** Barre verticali, una o piu' per colonna, disegnate alla larghezza reale. */
@Component({
  selector: 'app-grafico',
  template: `
    @let g = disegno();
    <svg class="chart-svg" [attr.viewBox]="'0 0 ' + g.larga + ' ' + g.alta" role="img" [attr.aria-label]="titolo()">
      @for (t of g.tacche; track t.v) {
        <line class="grid-line" [attr.x1]="g.sx" [attr.x2]="g.larga" [attr.y1]="t.y" [attr.y2]="t.y" />
        <text [attr.x]="g.sx - 6" [attr.y]="t.y + 4" text-anchor="end">{{ t.v }}</text>
      }
      @for (c of g.colonne; track $index) {
        <g class="col" [class.scelta]="scelta() === $index" (pointerenter)="scelta.set($index)" (pointerleave)="scelta.set(null)" (click)="scelta.set($index)">
          <rect class="hit" [attr.x]="c.x" y="0" [attr.width]="c.larga" [attr.height]="g.alta"></rect>
          @for (b of c.barre; track $index) {
            <path [class]="b.classe" [attr.d]="b.d" />
          }
          <text [attr.x]="c.x + c.larga / 2" [attr.y]="g.alta - 8" text-anchor="middle">{{ c.etichetta }}</text>
        </g>
      }
    </svg>
    <p class="nota" aria-hidden="true">{{ scelta() === null ? 'Tocca una colonna per il dettaglio' : colonne()[scelta()!].descrizione }}</p>
  `,
  styleUrl: './grafico.css',
})
export class Grafico {
  readonly titolo = input.required<string>();
  readonly colonne = input.required<Colonna[]>();
  protected readonly scelta = signal<number | null>(null);
  private readonly larghezza = signal(340);

  constructor() {
    const misura = new ResizeObserver(([v]) => v.contentRect.width && this.larghezza.set(Math.round(v.contentRect.width)));
    misura.observe(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
    inject(DestroyRef).onDestroy(() => misura.disconnect());
  }

  protected readonly disegno = computed(() => {
    const larga = this.larghezza();
    const alta = Math.min(230, Math.max(170, larga * 0.42));
    const sx = 24;
    const sopra = 10;
    const base = alta - 26;
    const colonne = this.colonne();
    const picco = Math.max(1, ...colonne.flatMap((c) => c.valori.map((v) => v.numero)));
    const massimo = picco === 1 ? 1 : Math.ceil(picco / 2) * 2;
    const y = (v: number) => base - (v / massimo) * (base - sopra);
    const passo = (larga - sx) / colonne.length;
    const n = Math.max(1, ...colonne.map((c) => c.valori.length));
    const barra = Math.min(26, (passo * 0.76 - 2 * (n - 1)) / n);
    return {
      larga, alta, sx,
      tacche: (massimo === 1 ? [0, 1] : [0, massimo / 2, massimo]).map((v) => ({ v, y: y(v) })),
      colonne: colonne.map((c, i) => {
        const x = sx + i * passo;
        const da = x + (passo - (barra * n + 2 * (n - 1))) / 2;
        return {
          x, larga: passo, etichetta: c.etichetta,
          barre: c.valori.filter((v) => v.numero > 0 || n > 1).map((v, j) => ({ classe: v.classe, d: v.numero ? rettangolo(da + j * (barra + 2), y(v.numero), barra, base) : '' })),
        };
      }),
    };
  });
}

/** Rettangolo con gli angoli arrotondati solo in alto. */
function rettangolo(x: number, y: number, l: number, base: number): string {
  const r = Math.min(4, l / 2, base - y);
  return `M${x},${base}V${y + r}Q${x},${y} ${x + r},${y}H${x + l - r}Q${x + l},${y} ${x + l},${y + r}V${base}Z`;
}
