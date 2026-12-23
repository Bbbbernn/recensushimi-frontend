import { ChangeDetectionStrategy, Component, computed, inject, input, ViewEncapsulation } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

/** Tracciati SVG costanti (mai testo dell'utente): per questo l'HTML si puo' considerare sicuro. */
const ICON_PATHS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>',
  sort: '<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>',
  chevronDown: '<path d="M6 9l6 6 6-6"/>',
  chevronLeft: '<path d="M15 18l-6-6 6-6"/>',
  chevronRight: '<path d="M9 18l6-6-6-6"/>',
  back: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  close: '<path d="M18 6L6 18M6 6l12 12"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8.5 8.5"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  alert: '<path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.01"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9l-5.3 2.8 1.1-5.9-4.3-4.1 5.9-.8z"/>',
  tag: '<path d="M3.5 12.5V4h8.5l8.5 8.5-8.5 8.5z"/><circle cx="8" cy="8.5" r="1.4"/>',
  bowl: '<path d="M3 11h18a9 7 0 0 1-18 0z"/><path d="M8 20h8M6 4l12 6M10 3l9 6"/>',
  database: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.5"/><path d="M4.5 5.5v13c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5v-13M4.5 12c0 1.4 3.4 2.5 7.5 2.5s7.5-1.1 7.5-2.5"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
  heart: '<path d="M12 20.5S3.5 15 3.5 9a4.6 4.6 0 0 1 8.5-2.5A4.6 4.6 0 0 1 20.5 9c0 6-8.5 11.5-8.5 11.5z"/>',
  bookmark: '<path d="M6 3.5h12v17l-6-4.5-6 4.5z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 20.5c1-4.5 4.5-6 8-6s7 1.5 8 6"/>',
  euro: '<path d="M18.5 6.5A7 7 0 1 0 18.5 17.5M4 10.5h9M4 13.5h9"/>',
  logout: '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10"/>',
} as const;
export type NomeIcona = keyof typeof ICON_PATHS;

/** "onde" e' un motivo definito una volta in app.html, come il ritaglio della mezza stella. */
const ART = {
  /** testata dell'elenco e schermata d'accesso; il cielo e' lo sfondo CSS */
  quartiere: '<svg viewBox="0 0 390 128" aria-hidden="true"><circle cx="312" cy="45" r="28" fill="#F4EBDA"/><path fill="#35608C" d="M252 60h96a7 7 0 0 1 0 14h-96a7 7 0 0 1 0-14zM300 72h90v13h-90a6.5 6.5 0 0 1 0-13z"/><path fill="#16263D" d="M-3000 116H10v14h-3010z"/><g transform="translate(-1080 0)"><path fill="#16263D" d="M0 104l26-8 6-16h70l8 16 30 8v24H0zM164 110l20-6 5-12h52l6 12 20 6v18H164z"/><path fill="#0E1828" d="M96 128v-14l-12-3 20-8 6-13h58l7 13 22 7v18z"/><path fill="#F3B73C" d="M118 112h11v10h-11zM134 112h11v10h-11z"/></g><g transform="translate(-810 0)"><path fill="#16263D" d="M0 104l26-8 6-16h70l8 16 30 8v24H0zM164 110l20-6 5-12h52l6 12 20 6v18H164z"/><path fill="#0E1828" d="M96 128v-14l-12-3 20-8 6-13h58l7 13 22 7v18z"/><path fill="#F3B73C" d="M118 112h11v10h-11zM134 112h11v10h-11z"/></g><g transform="translate(-540 0)"><path fill="#16263D" d="M0 104l26-8 6-16h70l8 16 30 8v24H0zM164 110l20-6 5-12h52l6 12 20 6v18H164z"/><path fill="#0E1828" d="M96 128v-14l-12-3 20-8 6-13h58l7 13 22 7v18z"/><path fill="#F3B73C" d="M118 112h11v10h-11zM134 112h11v10h-11z"/></g><g transform="translate(-270 0)"><path fill="#16263D" d="M0 104l26-8 6-16h70l8 16 30 8v24H0zM164 110l20-6 5-12h52l6 12 20 6v18H164z"/><path fill="#0E1828" d="M96 128v-14l-12-3 20-8 6-13h58l7 13 22 7v18z"/><path fill="#F3B73C" d="M118 112h11v10h-11zM134 112h11v10h-11z"/></g><path fill="#16263D" d="M0 104l26-8 6-16h70l8 16 30 8v24H0zM164 110l20-6 5-12h52l6 12 20 6v18H164z"/><path fill="#0E1828" d="M250 128v-20l-14-3 22-9 8-18h84l9 18 31 8v24zM96 128v-14l-12-3 20-8 6-13h58l7 13 22 7v18z"/><path fill="#F3B73C" d="M276 106h14v14h-14zM296 106h14v14h-14zM316 106h14v14h-14zM118 112h11v10h-11zM134 112h11v10h-11z"/><path d="M262 96v7M344 96v7" stroke="#F4EBDA" stroke-width="1.5"/><rect x="256" y="103" width="12" height="15" rx="4" fill="#F0593A"/><rect x="338" y="103" width="12" height="15" rx="4" fill="#F0593A"/></svg>',
  placeholder: '<svg viewBox="0 0 136 136" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="68" cy="50" r="27" fill="#F3B73C"/><rect x="-300" y="78" width="736" height="260" fill="url(#onde)"/><path d="M32 62h72a36 27 0 0 1-72 0z" fill="#F4EBDA"/><path d="M56 89h24v5H56z" fill="#F4EBDA"/><path d="M45 25l42 36M58 19l35 42" stroke="#0E1828" stroke-width="3.5" stroke-linecap="round"/></svg>',
  empty: '<svg class="illus" viewBox="0 0 230 170" aria-hidden="true"><circle cx="115" cy="66" r="58" fill="#F4EBDA"/><path d="M40 74h74a8 8 0 0 1 0 16H40a8 8 0 0 1 0-16zM140 40h80a7 7 0 0 1 0 14h-80a7 7 0 0 1 0-14z" fill="#35608C"/><path d="M0 128h230v9H0zM24 137h10v33H24zM196 137h10v33h-10z" fill="#3D5A7A"/><path d="M34 104h62a31 24 0 0 1-62 0z" fill="#7DB4EA"/><path d="M134 104h62a31 24 0 0 1-62 0z" fill="#F6B3C2"/><path d="M104 122l24-5M103 127l26-2" stroke="#F0593A" stroke-width="3" stroke-linecap="round"/></svg>',
  noResults: '<svg class="illus" viewBox="0 0 230 150" aria-hidden="true"><circle cx="115" cy="58" r="50" fill="#23405F"/><path d="M55 70h120a60 50 0 0 1-120 0z" fill="#F4EBDA"/><path d="M96 119h38v8H96z" fill="#F4EBDA"/><path d="M66 78h98" stroke="#F0593A" stroke-width="4" stroke-linecap="round"/><path d="M20 138h190" stroke="#3D5A7A" stroke-width="5"/><path d="M182 124l34-52M192 128l32-50" stroke="#F3B73C" stroke-width="4" stroke-linecap="round"/></svg>',
  chiuso: '<svg class="illus" viewBox="225 40 165 88" aria-hidden="true"><path fill="#16263D" d="M250 128v-20l-14-3 22-9 8-18h84l9 18 31 8v24z"/><path fill="#3D5A7A" d="M276 106h14v14h-14zM296 106h14v14h-14zM316 106h14v14h-14z"/><path d="M262 96v7M344 96v7" stroke="#F4EBDA" stroke-width="1.5"/><rect x="256" y="103" width="12" height="15" rx="4" fill="#56789C"/><rect x="338" y="103" width="12" height="15" rx="4" fill="#56789C"/><path d="M248 48a12 12 0 1 0 11 16.500A11 11 0 0 1 248 48z" fill="#F4EBDA"/></svg>',
} as const;
export type NomeIllustrazione = keyof typeof ART;

@Component({
  selector: 'app-icona',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'icon', 'aria-hidden': 'true', '[innerHTML]': 'svg()' },
})
export class Icona {
  private readonly pulitore = inject(DomSanitizer);
  readonly nome = input.required<NomeIcona>();
  readonly piena = input(false);
  protected readonly svg = computed(() =>
    this.pulitore.bypassSecurityTrustHtml(
      `<svg viewBox="0 0 24 24" fill="${this.piena() ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[this.nome()]}</svg>`,
    ),
  );
}

@Component({
  selector: 'app-illustrazione',
  template: '',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: 'app-illustrazione { display: contents; }',
  host: { 'aria-hidden': 'true', '[innerHTML]': 'svg()' },
})
export class Illustrazione {
  private readonly pulitore = inject(DomSanitizer);
  readonly nome = input.required<NomeIllustrazione>();
  protected readonly svg = computed(() => this.pulitore.bypassSecurityTrustHtml(ART[this.nome()]));
}
