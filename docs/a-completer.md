# À compléter

**Plus rien à compléter** : toutes les informations ont été remplies le 4 décembre 2026 (équipe et hébergeur).

Vérification (aucun résultat attendu, hors commentaires) :

```bash
grep -n "À COMPLÉTER" mentions-legales.html confidentialite.html docs/registre-traitements.md
```

## Point à surveiller

| Point | Comment vérifier |
|---|---|
| Après la première rotation quotidienne des journaux (`copytruncate`), les statistiques GoAccess continuent d'être mises à jour | `journalctl -u stats-musee.service`, et le rapport `/stats/` du lendemain |
