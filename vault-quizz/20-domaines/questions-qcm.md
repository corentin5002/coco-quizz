---
tags: [questions, qcm, collections, spec]
---

# Questions et modes de collection

Spec donnée par l'utilisateur le 2026-12-22. **Développée**, minuteur compris. Design pensé en priorité pour le mobile, côté hôte comme côté joueurs.

## Modèle d'une question QCM

- Un énoncé, obligatoire.
- Jusqu'à 4 propositions de réponse.
- Au moins une réponse juste, donc plusieurs possibles.
- Une image facultative, pour donner du contexte.

## À la révélation

| Réponse | Bordure | Fond | Texte |
|---|---|---|---|
| Fausse et sélectionnée par le joueur | rouge | teinte de rouge | rouge |
| Juste, sélectionnée ou non | verte | teinte de vert | vert |
| Fausse et non sélectionnée | inchangée | inchangé | inchangé |

Si le joueur a sélectionné une réponse juste : petite animation qui la fait grossir (`scale(1.2)`, effet rebond), avec une explosion de particules jaunes et dorées.

## Description de la réponse

Texte facultatif par question (`answerDescription` dans Payload), affiché sous les réponses à la révélation, pour tous les types de questions. Vide ou composé d'espaces : rien ne s'affiche. À ne pas confondre avec `detail`, la valeur propre à chaque réponse.

## Texte mis en forme

L'énoncé, les réponses et la description de la réponse acceptent le **gras** et l'*italique* (éditeur Lexical de Payload, réglé dans `payload.config.ts`). « &trade; » tapé tel quel devient ™. La valeur ou précision d'une réponse reste un texte simple.

- `utils/richText.ts` transforme le contenu de l'éditeur en morceaux `{text, bold, italic}`, seul format connu du service de jeu et du navigateur. Rejeté : envoyer du HTML, qu'il aurait fallu nettoyer pour éviter les scripts, ou le JSON de Lexical, qui lierait FastAPI à l'éditeur.
- Ajouter une mise en forme demande donc de l'activer dans l'éditeur **et** de l'ajouter à ces morceaux (`game/types.ts`, `engine.py`, `components/ui/RichText/`).
- Payload ne peut pas nommer une question d'après un texte mis en forme : le champ `title`, en lecture seule, est recopié de l'énoncé par `hooks/fillQuestionTitle.ts`. Rejeté : un identifiant à saisir à la main, une étape de plus par question.
- Longueurs (1000 pour l'énoncé et la description, 300 pour une réponse) vérifiées sur le texte sans mise en forme, dans l'admin et par le service de jeu.

## Points

Barème donné par l'utilisateur le 2026-12-22 : une question vaut **12 points**, divisés par le nombre de bonnes réponses (1 → 12, 2 → 6, 3 → 4, 4 → 3). On marque des points sans tout trouver.

- **Une réponse fausse cochée annule une bonne réponse**, sans descendre sous 0. Règle ajoutée par Claude : sans elle, tout cocher rapporte 12 points à coup sûr.
- « Mettre dans l'ordre » : chaque entrée à sa place exacte rapporte sa part. Arrondi au point le plus proche pour 5 et 7 entrées.
- « Tu préfères » : aucun point.
- Code : `GameQuestion.points` dans `back/app/game/engine.py`.

## Décisions prises en développant

- Écran : `interface/src/components/game/Question/`. La question et sa révélation sont le même composant, pour que les couleurs et l'animation s'enchaînent sans changer d'écran.
- **La coche n'apparaît que sur une bonne réponse trouvée par le joueur.** Une bonne réponse qu'il a manquée est verte sans coche, pour distinguer « pas répondu » de « bien répondu ». Une réponse fausse cochée a une croix. L'animation est coupée si le téléphone demande moins de mouvements.
- Le joueur est prévenu quand plusieurs réponses sont possibles.
- Le nombre de propositions et la présence d'une bonne réponse sont vérifiés dès la saisie dans Payload (`utils/validateAnswers.ts`), puis de nouveau par le service de jeu.
- Dans l'admin il n'y a qu'un type « QCM », avec une case « Plusieurs réponses possibles » (`allowsMultiple`). **C'est l'auteur qui décide**, demande de l'utilisateur du 2026-12-23 : la case peut être activée avec une seule bonne réponse, pour ne pas donner d'indice. Rejeté : déduire le mode du nombre de bonnes réponses, comme au départ. Case désactivée avec plusieurs bonnes réponses : refusé à l'enregistrement.

## Images des réponses

Chaque réponse peut avoir une image, en plus de celle de la question. Elle n'est jamais recadrée, quel que soit son format (paysage, portrait, carré). QCM et « Tu préfères » : cartes sur deux colonnes, image au-dessus du texte. « Mettre dans l'ordre » : petite image à gauche du texte.

## Questions « Mettre dans l'ordre »

- De 2 à 7 entrées, saisies dans le bon ordre dans l'admin et mélangées pour les joueurs. **Aucune entrée ne démarre à sa bonne place** : interdire seulement l'ordre exact laissait des listes presque triées, qui semblaient non mélangées. On les range par **glisser-déposer** (`components/game/OrderingList/`, avec dnd-kit, déjà utilisé par Payload). Rejeté : toucher les réponses dans l'ordre, moins visuel.
- Sur téléphone, la poignée à droite déplace tout de suite, le reste de la ligne après un appui court : un glissement rapide fait défiler la page.
- **Chaque déplacement est enregistré**, pour ne rien perdre à la fin du minuteur. L'hôte voit donc « x sur y ont commencé à ranger », pas un nombre de réponses définitives. Un joueur qui ne déplace rien n'a pas répondu.
- Chaque entrée a une **valeur obligatoire** (date, nombre de ventes, de vues, d'abonnés…), en texte libre pour écrire « 25 millions ». Elle ne s'affiche qu'à la révélation.
- À la révélation, le bon ordre s'affiche. Chaque entrée est jugée séparément : verte avec l'animation de réussite, ou rouge avec la place que le joueur lui avait donnée.

## Minuteur

- Chaque collection a une durée par question (60 s par défaut, entre 5 et 600). **C'est l'hôte qui décide**, dans le salon : un interrupteur, activé par défaut, et la durée à côté.
- Changer de collection reprend la durée de la nouvelle, sans réactiver un minuteur coupé.
- À la fin, **la réponse se révèle toute seule**, puis l'hôte passe à la suite quand il veut. Il peut aussi révéler avant la fin.
- Le minuteur tourne côté serveur (`Room` dans `back/app/game/room.py`). Le front reçoit `seconds_left`, une durée et pas une heure, car les horloges des téléphones diffèrent. Son compte à rebours n'est qu'un affichage.

## Ordre des questions

Par défaut, l'ordre de la collection. **C'est l'hôte qui décide** de mélanger, dans le salon, avec un interrupteur sous le minuteur. Le mélange a lieu au lancement, et le réglage reste quand il change de collection. Rejeté : un réglage dans la collection, car le choix dépend de la partie.

## Questions « Tu préfères »

Type `would_you_rather` : un vote, de 2 à 4 choix, sans bonne réponse ni points.

- À la révélation, le pourcentage remplit le fond de chaque choix comme une jauge, avec le nombre de votes à droite et le pourcentage en dessous.
- Le pourcentage est calculé sur les joueurs qui ont voté : ceux qui n'ont pas répondu ne comptent pas.
- Une case « Bonne réponse » cochée avant de changer le type est ignorée.

## Voir aussi

- [[temps-reel]]
- [[design-system-front]]
- [[Questions ecrites QCM]]
- [[MOC-quizz]]
