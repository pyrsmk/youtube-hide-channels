# CLAUDE.md

Voir DEVELOPMENT.md pour l'installation et le cycle de travail.

## Architecture

- Les scripts de `src/page/` tournent dans le monde `MAIN` : seul ce monde voit les données des composants YouTube (`element.data`, `rawProps.data()`) et peut intercepter `JSON.parse`, `Response.prototype.json` et `ytInitialData`. Ils n'ont pas accès à `chrome.*`.
- `src/bridge.js` tourne dans le monde isolé et fait le lien avec `chrome.storage.sync` via `window.postMessage` (messages `{ yhc: 'channels' | 'hide' | 'show' }`). Il recopie aussi la liste dans le `localStorage` du site (`yhc-channels`), que la page lit de façon synchrone au démarrage, avant l'arrivée des données de YouTube.
- Les scripts du monde `MAIN` partagent l'objet global `YHC` défini dans `core.js` ; l'ordre de chargement du manifeste compte.
- Stockage : une clé `channel:<id>` (ou `channel:<@handle en minuscules>` tant que l'identifiant est inconnu) par chaîne, pour rester sous le quota de 8 Ko par clé de `storage.sync`.

## Deux niveaux de masquage

1. `scrub.js` retire des réponses JSON les éléments (liste blanche `ITEM_KEYS`) qui référencent une chaîne masquée, puis les étagères devenues vides. Les commentaires passent par les `entityKey` des mutations `frameworkUpdates`.
2. `hiding.js` masque dans le DOM (`data-yhc-hidden`) ce qui est déjà affiché, pour un effet immédiat après un clic.

Une chaîne masquée reste visible sur sa propre page (réponse dont `metadata`/`header` lui appartient, ou continuation sur sa page).

## Pièges

- YouTube impose les Trusted Types : jamais d'`innerHTML` ni de `DOMParser`, construire le DOM avec `createElement`.
- Les données d'un `yt-lockup-view-model` ne sont pas dans `.data` (c'est un `Symbol`) mais dans `rawProps.data()`.
- Une chaîne s'identifie par son identifiant `UC…` et/ou son `@handle` : les données en fournissent l'un, l'autre ou les deux, et les liens du DOM le plus souvent seulement le handle.
- Les menus ⋮ existent en trois formats sur ordinateur (`yt-sheet-view-model`, `ytd-menu-popup-renderer`, `ytmusic-menu-popup-renderer`) et un sur mobile (`.menu-container`). Le popup est réutilisé d'un menu à l'autre : purger l'entrée injectée à chaque clic.
- YouTube change souvent ses composants : en cas de régression, inspecter la page réelle dans Chrome avant de modifier les sélecteurs.
