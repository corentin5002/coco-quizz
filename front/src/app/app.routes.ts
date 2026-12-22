import { Routes } from '@angular/router';

export const routes: Routes = [
  // Placeholder: "/" renders nothing until the home page exists.
  // pathMatch 'full' is required: with the default 'prefix', '' would match every URL.
  { path: '', pathMatch: 'full', children: [] },
  {
    path: 'component-showcase',
    loadComponent: () =>
      import('./shared/pages/components-showcase/components-showcase').then(
        (m) => m.ComponentsShowcase,
      ),
  },
];
