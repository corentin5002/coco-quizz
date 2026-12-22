---
tags: [domaine, front, design-system, css]
---

# Design system du front

Repris de kasger-money le 2026-12-22. Tokens, polices et mixins viennent de là. C'est une copie, pas une dépendance : les deux projets peuvent diverger.

Fichiers : `front/src/styles/_tokens.scss` et `_fonts.scss`, chargés une seule fois dans `front/src/styles.scss`. Page vitrine : `/component-showcase`.

## Décisions

- **Tokens en CSS custom properties**, pas en variables SCSS : elles traversent l'encapsulation des composants Angular sans import et changent à l'exécution (bascule de thème via `data-theme` sur `<html>`).
- **Deux niveaux** : primitives (`--night-*`, `--haze-*`, `--lime-*`…) puis sémantiques (`--color-*`, `--shadow-*`), redéfinies par thème. Les composants n'utilisent que les sémantiques et les `--cat-*`.
- **Thème sombre par défaut**, thème clair sur `[data-theme="light"]`.
- **Couleurs en OKLCH**, sans hexadécimal : lisible, et le L est perceptuel, contrairement à HSL. Dans toutes les palettes, plus le numéro est élevé, plus la couleur est sombre.
- **Transparences dérivées** avec `oklch(from var(--x) l c h / var(--alpha-…))`. Navigateurs requis : Chrome 119+, Firefox 128+, Safari 18+. À garder en tête ici, parce que les joueurs viennent avec leur propre téléphone.
- **Tailles en `rem`**, avec la valeur en pixels dans le nom : `--space-8` = 8px, `--font-size-14` = 14px.
- **Styles composés en mixins** (`@use 'abstracts' as *`), dans `front/src/styles/abstracts/`. Un composant n'importe jamais `_tokens.scss` ni `_fonts.scss`, qui émettent du CSS.
- **Polices auto-hébergées** dans `front/public/fonts/` : Inter (variable) pour le texte, Chakra Petch pour les titres (`display-*`). Sous-ensemble latin, licence OFL à côté.

## Noms hérités de kasger-money

Certains tokens portent encore un nom de budget. Le rôle réel compte plus que le nom :

- `--color-income` (lime) : couleur d'accent, celle du bouton primaire. `--color-on-income` est le texte posé dessus.
- `--color-expense` (violet) : seconde couleur d'accent.
- `--cat-housing`, `--cat-food`… : onze couleurs vives, à renommer si elles servent dans le quizz.

## Composants

- `Button` (`shared/ui/buttons/button/`) : sélecteur d'attribut `button[quizzButton], a[quizzButton]`, pour que `disabled`, `form` et `aria-label` arrivent au vrai élément. `variant` (`primary` | `secondary` | `ghost`), `size` (`md` | `sm`). `type` vaut `button` par défaut pour ne pas soumettre un formulaire par accident. Icône projetée avec l'attribut `icon`.
- `CategoryChip` (`shared/ui/category-chip/`) : `label` et `color` requis, `href`, `showChevron`, `size`. Défaut connu, repris de kasger-money : `size="sm"` n'a aucun effet, parce que le template pose la classe `category_chip--sm` alors que le SCSS cible `category-chip--sm`.
- `SvgChevron` (`shared/svg/chevron/`) : `svg[svgChevron]`. Une icône = un composant dont l'hôte est le `<svg>`, en `currentColor`. Au-delà de 3 ou 4 icônes, passer à un composant générique ou à une librairie.

- `TextInput` (`shared/ui/text-input/`) : `input[quizzInput]`. Une référence `#name` donne le composant, le champ natif est dans `name.element`. Texte en 16px, sinon iOS zoome au focus.
- `ChoiceList` (`shared/ui/choice-list/`) : choix unique en grandes cartes tactiles (rôle de l'hôte, collection).

Ajouts propres au quizz : `styles/_base.scss` (fond, police et marges de `body`), mixins `page-column` et `panel` dans `styles/abstracts/_layout.scss`, tokens `--color-danger` (erreurs), `--color-right` et `--color-wrong` (révélation des réponses).

**Clavier mobile** : `interactive-widget=resizes-content` dans `index.html` réduit la page quand le clavier s'ouvre, et `TextInput` recentre le champ actif.

## Responsive

**CSS mobile-first** : les styles de base visent le mobile, puis des `@media (min-width: …)` enrichissent pour le desktop. Cible tactile minimale : `--touch-target` (44px).

## Source du design

Design system d'origine « App Comptes » : https://claude.ai/artifact/43ChWviLUoWmaMRiusnXXq. Le front fait foi en cas d'écart.

## Voir aussi

- [[conventions]]
- [[angular-cli]]
- [[MOC-quizz]]
