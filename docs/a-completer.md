# À compléter avant la mise en ligne des pages légales

| # | Texte exact à remplacer | Fichiers | Qui le donne |
|---|---|---|---|
| 1 | `[À COMPLÉTER : nom et prénom de l'hébergeur]` | `mentions-legales.html`, `docs/registre-traitements.md` | Chef d'équipe |
| 2 | `[À COMPLÉTER : ville de l'hébergeur]` | `mentions-legales.html`, `docs/registre-traitements.md` | Chef d'équipe |
| 3 | `[À COMPLÉTER : adresse électronique de l'hébergeur]` | `mentions-legales.html` | Chef d'équipe |
| 4 | `[À COMPLÉTER : adresse électronique de contact]` (5 fois) | `mentions-legales.html` (1), `confidentialite.html` (3), `docs/registre-traitements.md` (1) | Équipe |
| 5 | `[À COMPLÉTER : nom et prénom du directeur ou de la directrice de la publication]` | `mentions-legales.html` | Équipe |
| 6 | `[À COMPLÉTER : nom et prénom du ou de la responsable]` | `docs/registre-traitements.md` | Équipe |
| 7 | `[À COMPLÉTER : noms et prénoms des membres]` | `mentions-legales.html` | Équipe |
| 8 | `[À COMPLÉTER : service de messagerie de l'adresse de contact et pays]` | `docs/registre-traitements.md` | Équipe (ex. « Gmail, Google, États-Unis » ou « messagerie de l'IUT, France ») |

Pour remplacer un texte dans tous les fichiers d'un coup (exemple avec la ligne 4) :

```bash
grep -rl "\[À COMPLÉTER : adresse électronique de contact\]" mentions-legales.html confidentialite.html docs/ \
  | xargs sed -i "s/\[À COMPLÉTER : adresse électronique de contact\]/equipe@exemple.fr/g"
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
| No-IP (Vitalwerks Internet Solutions, LLC) et Tailscale Inc. sont-ils certifiés Data Privacy Framework ? La liste officielle ne s'affiche pas sans navigateur | `confidentialite.html` (No-IP), registre (prestataires) | Chercher « Vitalwerks » et « Tailscale » sur https://www.dataprivacyframework.gov/list |
| La conservation d'1 mois des journaux est bien appliquée au fichier courant (rotation quotidienne ou `logrotate`) | `confidentialite.html`, registre | Kit, étape 1 (« Vérifier que la conservation d'1 mois est bien appliquée ») |
| Mention de l'hébergeur : adresse postale « communiquée sur demande » pour un particulier qui s'auto-héberge | `mentions-legales.html` | À valider avec l'enseignant (LCEN, article 6) |
