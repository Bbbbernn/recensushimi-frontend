import { Component, computed, ElementRef, input, model, viewChild } from '@angular/core';
import { F } from '../core/formati';
import { riempimenti, STELLA } from './stelle';

/** Selettore a mezze stelle: tocco, trascinamento e tastiera. */
@Component({
  selector: 'app-stelle-input',
  template: `
    <div class="star-input" [class.invalid]="invalido()">
      <div #pista class="star-input-track" role="slider" tabindex="0" aria-valuemin="0.5" aria-valuemax="5"
        [attr.aria-label]="etichetta()" [attr.aria-valuenow]="voto()" [attr.aria-valuetext]="testo()"
        (pointerdown)="premi($event)" (pointermove)="trascina($event)" (pointerup)="attivo = false"
        (pointercancel)="attivo = false" (keydown)="tasto($event)">
        @for (r of stelle(); track $index) {
          <span class="s">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path class="star-empty" [attr.d]="stella" />
              @if (r) {
                <path class="star-fill" [attr.d]="stella" [attr.clip-path]="r === 0.5 ? 'url(#mezza-stella)' : null" />
              }
            </svg>
          </span>
        }
      </div>
      <div class="star-input-label" aria-hidden="true">
        @if (voto(); as v) {
          <strong>{{ F.voto(v) }} / 5</strong><span>{{ F.parolaVoto(v) }}</span>
        } @else {
          <strong>– / 5</strong><span>Tocca o trascina sulle stelle</span>
        }
      </div>
    </div>
  `,
  styleUrl: './stelle-input.css',
})
export class StelleInput {
  readonly voto = model.required<number | null>();
  readonly etichetta = input('Voto');
  readonly invalido = input(false);
  protected readonly F = F;
  protected readonly stella = STELLA;
  protected attivo = false;
  private readonly pista = viewChild.required<ElementRef<HTMLElement>>('pista');
  protected readonly stelle = computed(() => riempimenti(this.voto() ?? 0));
  protected readonly testo = computed(() => {
    const v = this.voto();
    return v === null ? 'Nessun voto' : `${F.voto(v)} stelle su 5, ${F.parolaVoto(v)}`;
  });

  protected premi(e: PointerEvent): void {
    if (e.button > 0) return;
    this.attivo = true;
    this.pista().nativeElement.setPointerCapture(e.pointerId);
    this.daPuntatore(e);
  }
  protected trascina(e: PointerEvent): void {
    if (this.attivo) this.daPuntatore(e);
  }
  protected tasto(e: KeyboardEvent): void {
    const v = this.voto();
    const nuovi: Record<string, number> = {
      ArrowRight: (v ?? 0) + 0.5, ArrowUp: (v ?? 0) + 0.5, ArrowLeft: (v ?? 1) - 0.5, ArrowDown: (v ?? 1) - 0.5, Home: 0.5, End: 5,
    };
    if (e.key in nuovi) {
      e.preventDefault();
      this.imposta(nuovi[e.key]);
    }
  }
  private daPuntatore(e: PointerEvent): void {
    const r = this.pista().nativeElement.getBoundingClientRect();
    this.imposta(Math.ceil(((e.clientX - r.left) / r.width) * 10) / 2);
  }
  private imposta(v: number): void {
    this.voto.set(Math.min(5, Math.max(0.5, v)));
  }
}
