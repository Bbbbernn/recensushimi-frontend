import { afterNextRender, Component, ElementRef, input, OnDestroy, output, viewChild } from '@angular/core';
import { Icona } from './icone';

let contatore = 0;

/** Finestra di dialogo nativa: focus, Esc e blocco dello sfondo li gestisce il browser. I bottoni vanno nello slot [azioni]. */
@Component({
  selector: 'app-modale',
  imports: [Icona],
  template: `
    <dialog #finestra class="modal" [class.sheet]="foglio()" [attr.aria-labelledby]="id"
      (cancel)="$event.preventDefault(); chiudi.emit()" (pointerdown)="sfondo($event)">
      <div class="modal-head">
        <h2 [id]="id">{{ titolo() }}</h2>
        <button type="button" class="btn btn-ghost btn-icon" aria-label="Chiudi" (click)="chiudi.emit()"><app-icona nome="close" /></button>
      </div>
      <div class="modal-body"><ng-content /></div>
      <div class="modal-actions"><ng-content select="[azioni]" /></div>
    </dialog>
  `,
  styleUrl: './modale.css',
})
export class Modale implements OnDestroy {
  readonly titolo = input.required<string>();
  readonly foglio = input(false);
  /** false nelle conferme distruttive: un tocco fuori non deve decidere niente */
  readonly chiudiFuori = input(true);
  readonly chiudi = output<void>();
  protected readonly id = `modale-${contatore++}`;
  private readonly aperturaDa = document.activeElement as HTMLElement | null;
  private readonly finestra = viewChild.required<ElementRef<HTMLDialogElement>>('finestra');

  constructor() {
    afterNextRender(() => {
      const d = this.finestra().nativeElement;
      d.showModal();
      d.querySelector<HTMLElement>('[data-focus]')?.focus();
    });
  }

  ngOnDestroy(): void {
    // togliere un <dialog> dal DOM non riporta il focus dov'era
    if (this.aperturaDa?.isConnected) this.aperturaDa.focus({ preventScroll: true });
  }
  protected sfondo(e: PointerEvent): void {
    if (this.chiudiFuori() && e.target === this.finestra().nativeElement) this.chiudi.emit();
  }
}
