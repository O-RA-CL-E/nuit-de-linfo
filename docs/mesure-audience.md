# Kit mesure d'audience : journaux Caddy anonymisés + GoAccess

Temps : 5 à 10 minutes. Tout se copie-colle ; les seules valeurs à adapter sont marquées `👉`.

Ce que fait le kit :

- **ne crée pas de nouveau journal** : il modifie ta directive `log` existante pour tronquer l'IP et retirer les en-têtes sensibles ; ta conservation d'1 mois reste la même ;
- GoAccess lit ce journal toutes les 10 minutes, garde **uniquement des statistiques agrégées** dans une petite base sur disque (`--persist` / `--restore`), qui survit à la rotation des journaux, pendant **25 mois au plus** ;
- le rapport est servi sur `https://claude-o.viewdns.net/stats/`, protégé par mot de passe.

Les commandes supposent Caddy installé en paquet (Debian/Ubuntu) avec le service `caddy`. Si Caddy tourne dans Docker, lance les commandes `caddy …` avec `docker exec <conteneur> caddy …` et adapte les chemins.

---

## 0. Trouver la configuration actuelle et la sauvegarder

```bash
# Où est le Caddyfile utilisé par le service ? (regarder l'option --config)
systemctl cat caddy | grep ExecStart
# Emplacement habituel du paquet :
ls -l /etc/caddy/Caddyfile

# Voir la directive log actuelle (et le chemin du fichier de journal)
grep -n -A12 'log' /etc/caddy/Caddyfile
# Ou la configuration complète, telle que Caddy la comprend :
caddy adapt --config /etc/caddy/Caddyfile --pretty | grep -n -A25 '"logs"'

# Sauvegarde AVANT toute modification
sudo cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.avant-rgpd
```

👉 Note le chemin après `output file` dans ta directive `log` (dans la suite : `/var/log/caddy/access.log`, à remplacer par le tien partout).

---

## 1. Modifier ta directive `log` existante

Dans le bloc du site `claude-o.viewdns.net { … }`, garde ta ligne `output file … { … }` **telle quelle** (chemin et conservation d'1 mois), et remplace ta ligne `format …` (souvent `format json`, ou rien) par le bloc `format filter` ci-dessous :

```caddyfile
	log {
		output file /var/log/caddy/access.log {
			# 👉 garde TES lignes de rotation actuelles (conservation 1 mois)
		}
		# Anonymisation avant l'écriture sur le disque
		format filter {
			# IP tronquée : 16 premiers bits gardés en IPv4 (192.168.12.34 → 192.168.0.0), 32 en IPv6
			request>remote_ip ip_mask 16 32
			request>client_ip ip_mask 16 32
			# En-têtes sensibles : supprimés (Caddy les masque déjà par défaut, on les retire complètement)
			request>headers>Cookie delete
			request>headers>Authorization delete
			request>headers>Proxy-Authorization delete
			# Le reste du journal reste au format JSON (lu par GoAccess)
			wrap json
		}
	}
```

Si ton `log` contient déjà un `format filter`, ajoute seulement les 5 lignes `request>…` dans ton bloc existant.

**Pourquoi /16 en IPv4 et /32 en IPv6 ?** Une IP entière permet de retrouver un abonné ; tronquée à /16, elle désigne un bloc de 65 536 adresses (pour IPv6, /32 correspond à la taille d'un opérateur entier). Les statistiques gardent le pays ou l'opérateur, pas la personne.

**Pourquoi 1 mois pour les journaux bruts ?** C'est ta conservation actuelle : assez pour enquêter sur un incident de sécurité, et plus court que ce que la CNIL accepte pour des journaux de sécurité. Les statistiques agrégées, elles, sont gardées 25 mois au plus (étape 2), la limite fixée par la CNIL pour la mesure d'audience exemptée de consentement.

**Vérifier que la conservation d'1 mois est bien appliquée.** Caddy fait tourner son journal par taille (100 Mio par défaut) : sur un petit site, le fichier courant peut ne jamais tourner et garder des lignes plus vieilles qu'un mois. Si ta conservation repose sur `roll_keep_for 720h` (30 jours), ajoute dans `output file { … }` une rotation quotidienne :

```caddyfile
			roll_interval 24h
			roll_keep_for 720h
```

(`roll_interval` existe dans les versions récentes de Caddy : si `caddy validate` refuse cette ligne, retire-la et fais tourner le journal chaque jour avec `logrotate`.) Si ta conservation d'1 mois est déjà faite par `logrotate`, ne change rien.

Valider puis appliquer :

```bash
sudo caddy fmt --overwrite /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
# Si tu as modifié les options de « output file » (roll_…), il faut un redémarrage :
sudo systemctl restart caddy
```

---

## 2. Vérifier que l'IP est bien tronquée

Ouvre le site une fois dans un navigateur, puis :

```bash
sudo tail -n 5 /var/log/caddy/access.log | grep -o '"\(remote_ip\|client_ip\)":"[^"]*"'
```

Résultat attendu : des adresses qui finissent par `.0.0` (IPv4) ou `::` (IPv6), par exemple `"remote_ip":"192.168.0.0"`. Et aucun `Cookie` ni `Authorization` :

```bash
sudo tail -n 50 /var/log/caddy/access.log | grep -c -i -E '"(cookie|authorization)"'   # attendu : 0
```

Les lignes écrites **avant** la modification gardent l'IP complète : elles disparaissent d'elles-mêmes avec la conservation d'1 mois.

---

## 3. Installer GoAccess et produire le rapport agrégé

```bash
sudo apt update && sudo apt install -y goaccess
goaccess --version          # il faut le format CADDY : « goaccess --help | grep -i caddy » doit répondre
```

Si la version de ta distribution ne connaît pas `CADDY`, installe la version officielle :

```bash
wget -O - https://deb.goaccess.io/gnugpg.key | gpg --dearmor | sudo tee /usr/share/keyrings/goaccess.gpg >/dev/null
echo "deb [signed-by=/usr/share/keyrings/goaccess.gpg arch=$(dpkg --print-architecture)] https://deb.goaccess.io/ $(lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/goaccess.list
sudo apt update && sudo apt install -y goaccess
```

Script qui met à jour les statistiques (à copier tel quel) :

```bash
sudo tee /usr/local/bin/stats-musee.sh >/dev/null <<'EOF'
#!/bin/sh
# Statistiques agrégées du musée (RGPD : IP déjà tronquées par Caddy, agrégats gardés 750 jours < 25 mois)
JOURNAL=/var/log/caddy/access.log        # 👉 chemin de ta directive « output file »
BASE=/var/lib/goaccess-musee              # base GoAccess (agrégats uniquement)
SORTIE=/var/www/stats-musee/index.html    # rapport servi sur /stats/

mkdir -p "$BASE" "$(dirname "$SORTIE")"
# 1er lancement : pas encore de base à restaurer
if [ -n "$(ls -A "$BASE")" ]; then RESTAURER=--restore; else RESTAURER=; fi

goaccess "$JOURNAL" --log-format=CADDY --tz=Europe/Paris \
  --persist $RESTAURER --db-path="$BASE" --keep-last=750 \
  --anonymize-ip --anonymize-level=2 \
  --ignore-panel=HOSTS --ignore-crawlers --no-query-string \
  --html-report-title="Musée 2046 — fréquentation" \
  -o "$SORTIE"
EOF
sudo chmod 755 /usr/local/bin/stats-musee.sh
sudo /usr/local/bin/stats-musee.sh && ls -l /var/www/stats-musee/index.html
```

Ce que font les options :

| Option | Rôle |
|---|---|
| `--persist` / `--restore` + `--db-path` | Les agrégats sont gardés sur disque et rechargés à chaque passage : ils survivent à la rotation et à la suppression des journaux bruts. GoAccess ne relit pas les lignes déjà comptées (il mémorise le fichier et la dernière ligne lue). |
| `--keep-last=750` | Ne garde que les 750 derniers jours d'agrégats (moins de 25 mois, limite CNIL) ; les plus anciens sont recyclés automatiquement. |
| `--anonymize-ip --anonymize-level=2` | Deuxième sécurité : GoAccess masque lui aussi 16 bits (IPv4) et 80 bits (IPv6). |
| `--ignore-panel=HOSTS` | Pas de liste d'adresses IP dans le rapport : seulement des chiffres agrégés. |
| `--ignore-crawlers`, `--no-query-string` | Robots exclus ; paramètres d'URL non conservés. |

---

## 4. Tâche planifiée toutes les 10 minutes

**Linux, avec cron** (le plus simple) :

```bash
echo '*/10 * * * * root /usr/local/bin/stats-musee.sh >/dev/null 2>&1' | sudo tee /etc/cron.d/stats-musee
```

**Linux, avec un timer systemd** (au lieu de cron) :

```bash
sudo tee /etc/systemd/system/stats-musee.service >/dev/null <<'EOF'
[Unit]
Description=Statistiques agrégées du musée (GoAccess)
[Service]
Type=oneshot
ExecStart=/usr/local/bin/stats-musee.sh
EOF
sudo tee /etc/systemd/system/stats-musee.timer >/dev/null <<'EOF'
[Unit]
Description=Statistiques du musée toutes les 10 minutes
[Timer]
OnBootSec=2min
OnUnitActiveSec=10min
[Install]
WantedBy=timers.target
EOF
sudo systemctl daemon-reload && sudo systemctl enable --now stats-musee.timer
systemctl list-timers stats-musee.timer
```

**Variante Windows** (si Caddy tourne sous Windows) : GoAccess n'a pas de version Windows native (le site officiel indique Cygwin ou Docker) ; le plus simple est WSL. Dans WSL (Ubuntu), fais l'étape 3 en remplaçant `JOURNAL` par le chemin Windows vu depuis WSL (par ex. `/mnt/c/caddy/logs/access.log`) et `SORTIE` par `/mnt/c/caddy/stats-musee/index.html`, puis, dans un terminal Windows administrateur :

```bat
schtasks /Create /SC MINUTE /MO 10 /TN "Stats musee" /TR "wsl -u root -e /usr/local/bin/stats-musee.sh" /RU SYSTEM
```

---

## 5. Route `/stats/` protégée par mot de passe

Créer le mot de passe haché (le mot de passe est demandé sans s'afficher) :

```bash
caddy hash-password --algorithm argon2id
```

👉 Dans le bloc du site `claude-o.viewdns.net { … }`, ajoute (en remplaçant `HASH` par le résultat) :

```caddyfile
	# Statistiques agrégées (GoAccess), réservées à l'équipe
	redir /stats /stats/
	handle_path /stats/* {
		basic_auth {
			equipe HASH
		}
		# Le rapport GoAccess contient du JavaScript et du CSS « inline » :
		# CSP propre à cette route, toujours sans aucune ressource externe
		header Content-Security-Policy "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"
		header Cache-Control "no-store"
		root * /var/www/stats-musee
		file_server
	}
```

(Caddy antérieur à 2.8 : la directive s'écrit `basicauth` au lieu de `basic_auth`.)

```bash
sudo caddy fmt --overwrite /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy

# Vérifications : sans mot de passe → 401 ; avec → 200 et la CSP de la route
curl -s -o /dev/null -w '%{http_code}\n' https://claude-o.viewdns.net/stats/
curl -s -u equipe -D - -o /dev/null https://claude-o.viewdns.net/stats/ | grep -i -E 'HTTP/|content-security'
```

Si la CSP affichée est encore celle du site (`script-src 'self' 'sha256-…'`), c'est que ta CSP globale est posée « en différé » : remplace `header Content-Security-Policy` par `header >Content-Security-Policy` dans le bloc `/stats/`, puis recharge.

---

## 6. En cas de problème : revenir en arrière

```bash
# Remettre la configuration d'origine
sudo cp /etc/caddy/Caddyfile.avant-rgpd /etc/caddy/Caddyfile
caddy validate --config /etc/caddy/Caddyfile && sudo systemctl reload caddy

# Arrêter GoAccess (selon ce que tu as installé)
sudo rm -f /etc/cron.d/stats-musee
sudo systemctl disable --now stats-musee.timer 2>/dev/null

# Supprimer aussi les statistiques (facultatif)
sudo rm -rf /var/lib/goaccess-musee /var/www/stats-musee
```

Les journaux bruts ne sont pas touchés par le retour en arrière : ils continuent avec ta conservation d'1 mois.

---

## Pourquoi pas de bandeau de consentement

| Condition CNIL (mesure d'audience exemptée) | Ce kit |
|---|---|
| Finalité strictement limitée à la mesure d'audience | Statistiques de fréquentation du site, rien d'autre |
| Statistiques anonymes et agrégées | Rapport agrégé, sans liste d'IP ; IP tronquées dès l'écriture |
| Pas de croisement avec d'autres traitements | Aucun ; données jamais transmises |
| Pas de suivi d'un site à l'autre | Un seul site, aucun identifiant |
| Durée de vie du traceur ≤ 13 mois | Aucun traceur : rien n'est lu ni écrit sur l'appareil |
| Conservation ≤ 25 mois | Journaux bruts 1 mois ; agrégats 750 jours |
| Information + droit d'opposition | Section « Mesure d'audience » de `confidentialite.html` |

Comme rien n'est lu ni écrit sur l'appareil du visiteur, l'article 82 (consentement) ne s'applique pas ; les journaux restent un traitement RGPD fondé sur l'intérêt légitime (art. 6.1.f), décrit dans `confidentialite.html` et `docs/registre-traitements.md`.

Sources : documentation Caddy (`log`, `basic_auth`, `header`, ligne de commande) et manuel GoAccess (`goaccess.io/man`), consultés le 4 décembre 2026 ; CNIL, « Cookies : solutions pour les outils de mesure d'audience ».
