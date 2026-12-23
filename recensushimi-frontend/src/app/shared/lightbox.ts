import { afterNextRender, Component, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { Foto } from '../core/modelli';
import { FotoImg } from './foto-img';
import { Icona } from './icone';

/** Foto a schermo intero: scorri di lato per cambiare, verso il basso (o Esc) per chiudere. */
@Component({
  selector: 'app-lightbox',
  imports: [FotoImg, Icona],
  template: `
    <dialog #finestra class="lightbox" [attr.aria-label]="'Foto di ' + nome()" (cancel)="$event.preventDefault(); chiudi.emit()"
      (keydown.arrowleft)="vai(indice() - 1)" (keydown.arrowright)="vai(indice() + 1)">
      <div class="lightbox-top">
        <span aria-live="polite">{{ indice() + 1 }} / {{ foto().length }}</span>
        <button type="button" class="btn btn-icon" aria-label="Chiudi" (click)="chiudi.emit()"><app-icona nome="close" /></button>
      </div>
      <div class="lightbox-stage" [style.transform]="scarto() ? 'translateY(' + scarto() + 'px)' : null"
        [style.opacity]="scarto() ? 1 - scarto() / 500 : null" [style.transition]="scarto() ? 'none' : null"
        (pointerdown)="inizio($event)" (pointermove)="muovi($event)" (pointerup)="fine()" (pointercancel)="annulla()">
        <div #pista class="lightbox-track" (scroll)="scorso()">
          @for (f of foto(); track f.id) {
            <div class="lightbox-slide"><app-foto-img class="intera" [id]="f.id" [alt]="f.didascalia ?? nome() + ', foto ' + ($index + 1)" /></div>
          }
        </div>
        @if (foto().length > 1) {
          <button type="button" class="btn btn-icon lightbox-nav prev" aria-label="Foto precedente" [disabled]="indice() === 0" (click)="vai(indice() - 1)"><app-icona nome="chevronLeft" /></button>
          <button type="button" class="btn btn-icon lightbox-nav next" aria-label="Foto successiva" [disabled]="indice() === foto().length - 1" (click)="vai(indice() + 1)"><app-icona nome="chevronRight" /></button>
        }
      </div>
      <div class="lightbox-caption">{{ foto()[indice()].didascalia }}</div>
    </dialog>
  `,
  styleUrl: './lightbox.css',
})
export class Lightbox {
  readonly foto = input.required<Foto[]>();
  readonly nome = input.required<string>();
  readonly parti = input(0);
  readonly chiudi = output<void>();
  protected readonly indice = signal(0);
  protected readonly scarto = signal(0);
  private partenza: { x: number; y: number } | null = null;
  private readonly finestra = viewChild.required<ElementRef<HTMLDialogElement>>('finestra');
  private readonly pista = viewChild.required<ElementRef<HTMLElement>>('pista');

  constructor() {
    afterNextRender(() => {
      this.finestra().nativeElement.showModal();
      this.vai(this.parti(), 'instant');
    });
  }
  protected vai(i: number, come: ScrollBehavior = 'smooth'): void {
    if (i < 0 || i >= this.foto().length) return;
    this.indice.set(i);
    const p = this.pista().nativeElement;
    p.scrollTo({ left: i * p.clientWidth, behavior: come });
  }
  protected scorso(): void {
    const p = this.pista().nativeElement;
    const i = Math.round(p.scrollLeft / Math.max(1, p.clientWidth));
    if (Math.abs(p.scrollLeft - i * p.clientWidth) < 2) this.indice.set(i);
  }
  protected inizio(e: PointerEvent): void {
    this.partenza = { x: e.clientX, y: e.clientY };
  }
  protected muovi(e: PointerEvent): void {
    if (!this.partenza) return;
    const dx = Math.abs(e.clientX - this.partenza.x);
    const dy = e.clientY - this.partenza.y;
    this.scarto.set(dy > 8 && dy > dx * 1.2 ? dy : 0);
  }
  protected fine(): void {
    if (this.scarto() > 90) this.chiudi.emit();
    this.annulla();
  }
  protected annulla(): void {
    this.partenza = null;
    this.scarto.set(0);
  }
}
