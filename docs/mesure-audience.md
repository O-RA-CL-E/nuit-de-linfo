# Mesure d'audience : journal Caddy anonymisé + GoAccess (dispositif en place)

Ce document décrit le dispositif **réellement appliqué** sur le serveur du site le 4 décembre 2026, avec des commandes génériques pour le refaire ou le vérifier. Il ne contient aucun secret : identifiants, hachages et détails du réseau de l'hébergeur restent sur le serveur.

| Élément | En place |
|---|---|
| Serveur | Conteneur Debian, Caddy 2.6 (paquet Debian), HTTPS Let's Encrypt |
| Journal d'accès | **Créé pour la mesure** (il n'existait pas avant) : `/var/log/caddy/access.log`, JSON, IP tronquée dès l'écriture, en-têtes sensibles supprimés |
| Conservation des journaux bruts | **30 jours** : logrotate (`daily`, `rotate 30`, `maxage 30`, `copytruncate`) |
| Statistiques | GoAccess 1.9.3, base persistante, agrégats gardés **750 jours** (moins de 25 mois), mis à jour toutes les 10 min par un timer systemd |
| Consultation | `/stats/`, protégé par `basicauth` (bcrypt), CSP propre à la route, `Cache-Control: no-store` |

---

## 1. Journal d'accès anonymisé (Caddy 2.6)

Dans le bloc du site, la directive `log` suivante a été ajoutée. Syntaxe de Caddy 2.6 : le bloc `fields { }` et `wrap json` sont nécessaires, et `ip_mask` s'écrit avec ses sous-options `ipv4` et `ipv6`.

```caddyfile
	log {
		output file /var/log/caddy/access.log
		format filter {
			wrap json
			fields {
				# IP tronquée avant l'écriture : 16 bits gardés en IPv4 (192.168.12.34 → 192.168.0.0), 32 en IPv6
				request>remote_ip ip_mask {
					ipv4 16
					ipv6 32
				}
				# En-têtes sensibles supprimés
				request>headers>Cookie delete
				request>headers>Authorization delete
				request>headers>Proxy-Authorization delete
			}
		}
	}
```

**Pourquoi /16 et /32 ?** Une IP complète permet de remonter à un abonnement ; tronquée à /16, elle désigne un bloc de 65 536 adresses (/32 en IPv6 correspond à un opérateur). On garde l'ordre de grandeur géographique ou l'opérateur, pas la personne.

**Ce que contient encore une ligne** (format JSON de Caddy) : IP tronquée et port source, date et heure, méthode, hôte et adresse demandée, protocole, en-têtes de la requête (dont `User-Agent`, `Referer`, `Accept-Language`), paramètres TLS, code de réponse, taille, durée, en-têtes de la réponse. C'est ce que décrit `confidentialite.html`.

Le fichier doit appartenir à l'utilisateur du service Caddy (voir le journal des incidents dans `registre-traitements.md`) :

```bash
sudo touch /var/log/caddy/access.log
sudo chown caddy:caddy /var/log/caddy/access.log
caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy
```

### Vérifier que l'IP est tronquée

```bash
curl -s -o /dev/null http://127.0.0.1/   # ou une visite du site
sudo tail -n 3 /var/log/caddy/access.log | grep -o '"remote_ip":"[^"]*"'
# attendu : "remote_ip":"127.0.0.0" (vérifié sur le serveur : 127.0.0.1 → 127.0.0.0)
sudo tail -n 50 /var/log/caddy/access.log | grep -c -i -E '"(cookie|authorization|proxy-authorization)"'   # attendu : 0
```

---

## 2. Conservation de 30 jours (logrotate)

La rotation n'utilise pas `roll_keep_for` de Caddy : elle est confiée à logrotate, qui garantit qu'aucune ligne ne dépasse 30 jours, même sur un petit site. Fichier `/etc/logrotate.d/caddy-musee` :

```
/var/log/caddy/access.log {
    daily
    rotate 30
    maxage 30
    copytruncate
}
```

`copytruncate` vide le fichier sur place : Caddy continue d'écrire dans le même fichier, sans redémarrage, et le propriétaire reste `caddy`.

```bash
sudo logrotate --debug /etc/logrotate.d/caddy-musee   # simulation, ne modifie rien
```

---

## 3. Statistiques agrégées (GoAccess 1.9.3)

Le format prédéfini `CADDY` de GoAccess ne lit pas correctement le journal de Caddy 2.6 : le serveur utilise un **format JSON personnalisé**, basé sur `request.remote_ip`. Exemple de format de ce type (à adapter si les champs diffèrent) :

```bash
--log-format='{"ts":"%x.%^","request":{"remote_ip":"%h","proto":"%H","method":"%m","host":"%v","uri":"%U","headers":{"User-Agent":["%u"],"Referer":["%R"]}},"duration":"%T","size":"%b","status":"%s"}' \
--date-format=%s --time-format=%s
```

Options utilisées sur le serveur :

| Option | Rôle |
|---|---|
| `--persist` / `--restore`, `--db-path=<dossier>` | Les agrégats sont stockés sur disque et rechargés à chaque passage : ils survivent à la rotation et à la suppression des journaux bruts |
| `--keep-last=750` | Ne garde que 750 jours d'agrégats (moins de 25 mois, limite CNIL) ; les plus anciens sont recyclés |
| `--anonymize-ip --anonymize-level=2` | Deuxième masquage des IP par GoAccess (16 bits en IPv4, 80 en IPv6) |
| `--ignore-panel=HOSTS` | Aucune liste d'adresses dans le rapport : chiffres agrégés seulement |
| `--ignore-crawlers`, `--no-query-string` | Robots exclus, paramètres d'URL non conservés |

Commande type (au tout premier lancement, retirer `--restore` : la base n'existe pas encore) :

```bash
goaccess /var/log/caddy/access.log <format personnalisé ci-dessus> \
  --persist --restore --db-path=<dossier de la base> --keep-last=750 \
  --anonymize-ip --anonymize-level=2 --ignore-panel=HOSTS \
  --ignore-crawlers --no-query-string -o <dossier du rapport>/index.html
```

---

## 4. Mise à jour toutes les 10 minutes (timer systemd)

```ini
# /etc/systemd/system/stats-musee.service
[Unit]
Description=Statistiques agrégées du musée (GoAccess)
[Service]
Type=oneshot
ExecStart=/usr/local/bin/stats-musee.sh
```

```ini
# /etc/systemd/system/stats-musee.timer
[Unit]
Description=Statistiques du musée toutes les 10 minutes
[Timer]
OnBootSec=2min
OnUnitActiveSec=10min
[Install]
WantedBy=timers.target
```

```bash
sudo systemctl daemon-reload && sudo systemctl enable --now stats-musee.timer
systemctl list-timers stats-musee.timer
journalctl -u stats-musee.service -n 20     # dernières exécutions
```

`/usr/local/bin/stats-musee.sh` contient la commande GoAccess de l'étape 3.

---

## 5. Route `/stats/` réservée à l'équipe (Caddy 2.6)

```bash
caddy hash-password          # bcrypt par défaut ; le mot de passe est demandé sans s'afficher
```

```caddyfile
	redir /stats /stats/
	handle_path /stats/* {
		basicauth {
			<identifiant> <hachage bcrypt>
		}
		# Le rapport GoAccess contient du JavaScript et du CSS inline : CSP propre à la route
		header Content-Security-Policy "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
		header Cache-Control "no-store"
		root * <dossier du rapport>
		file_server
	}
```

(`basicauth` est le nom de la directive en Caddy 2.6 ; à partir de 2.8 elle s'appelle `basic_auth`.)

Vérification (constatée le 4 décembre 2026) :

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://claude-o.viewdns.net/stats/    # 401 sans identifiants
curl -s -D - -o /dev/null https://claude-o.viewdns.net/stats/ | grep -i -E 'www-authenticate|content-security|cache-control'
```

---

## 6. Points à surveiller et retour en arrière

- **Rotation et GoAccess** : avec `copytruncate`, le fichier garde le même inode mais est vidé chaque jour. Après la première rotation, vérifier que les statistiques continuent d'augmenter (`journalctl -u stats-musee.service`). Les quelques minutes écrites entre le dernier passage de GoAccess et la rotation peuvent ne pas être comptées.
- **Propriétaire du journal** : s'il est recréé par `root`, Caddy ne peut plus écrire et refuse de redémarrer : `sudo chown caddy:caddy /var/log/caddy/access.log`.
- **Retour en arrière** : remettre la sauvegarde du Caddyfile, `caddy validate` puis `systemctl reload caddy` ; `sudo systemctl disable --now stats-musee.timer` pour arrêter les statistiques ; supprimer la base et le rapport si besoin.

---

## Pourquoi pas de bandeau de consentement

| Condition CNIL (mesure d'audience exemptée) | Dispositif |
|---|---|
| Finalité strictement limitée à la mesure d'audience | Statistiques de fréquentation du site, rien d'autre |
| Statistiques anonymes et agrégées | Rapport agrégé sans liste d'IP ; IP tronquées dès l'écriture |
| Pas de croisement avec d'autres traitements | Aucun ; données jamais transmises |
| Pas de suivi d'un site à l'autre | Un seul site, aucun identifiant |
| Durée de vie du traceur ≤ 13 mois | Aucun traceur : rien n'est lu ni écrit sur l'appareil |
| Conservation ≤ 25 mois | Journaux bruts 30 jours ; agrégats 750 jours |
| Information + droit d'opposition | Section « Mesure d'audience » de `confidentialite.html` |

Rien n'étant lu ni écrit sur l'appareil du visiteur, l'article 82 de la loi Informatique et Libertés ne s'applique pas ; les journaux sont un traitement RGPD fondé sur l'intérêt légitime (art. 6.1.f), décrit dans `confidentialite.html` et `registre-traitements.md`.

Sources : documentation Caddy (directives `log`, `basicauth`, `header`), manuel GoAccess (`goaccess.io/man`), page de manuel de logrotate ; CNIL, « Cookies : solutions pour les outils de mesure d'audience ».
