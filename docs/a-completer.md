# À compléter avant la mise en ligne des pages légales

Il ne reste que les 3 informations du chef d'équipe (hébergeur) :

| # | Texte exact à remplacer | Fichiers | Qui le donne |
|---|---|---|---|
| 1 | `[À COMPLÉTER : nom et prénom de l'hébergeur]` | `mentions-legales.html`, `docs/registre-traitements.md` | Chef d'équipe |
| 2 | `[À COMPLÉTER : ville de l'hébergeur]` | `mentions-legales.html`, `docs/registre-traitements.md` | Chef d'équipe |
| 3 | `[À COMPLÉTER : adresse électronique de l'hébergeur]` | `mentions-legales.html` | Chef d'équipe |

Pour remplacer un texte dans tous les fichiers d'un coup (exemple avec la ligne 2) :

```bash
grep -rl "\[À COMPLÉTER : ville de l'hébergeur\]" mentions-legales.html confidentialite.html docs/ \
  | xargs sed -i "s/\[À COMPLÉTER : ville de l'hébergeur\]/Calais/g"
```

Vérifier qu'il ne reste rien (seuls les commentaires et l'en-tête du registre doivent encore citer « [À COMPLÉTER] ») :

```bash
grep -n "À COMPLÉTER" mentions-legales.html confidentialite.html docs/registre-traitements.md
```

---

## À vérifier (rien à remplacer, mais à confirmer)

| Point | Où c'est écrit | Comment vérifier |
|---|---|---|
| Le kit `docs/mesure-audience.md` est appliqué (IP tronquée, GoAccess, `/stats/`) : sinon `confidentialite.html` décrit un état futur | `confidentialite.html` (journaux, mesure d'audience), registre | Étape 2 du kit (`"remote_ip":"x.x.0.0"`) |
| La branche `defi-conforme` est fusionnée dans `site-musee` (bouton « Effacer ma progression », 30 jours, partage) | `confidentialite.html` (stockage local, partage) | Ouvrir le défi sur le site en ligne |
| Statut Data Privacy Framework de No-IP (Vitalwerks Internet Solutions, LLC), de Tailscale Inc. et de Google (messagerie de l'adresse de contact) : la liste officielle ne s'affiche pas sans navigateur | `confidentialite.html`, registre | https://www.dataprivacyframework.gov/list |
| La conservation d'1 mois des journaux est bien appliquée au fichier courant (rotation quotidienne ou `logrotate`) | `confidentialite.html`, registre | Kit, étape 1 |
| Adresse de l'hébergeur « communiquée sur demande » : la LCEN (art. 1-1, I, 4° et II) demande le nom **et l'adresse** de l'hébergeur ; l'anonymat de l'équipe (art. 1-1, II) n'est possible que si ces deux informations sont publiées | `mentions-legales.html` | Limite assumée (voir `docs/RENDU-DEFI.md`) ; en production, publier l'adresse complète |
