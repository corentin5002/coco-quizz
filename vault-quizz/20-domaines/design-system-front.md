---
tags: [domaine, front, design-system, css]
---

# Design system du front

Repris de kasger-money le 2026-12-22. Tokens, polices et mixins viennent de là. C'est une copie, pas une dépendance : les deux projets peuvent diverger.

Fichiers : `interface/src/styleguide/_tokens.scss` et `_fonts.scss`, chargés une seule fois par `main.scss`. L'admin Payload garde son propre style.

## Décisions

- **Tokens en CSS custom properties**, pas en variables SCSS : elles s'utilisent dans un composant sans import et changent à l'exécution (bascule de thème via `data-theme` sur `<html>`).
- **Deux niveaux** : primitives (`--night-*`, `--haze-*`, `--lime-*`…) puis sémantiques (`--color-*`, `--shadow-*`), redéfinies par thème. Les composants n'utilisent que les sémantiques et les `--cat-*`.
- **Thème sombre par défaut**, thème clair sur `[data-theme="light"]`.
- **Couleurs en OKLCH**, sans hexadécimal : lisible, et le L est perceptuel, contrairement à HSL. Dans toutes les palettes, plus le numéro est élevé, plus la couleur est sombre.
- **Transparences dérivées** avec `oklch(from var(--x) l c h / var(--alpha-…))`. Navigateurs requis : Chrome 119+, Firefox 128+, Safari 18+. À garder en tête ici, parce que les joueurs viennent avec leur propre téléphone.
- **Tailles en `rem`**, avec la valeur en pixels dans le nom : `--space-8` = 8px, `--font-size-14` = 14px.
- **Styles composés en mixins** (`@use '../../../styleguide/abstracts' as *`), dans `interface/src/styleguide/abstracts/`. Un composant n'importe jamais `_tokens.scss` ni `_fonts.scss`, qui émettent du CSS.
- **Polices auto-hébergées** dans `interface/public/fonts/` : Inter (variable) pour le texte, Chakra Petch pour les titres (`display-*`). Sous-ensemble latin, licence OFL à côté.

## Noms hérités de kasger-money

Certains tokens portent encore un nom de budget. Le rôle réel compte plus que le nom :

- `--color-income` (lime) : couleur d'accent, celle du bouton primaire. `--color-on-income` est le texte posé dessus.
- `--color-expense` (violet) : seconde couleur d'accent.
- `--cat-housing`, `--cat-food`… : onze couleurs vives, à renommer si elles servent dans le quizz.

## Composants (`interface/src/components/ui/`)

- `Button` et `ButtonLink` : `variant` (`primary` | `secondary` | `ghost`), `size` (`md` | `sm`). `type` vaut `button` par défaut pour ne pas soumettre un formulaire par accident.
- `TextInput` : texte en 16px, sinon iOS zoome au focus. Se recentre quand le clavier s'ouvre.
- `Switch` : interrupteur, une case à cocher native en dessous.
- `ChoiceList` : choix unique en grandes cartes tactiles (rôle de l'hôte, collection).

Les styles sont globaux, contrairement à Angular : le nom de bloc BEM doit être unique, les `@keyframes` aussi.

Ajouts propres au quizz : `_base.scss` (fond, police et marges de `body`), mixins `page-column`, `panel` et `screen` dans `abstracts/_layout.scss`, tokens `--color-danger` (erreurs), `--color-right` et `--color-wrong` (révélation des réponses).

**Clavier mobile** : `interactiveWidget: 'resizes-content'` dans le layout réduit la page quand le clavier s'ouvre.

## Responsive

**CSS mobile-first** : les styles de base visent le mobile, puis des `@media (min-width: …)` enrichissent pour le desktop. Le mixin `desktop` (à partir de 60rem) affiche le classement à côté de la question. Cible tactile minimale : `--touch-target` (44px).

## Source du design

Design system d'origine « App Comptes » : https://claude.ai/artifact/43ChWviLUoWmaMRiusnXXq. Le front fait foi en cas d'écart.

## Voir aussi

- [[conventions]]
- [[MOC-quizz]]
