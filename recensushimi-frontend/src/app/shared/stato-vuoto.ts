import { Component, input } from '@angular/core';
import { Illustrazione, NomeIllustrazione } from './icone';

@Component({
  selector: 'app-stato-vuoto',
  imports: [Illustrazione],
  template: `
    <section class="empty">
      <app-illustrazione [nome]="arte()" />
      <h2>{{ titolo() }}</h2>
      <ng-content />
    </section>
  `,
  styleUrl: './stato-vuoto.css',
})
export class StatoVuoto {
  readonly titolo = input.required<string>();
  readonly arte = input<NomeIllustrazione>('empty');
}
