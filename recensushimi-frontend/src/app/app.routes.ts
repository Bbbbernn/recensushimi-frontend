import { inject } from '@angular/core';
import { CanDeactivateFn, Routes } from '@angular/router';
import { Auth, soloAutenticati } from './core/auth';
import type { Modulo } from './pages/modulo/modulo';

/** "Scartare le modifiche?" quando si esce da un modulo non salvato, anche col tasto indietro. Se il login e' scaduto non trattiene. */
const modificheSalvate: CanDeactivateFn<Modulo> = (modulo) => inject(Auth).token === null || modulo.puoUscire();

const modulo = () => import('./pages/modulo/modulo').then((m) => m.Modulo);

export const routes: Routes = [
  { path: 'login', title: 'Entra', loadComponent: () => import('./pages/login/login').then((m) => m.Login) },
  {
    path: '',
    canActivateChild: [soloAutenticati],
    children: [
      { path: '', title: 'Ristoranti', loadComponent: () => import('./pages/home/home').then((m) => m.Home) },
      { path: 'ristorante/:id', title: 'Ristorante', loadComponent: () => import('./pages/dettaglio/dettaglio').then((m) => m.Dettaglio) },
      { path: 'nuovo', title: 'Nuovo ristorante', loadComponent: modulo, canDeactivate: [modificheSalvate], data: { modo: 'nuovo' } },
      { path: 'modifica/:id', title: 'Modifica', loadComponent: modulo, canDeactivate: [modificheSalvate], data: { modo: 'modifica' } },
      { path: 'visita/:id', title: 'Ci siamo stati', loadComponent: modulo, canDeactivate: [modificheSalvate], data: { modo: 'visita' } },
      { path: 'statistiche', title: 'Statistiche', loadComponent: () => import('./pages/statistiche/statistiche').then((m) => m.PaginaStatistiche) },
      { path: 'impostazioni', title: 'Impostazioni', loadComponent: () => import('./pages/impostazioni/impostazioni').then((m) => m.Impostazioni) },
    ],
  },
  { path: '**', redirectTo: '' },
];
