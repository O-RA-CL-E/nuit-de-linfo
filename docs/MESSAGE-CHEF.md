# Défi « Conforme by design » : 3 choses à faire de ton côté

> ✅ **Fait le 4 décembre 2026** : merge, dispositif de mesure d'audience appliqué (voir `docs/mesure-audience.md` pour l'état réel), coordonnées remplies. Ce message est gardé pour l'historique.

Tout le reste est prêt sur la branche `defi-conforme` (déjà à jour avec `site-musee`, donc sans conflit).

## 1. Merger `defi-conforme` dans `site-musee`

```bash
git fetch origin
git checkout site-musee
git pull origin site-musee
git merge origin/defi-conforme
git push origin site-musee
```

Caddy met le site à jour tout seul. La branche contient les boutons de partage sans traceur, les pages légales et la doc.

Le commit **6aa0b1e** « Cyber : expiration 30 jours, bouton d'effacement, indice corrigé (RGPD) » touche ton `js/cyber.js` (et le panneau du défi dans `index.html`) : sauvegarde limitée à 30 jours, bouton « Effacer ma progression », indice « Aux origines » → « Les années de rupture ». Il est séparé pour que tu puisses le refuser :

```bash
git revert 6aa0b1e     # après le merge, si tu n'en veux pas
git push origin site-musee
```

Préviens-moi dans ce cas : la politique de confidentialité parle de ces 30 jours et de ce bouton.

## 2. Appliquer le kit `docs/mesure-audience.md` (5 à 10 min)

- Modifier ta directive `log` existante : IP tronquée (`ip_mask 16 32`) et en-têtes sensibles supprimés, en gardant ta conservation d'1 mois.
- Installer GoAccess avec sa base persistante (statistiques agrégées gardées 25 mois au plus) et la tâche toutes les 10 min.
- Ajouter la route `/stats/` protégée par mot de passe.

Tout est en copier-coller, avec la commande de retour en arrière à la fin.

## 3. M'envoyer

- ton nom et ton prénom (hébergeur) ;
- ta ville (l'adresse postale reste « communiquée sur demande ») ;
- une adresse e-mail de contact.
