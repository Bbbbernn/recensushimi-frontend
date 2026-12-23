import { Component, computed, input } from '@angular/core';
import { F } from '../core/formati';

export const STELLA = 'M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.3L12 17.3l-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z';
/** Riempimento di ogni stella: 0, 0.5 o 1. */
export const riempimenti = (voto: number): number[] => [1, 2, 3, 4, 5].map((i) => (voto >= i ? 1 : voto >= i - 0.5 ? 0.5 : 0));

/** Stelle in sola lettura. Il ritaglio della mezza stella (#mezza-stella) e' definito una volta in app.html. */
@Component({
  selector: 'app-stelle',
  template: `
    @for (r of stelle(); track $index) {
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path class="star-empty" [attr.d]="stella" />
        @if (r) {
          <path class="star-fill" [attr.d]="stella" [attr.clip-path]="r === 0.5 ? 'url(#mezza-stella)' : null" />
        }
      </svg>
    }
  `,
  styleUrl: './stelle.css',
  host: { '[class]': "'stars ' + misura()", role: 'img', '[attr.aria-label]': 'etichetta()' },
})
export class Stelle {
  readonly voto = input.required<number | null>();
  readonly misura = input<'sm' | 'md' | 'lg'>('sm');
  protected readonly stella = STELLA;
  private readonly mezzi = computed(() => Math.round((this.voto() ?? 0) * 2) / 2);
  protected readonly stelle = computed(() => riempimenti(this.mezzi()));
  protected readonly etichetta = computed(() => (this.voto() === null ? 'Nessun voto' : `${F.voto(this.mezzi())} su 5 stelle`));
}
