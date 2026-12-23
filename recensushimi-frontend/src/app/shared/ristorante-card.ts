import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { F } from '../core/formati';
import { Ristorante } from '../core/modelli';
import { Confronto } from './confronto';
import { FotoImg } from './foto-img';
import { Icona, Illustrazione } from './icone';
import { Prezzo } from './piccoli';

@Component({
  selector: 'app-ristorante-card',
  imports: [RouterLink, Confronto, FotoImg, Icona, Illustrazione, Prezzo],
  template: `
    @let r = ristorante();
    <article class="card">
      <div class="card-media" [attr.data-foto]="r.id">
        @if (r.foto[0]; as f) {
          <app-foto-img [id]="f.id" [alt]="f.didascalia ?? 'Foto di ' + r.nome" />
        } @else {
          <div class="placeholder"><app-illustrazione nome="placeholder" /></div>
        }
      </div>
      @if (r.foto.length > 1) {
        <span class="card-photos-count"><app-icona nome="image" />{{ r.foto.length }}</span>
      }
      @if (r.mediaCoppia !== null) {
        <div class="cartiglio">
          <strong>{{ F.uno(r.mediaCoppia) }}</strong>
          <span>{{ r.recensioni.length === 2 ? 'media coppia' : 'voto unico' }}</span>
        </div>
      }
      @if (r.opinioniDivergenti) {
        <span class="hanko hanko-mini"><span class="visually-hidden">Opinioni </span>Divergenti</span>
      }
      <div class="card-body">
        <h2 class="card-title"><a [routerLink]="['/ristorante', r.id]">{{ r.nome }}</a></h2>
        <p class="card-meta">
          {{ r.citta }} · {{ r.cucina }}
          @if (r.fasciaPrezzo; as f) {
            · <app-prezzo [fascia]="f" />
          }
          @if (r.dataVisita; as d) {
            <span class="data"> · {{ F.data(d) }}</span>
          }
        </p>
        @if (r.stato === 'DA_PROVARE') {
          <a class="btn btn-secondary btn-sm visita" [routerLink]="['/visita', r.id]"><app-icona nome="check" />Ci siamo stati</a>
        } @else {
          <app-confronto [ristorante]="r" [etichetta]="false" />
        }
        @if (r.tag.length) {
          <p class="card-tag">
            @for (t of r.tag.slice(0, 3); track t) {
              <span>#{{ t }}</span>
            }
            @if (r.tag.length > 3) {
              <span>+{{ r.tag.length - 3 }}</span>
            }
          </p>
        }
      </div>
      <button type="button" class="cuore" [class.pieno]="r.preferito" [attr.aria-pressed]="r.preferito"
        [attr.aria-label]="'Preferito: ' + r.nome" (click)="preferito.emit()"><app-icona nome="heart" [piena]="r.preferito" /></button>
    </article>
  `,
  styleUrl: './ristorante-card.css',
})
export class RistoranteCard {
  readonly ristorante = input.required<Ristorante>();
  readonly preferito = output<void>();
  protected readonly F = F;
}
