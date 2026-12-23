import { Component, model } from '@angular/core';

@Component({
  selector: 'app-interruttore',
  template: `
    <button type="button" class="switch-hit" role="switch" [attr.aria-checked]="attivo()" (click)="attivo.set(!attivo())">
      <span><ng-content /></span>
      <span class="switch" aria-hidden="true" [attr.aria-checked]="attivo()"></span>
    </button>
  `,
  styleUrl: './interruttore.css',
})
export class Interruttore {
  readonly attivo = model.required<boolean>();
}
