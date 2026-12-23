import { Component, computed, input } from '@angular/core';
import { F } from '../core/formati';
import { recensioneDi, Ristorante, UTENTI } from '../core/modelli';
import { Avatar } from './piccoli';

/** I due voti a confronto, con la distanza fra uno e l'altro. */
@Component({
  selector: 'app-confronto',
  imports: [Avatar],
  template: `
    <div class="compare">
      <div class="compare-row">
        @for (v of voti(); track v.utente.username) {
          <span class="compare-who" [style.order]="$first ? 0 : 2">
            <app-avatar [utente]="v.utente" />
            <span class="visually-hidden">{{ v.utente.nome }}: </span>
            @if (v.voto !== null) {
              {{ F.voto(v.voto) }}
            } @else {
              <span class="val-none">manca</span>
            }
          </span>
        }
        <span class="compare-track" aria-hidden="true" style="order: 1">
          @if (distanza(); as d) {
            <span class="compare-span" [class.divergent]="ristorante().opinioniDivergenti" [style.left.%]="d.da" [style.width.%]="d.larga"></span>
          }
          @for (v of voti(); track v.utente.username) {
            @if (v.voto !== null) {
              <span [class]="'compare-dot ' + v.utente.username" [style.left.%]="v.voto * 20"></span>
            }
          }
        </span>
      </div>
      @if (etichetta() && accordo(); as a) {
        <span [class]="'compare-label ' + a.classe">{{ a.testo }}</span>
      }
    </div>
  `,
  styleUrl: './confronto.css',
})
export class Confronto {
  readonly ristorante = input.required<Ristorante>();
  readonly etichetta = input(true);
  protected readonly F = F;
  protected readonly voti = computed(() =>
    UTENTI.map((utente) => ({ utente, voto: recensioneDi(this.ristorante(), utente.username)?.voto ?? null })),
  );
  protected readonly distanza = computed(() => {
    const [a, b] = this.voti().map((v) => v.voto);
    return a === null || b === null ? null : { da: Math.min(a, b) * 20, larga: Math.abs(a - b) * 20 };
  });
  protected readonly accordo = computed(() => {
    const d = this.ristorante().divergenza;
    if (d === null) return null;
    if (d === 0) return { testo: "D'accordissimo", classe: 'agree' };
    const quanto = ` · ${F.voto(d)} ${d === 1 ? 'stella' : 'stelle'} di distanza`;
    return this.ristorante().opinioniDivergenti
      ? { testo: 'Opinioni divergenti' + quanto, classe: 'divergent' }
      : { testo: "Più o meno d'accordo" + quanto, classe: '' };
  });
}
