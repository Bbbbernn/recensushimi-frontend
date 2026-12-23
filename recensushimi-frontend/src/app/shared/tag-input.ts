import { Component, computed, ElementRef, input, model, signal, viewChild } from '@angular/core';
import { LIMITI } from '../core/modelli';
import { Icona } from './icone';

/** Tag a chip: Invio o virgola per aggiungere. */
@Component({
  selector: 'app-tag-input',
  imports: [Icona],
  template: `
    <div class="tag-input" (click)="campo.focus()">
      @for (t of tag(); track t) {
        <span class="tag-chip">#{{ t }}
          <button type="button" [attr.aria-label]="'Rimuovi il tag ' + t" (click)="togli(t)"><app-icona nome="close" /></button>
        </span>
      }
      <input #campo id="f-tag" type="text" list="elenco-tag" autocapitalize="none" enterkeyhint="done"
        [placeholder]="pieno() ? 'Massimo raggiunto' : 'Scrivi e premi Invio'" [readOnly]="pieno()"
        (keydown)="tasto($event)" (input)="scritto()" (blur)="conferma()" />
      <datalist id="elenco-tag">
        @for (s of suggeriti(); track s) {
          <option [value]="s"></option>
        }
      </datalist>
    </div>
    <div class="field-hint">{{ tag().length }}/{{ massimo }} tag · Invio o virgola per aggiungere</div>
    <div class="field-error" aria-live="polite">{{ errore() }}</div>
  `,
  styleUrl: './tag-input.css',
})
export class TagInput {
  readonly tag = model.required<string[]>();
  readonly suggerimenti = input<string[]>([]);
  protected readonly massimo = LIMITI.tagMassimi;
  protected readonly errore = signal('');
  protected readonly casella = viewChild.required<ElementRef<HTMLInputElement>>('campo');
  protected readonly pieno = computed(() => this.tag().length >= LIMITI.tagMassimi);
  protected readonly suggeriti = computed(() => this.suggerimenti().filter((s) => !this.tag().includes(s)));

  /** Aggiunge quello che e' rimasto scritto nella casella: va chiamato prima di salvare. */
  conferma(): void {
    const el = this.casella().nativeElement;
    if (!el.value.trim()) return;
    const nuovi = [...this.tag()];
    this.errore.set('');
    for (const pezzo of el.value.split(',')) {
      const t = pezzo.replace(/#/g, '').replace(/\s+/g, ' ').trim().toLowerCase().slice(0, LIMITI.tag);
      if (!t) continue;
      if (nuovi.includes(t)) this.errore.set(`Il tag «${t}» c'è già.`);
      else if (nuovi.length < LIMITI.tagMassimi) nuovi.push(t);
    }
    el.value = '';
    this.tag.set(nuovi);
  }
  protected togli(t: string): void {
    this.tag.set(this.tag().filter((x) => x !== t));
  }
  protected scritto(): void {
    if (this.casella().nativeElement.value.includes(',')) this.conferma();
  }
  protected tasto(e: KeyboardEvent): void {
    if (e.key === 'Enter') {
      e.preventDefault();
      this.conferma();
    } else if (e.key === 'Backspace' && !this.casella().nativeElement.value) {
      this.tag.set(this.tag().slice(0, -1));
    }
  }
}
