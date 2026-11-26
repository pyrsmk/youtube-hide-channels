# Développement

## Stack

- Extension Chrome Manifest V3.
- JavaScript natif, sans dépendance ni étape de build.

## Installation

1. Ouvre `chrome://extensions` et active le **mode développeur**.
2. Clique sur **Charger l'extension non empaquetée** et sélectionne la racine du dépôt.

## Cycle de travail

- Après une modification, clique sur le bouton de rechargement de l'extension dans `chrome://extensions`, puis recharge l'onglet YouTube.
- Pour tester la version mobile sur ordinateur, ouvre `https://m.youtube.com/?app=m`.
- La liste des chaînes masquées se lit dans la console de la fenêtre de l'extension (clic droit sur la fenêtre > Inspecter) : `await chrome.storage.sync.get(null)`.

## Organisation

- `src/page/` : scripts exécutés dans le contexte de la page YouTube (filtrage des données, masquage, menus, bouton de chaîne).
- `src/bridge.js` : script isolé qui relie la page au stockage de Chrome.
- `src/i18n.js` : traductions, partagées par la page et la fenêtre de l'extension.
- `popup/` : fenêtre de l'extension listant les chaînes masquées.
