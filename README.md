# 🏋️ Programme Sportif — Reprise

Application web de suivi de programme sportif : planning hebdomadaire et carnet de séances de musculation.

## Profil

- 45 ans (né en 1981), ~72 kg (balance Garmin, déc. 2026)
- Objectif : recomposition — prise de muscle + perte de masse grasse
- Santé : bas du dos et épaules en amélioration (rester léger sur le soulevé de terre jambes tendues) · tension du psoas droit (pas de relevés de jambes ni de crunchs, voir la routine matinale)
- FCmax : 200 bpm (194 observés)

## Planning hebdomadaire

Programme « PPL — Semaine équilibrée », identique à la collection Lyfta du même nom.

| Jour | Séance |
|------|--------|
| Lundi | 🏋️ Salle — Tirage (dos, arrière d'épaule, biceps, lombaires) + 15 min vélo |
| Mardi | 🚶 Récup active — routine matinale + 8 000-10 000 pas |
| Mercredi | 🏋️ Salle — Poussée (pectoraux, épaules, triceps) + 15 min vélo |
| Jeudi | 🚶 Récup active — routine matinale + 8 000-10 000 pas |
| Vendredi | 🚣 Salle — Cardio doux (rameur 15' · vélo 15' · elliptique 10', FC 140-155) |
| Samedi | 🦵 Salle — Jambes & gainage |
| Dimanche | 🌲 Optionnel — footing course/marche < 150 bpm, natation ou vélo/rando |

**Progression** : rester dans la fourchette de répétitions (8-12 en général) ; quand
toutes les séries atteignent le haut de la fourchette → +2,5 kg (haut du corps) /
+5 kg (jambes) la séance suivante. Dans le carnet, `charge_s12` est la charge
actuelle et `charge_s34` le prochain palier.

## Fonctionnalités

- **Planning** : agenda hebdomadaire avec navigation entre les semaines
- **Carnet** : suivi des séances de musculation avec cases à cocher par série, saisie des charges, sauvegarde locale
- **Catalogue d'exercices** : chaque exercice peut être remplacé, ajouté ou retiré. Les remplacements ne proposent que des exercices du **même groupe musculaire** → la séance reste cohérente. La composition personnalisée est mémorisée par séance.
- **Progression** : vue de dataviz (Chart.js) sur l'historique complet lu depuis Google Sheets — progression des charges par exercice, volume par séance, assiduité hebdomadaire et taux de complétion.

## Utilisation

Ouvrir `index.html` dans un navigateur. Aucune dépendance, aucun build nécessaire.

Les données de séances sont sauvegardées dans le `localStorage` du navigateur.

## Enregistrement dans Google Sheets (optionnel)

En plus de la sauvegarde locale, chaque séance sauvegardée peut être envoyée
dans un Google Sheet (une ligne par série). Configuration en une fois :

1. Crée un **Google Sheet** vide.
2. Dans ce Sheet : menu **Extensions → Apps Script**.
3. Colle le contenu de [`apps-script.gs`](apps-script.gs) (remplace le code par
   défaut), puis **Enregistre**.
4. **Déployer → Nouveau déploiement → type « Application Web »** :
   - *Exécuter en tant que* : **Moi**
   - *Qui a accès* : **Tout le monde**
5. Copie l'**URL de l'application web** (elle finit par `/exec`).
6. Ouvre [`app.js`](app.js) et colle-la dans :
   ```js
   const GOOGLE_SHEET_URL = "https://script.google.com/macros/s/……/exec";
   ```

Vérification : ouvre l'URL `/exec` dans un navigateur — tu dois voir
`{"status":"ok",…}`. La sauvegarde locale continue de fonctionner même si
l'envoi vers Google Sheets échoue (hors-ligne, etc.).

> Si tu modifies `apps-script.gs` plus tard, utilise **Déployer → Gérer les
> déploiements** pour mettre à jour le déploiement existant (garde la même URL).

## Catalogue d'exercices dans Google Sheet

Le catalogue (liste de tous les exercices disponibles, par groupe musculaire)
peut être géré directement dans le Google Sheet, dans un onglet **`Catalogue`** :

1. Dans l'éditeur Apps Script, sélectionne la fonction **`seedCatalogue`** dans
   la liste en haut, puis clique **▶ Exécuter** (autorise l'accès la 1re fois).
   → l'onglet `Catalogue` est créé et pré-rempli.
2. Édite librement cet onglet pour **ajouter / modifier / supprimer** des
   exercices. Colonnes : `id`, `categorie` (`poussee`, `tirage`, `jambes` ou `both`),
   `groupe`, `nom`, `machine`, `muscle`, `sets`, `reps`, `charge_s12`,
   `charge_s34`, `repos`, `conseils`.
   - L'`id` doit être **unique** (sans espace, ex. `chest-press-2`).
   - Le `groupe` détermine les alternatives proposées lors d'un remplacement.
3. L'appli lit ce catalogue au démarrage et le met en cache (fonctionne ensuite
   hors-ligne). Si l'onglet `Catalogue` est absent ou vide, un catalogue intégré
   par défaut est utilisé.

> La composition de chaque séance (exercices choisis) est mémorisée dans le
> navigateur (`localStorage`), pas dans le Sheet. Le bouton **« Composition par
> défaut »** rétablit la séance d'origine.

## Vue Progression (dataviz)

L'onglet **📊 Progression** lit l'historique complet des séances depuis Google
Sheets (onglet `Séances`) et affiche quatre graphiques (Chart.js) :

- **Progression des charges** — charge max par séance pour un exercice choisi.
- **Volume par séance** — Σ (charge × répétitions) des séries validées.
- **Assiduité** — nombre de séances par semaine.
- **Taux de complétion** — % de séries validées par séance.

Les données sont mises en cache localement : le dernier état connu reste visible
hors-ligne. Le bouton **« Actualiser »** force un rechargement depuis le Sheet.

> Nécessite que `GOOGLE_SHEET_URL` soit configuré et que le script soit
> (re)déployé avec la dernière version d'`apps-script.gs` (endpoint `sessions`).
> La qualité des courbes de charge dépend de la saisie des charges dans le Carnet.

## Import automatique depuis Lyfta

Les séances notées dans **Lyfta** peuvent être ajoutées automatiquement dans
l'onglet `Séances` du Sheet (une ligne par série de travail, échauffements exclus) :
l'onglet **Progression** de l'appli les affiche alors avec les autres. Tout se passe
dans `apps-script.gs`, la clé API n'apparaît ni dans le code ni dans l'appli.

1. Colle la dernière version d'`apps-script.gs` dans l'éditeur Apps Script.
2. Génère une clé sur `my.lyfta.app/community/api`.
3. ⚙️ **Paramètres du projet → Propriétés du script → Ajouter** :
   `LYFTA_API_KEY` = ta clé.
4. Exécute **`reprendreHistoriqueLyfta`** une fois : toutes les séances Lyfta sont
   importées (autorise l'accès externe à la première exécution).
5. Exécute **`installerImportQuotidien`** une fois : `importLyfta` tournera chaque
   soir vers 22 h et ajoutera les nouvelles séances (fenêtre des 21 derniers jours).

Les séances déjà importées sont mémorisées (propriété `LYFTA_IMPORTED_IDS`) :
relancer ne crée pas de doublon. Les lignes importées ont `lyfta:<id>` dans la
colonne Horodatage et `Lyfta` comme machine ; la colonne « Reps cible » contient les
répétitions réellement faites. Les exercices de cardio sont ignorés (suivis par
Garmin). Pour éviter les doublons, ne note pas la même séance dans Lyfta **et**
dans le carnet de l'appli.

## Mise à jour du programme (déc. 2026)

Le catalogue intégré (`app.js`) et `seedCatalogue()` (`apps-script.gs`) contiennent
le programme « PPL — Semaine équilibrée ». Si l'onglet `Catalogue` du Sheet existe
déjà, il garde la priorité pour ses exercices (anciennes charges) : pour récupérer
les nouvelles charges, vide l'onglet `Catalogue` (en gardant ou non l'en-tête), colle
la nouvelle version d'`apps-script.gs` puis relance `seedCatalogue`. Les exercices
absents de l'onglet (séance Jambes notamment) sont de toute façon ajoutés depuis le
catalogue intégré. Au premier lancement de cette version, les compositions
personnalisées mémorisées dans le navigateur sont réinitialisées.

## Déploiement GitHub Pages

1. Settings → Pages → Source : `main` branch, `/ (root)`
2. L'appli sera disponible sur `https://<username>.github.io/Sport_programmation/`
