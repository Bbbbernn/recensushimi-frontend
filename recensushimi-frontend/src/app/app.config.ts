import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, inject, Injectable, isDevMode, provideBrowserGlobalErrorListeners } from '@angular/core';
import { Title } from '@angular/platform-browser';
import {
  ActivatedRouteSnapshot, provideRouter, RouterStateSnapshot, TitleStrategy, withComponentInputBinding, withInMemoryScrolling, withRouterConfig,
  withViewTransitions,
} from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { routes } from './app.routes';
import { interceptorApi } from './core/auth';

@Injectable()
class Titolo extends TitleStrategy {
  private readonly titolo = inject(Title);
  override updateTitle(stato: RouterStateSnapshot): void {
    const t = this.buildTitle(stato);
    this.titolo.setTitle(t ? `${t} · Recensushimi` : 'Recensushimi');
  }
}

/** Id del ristorante se la pagina e' la sua scheda. */
function scheda(r: ActivatedRouteSnapshot): number {
  while (r.firstChild) r = r.firstChild;
  return r.routeConfig?.path === 'ristorante/:id' ? Number(r.params['id']) : 0;
}
/** Nel passaggio elenco-scheda solo la foto di quel ristorante si trasforma: le altre card non vanno coinvolte. */
const fotoInComune = document.head.appendChild(document.createElement('style'));

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([interceptorApi])),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
      // con "computed" annullare l'uscita da un modulo rimette a posto anche la cronologia
      withRouterConfig({ canceledNavigationResolution: 'computed' }),
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: ({ from, to }) => {
          const id = scheda(to) || scheda(from);
          fotoInComune.textContent = id ? `[data-foto="${id}"] { view-transition-name: foto; }` : '';
        },
      }),
    ),
    { provide: TitleStrategy, useClass: Titolo },
    provideServiceWorker('ngsw-worker.js', { enabled: !isDevMode(), registrationStrategy: 'registerWhenStable:30000' }),
  ],
};
