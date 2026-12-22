import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./pages/hub/hub').then((m) => m.Hub),
  },
  {
    // Shared by the host with the players: changing it breaks the links already sent.
    path: 'partie/:code',
    loadComponent: () => import('./pages/game/game').then((m) => m.GamePage),
  },
  {
    path: 'component-showcase',
    loadComponent: () =>
      import('./shared/pages/components-showcase/components-showcase').then(
        (m) => m.ComponentsShowcase,
      ),
  },
  { path: '**', redirectTo: '' },
];
