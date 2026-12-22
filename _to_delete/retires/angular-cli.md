---
tags: [apprentissage, angular, front, cheatsheet]
---

# Angular CLI : commandes utiles

Toutes les commandes se lancent depuis `front/`. Le CLI est installé localement dans le projet, d'où le préfixe `npx` (sans `npx`, il faut un `ng` installé globalement). Vérifié sur Angular CLI 22.2 le 2026-11-25.

## Créer un composant

```bash
npx ng generate component shared/ui/amount-badge
npx ng g c shared/ui/amount-badge          # forme courte, identique
npx ng g c shared/ui/amount-badge -d       # --dry-run : affiche ce qui serait créé, n'écrit rien
```

- Le chemin est relatif à `src/app/`. Le dernier segment devient le nom du composant : dossier `amount-badge/`, fichiers `amount-badge.{ts,html,scss,spec.ts}`, classe `AmountBadge`, sélecteur `quizz-amount-badge`.
- Nommage : **kebab-case** pour les fichiers, dossiers et sélecteurs (`example-button`, `quizz-example-button`), **PascalCase** pour la classe (`ExampleButton`). Le CLI convertit tout seul : `example_button` et `exampleButton` donnent tous les deux `example-button/` (vérifié en dry-run).
- Le SCSS est choisi par défaut grâce à `angular.json` (`schematics` → `style: scss`).
- Par défaut en v22 : composant **standalone** et détection de changements **`OnPush`**.

Options utiles :

| Option | Effet |
|---|---|
| `-d`, `--dry-run` | simulation, à utiliser avant toute génération en cas de doute sur le chemin |
| `--skip-tests` | pas de fichier `.spec.ts` |
| `-t`, `--inline-template` | template dans le `.ts` (pour les tout petits composants) |
| `-s`, `--inline-style` | styles dans le `.ts` |
| `--flat` | pas de sous-dossier, fichiers créés directement dans le chemin donné |
| `-b`, `--display-block` | ajoute `:host { display: block; }` (un élément Angular est `inline` par défaut) |
| `--selector` | sélecteur personnalisé au lieu de `quizz-<nom>` |

Composant en un seul fichier (template et styles dans le `.ts`), le test reste à part :

```bash
npx ng g c shared/ui/category-chip -t -s    # crée seulement category-chip.ts + category-chip.spec.ts (vérifié en dry-run)
```

- Les styles en ligne acceptent le SCSS grâce à `"inlineStyleLanguage": "scss"` dans `angular.json`.
- Pour en faire le comportement par défaut : `"inlineTemplate": true, "inlineStyle": true` dans `angular.json` → `schematics` → `@schematics/angular:component`.
- Le `.spec.ts` est toujours un fichier séparé (seul `--skip-tests` le supprime). Le garder.
- Repère : en ligne pour un petit composant (template et styles d'une quinzaine de lignes chacun au maximum), fichiers séparés au-delà. Aucune commande ne convertit un composant existant d'un format à l'autre : il faut déplacer le contenu à la main.

Autres générateurs utiles avec la même logique : `ng g s` (service), `ng g p` (pipe), `ng g i` (interface), `ng g d` (directive), `ng g g` (guard).

## Renommer / déplacer un composant

**Il n'existe pas de commande de renommage ni de déplacement dans le CLI Angular** (ni `ng rename` ni `ng move` ; `ng generate` ne fait que créer). Il faut le faire soit à la main, soit avec le refactoring de l'éditeur.

Exemple : `shared/ui/button/` (classe `Button`) devient `shared/ui/buttons/transaction-button/` (classe `TransactionButton`).

### Option A : composant encore vide → régénérer

Le plus simple tant qu'il n'y a rien dedans :

```bash
npx ng g c shared/ui/buttons/transaction-button
git rm -r src/app/shared/ui/button
```

### Option B : composant déjà écrit → déplacer à la main

```bash
cd src/app/shared/ui
mkdir -p buttons
git mv button buttons/transaction-button        # git mv keeps the file history
cd buttons/transaction-button
for ext in ts html scss spec.ts; do git mv "button.$ext" "transaction-button.$ext"; done
```

Puis, à la main, la checklist (c'est ce qu'on oublie toujours) :

1. Dans `transaction-button.ts` : classe `Button` → `TransactionButton`, `selector: 'quizz-button'` → `'quizz-transaction-button'`, `templateUrl` et `styleUrl` → `./transaction-button.html` / `.scss`.
2. Dans `transaction-button.spec.ts` : chemin d'import, nom de classe, libellé du `describe`.
3. Dans chaque composant parent : chemin d'import, nom de classe dans `imports: [...]`, et **balise dans le template** `<quizz-button>` → `<quizz-transaction-button>`.
4. Vérifier qu'il ne reste rien, puis compiler :

```bash
grep -rnE "quizz-button|ui/button'|\bButton\b" src/
npx ng build
```

### Option C : refactoring de l'éditeur

- **WebStorm** : clic droit → *Refactor → Rename* sur le fichier ou la classe, *Refactor → Move* sur le dossier. Il met à jour les imports TS.
- **VS Code** : déplacer ou renommer un fichier dans l'explorateur met à jour les imports TS (réglage `typescript.updateImportsOnFileMove.enabled`) ; `F2` sur la classe renomme ses usages TS.
- Dans les deux cas, **le sélecteur dans les templates HTML n'est pas un import TS** : le vérifier avec le `grep` ci-dessus et terminer par `npx ng build`, qui échoue si une balise inconnue traîne.

## Lancer / vérifier

```bash
npx ng serve      # serveur de dev avec rechargement à chaud (http://localhost:4200)
npx ng build      # compilation complète : attrape les erreurs de template et d'import
npx ng test       # tests unitaires (vitest)
```

## Voir aussi

- [[design-system-front]]
- [[MOC-quizz]]
