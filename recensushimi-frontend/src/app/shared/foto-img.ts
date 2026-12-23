import { Component, DestroyRef, ElementRef, effect, inject, input, signal } from '@angular/core';
import { FotoCache } from '../core/foto';
import { Icona } from './icone';

/** Foto protetta dal login: la scarica solo quando sta per entrare nello schermo. */
@Component({
  selector: 'app-foto-img',
  imports: [Icona],
  template: `
    @if (url(); as u) {
      <img [src]="u" [alt]="alt()" decoding="async" draggable="false" />
    } @else if (errore()) {
      <span class="errore"><app-icona nome="image" /> Foto non disponibile</span>
    }
  `,
  styles: `
    :host { display: block; width: 100%; height: 100%; }
    img { width: 100%; height: 100%; object-fit: cover; user-select: none; animation: appare 200ms both; }
    :host(.intera) img { object-fit: contain; }
    .errore { display: flex; align-items: center; justify-content: center; gap: 6px; height: 100%; color: var(--ink-2); font-size: .85rem; }
    @keyframes appare { from { opacity: 0; } }
  `,
})
export class FotoImg {
  readonly id = input.required<string>();
  readonly alt = input.required<string>();
  protected readonly url = signal<string | null>(null);
  protected readonly errore = signal(false);
  private readonly visibile = signal(false);

  constructor() {
    const cache = inject(FotoCache);
    const vista = new IntersectionObserver(
      (voci) => {
        if (voci.some((v) => v.isIntersecting)) {
          this.visibile.set(true);
          vista.disconnect();
        }
      },
      { rootMargin: '300px' },
    );
    vista.observe(inject<ElementRef<HTMLElement>>(ElementRef).nativeElement);
    inject(DestroyRef).onDestroy(() => vista.disconnect());
    effect((pulisci) => {
      const id = this.id();
      if (!this.visibile()) return;
      let attuale = true;
      pulisci(() => (attuale = false));
      cache.leggi(id).then(
        (u) => attuale && this.url.set(u),
        () => attuale && this.errore.set(true),
      );
    });
  }
}
