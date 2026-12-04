
# Lasergame Evolution

Next.js 16 (App Router) · TypeScript · Framer Motion · Canvas · Web Audio

Labyrinthe néon 21×21, 31 portes aux effets changeants, séquences secrètes, murs destructibles,
bots, duel local ou en ligne, vue visiteur, classements du serveur, 3 thèmes.

## Lancer (Node 20.9+)
    npm install
    npm run dev        # http://localhost:3000
    npm run build      # à vérifier avant de déployer

## Organisation
    src/
      app/                  page, mise en page, styles, API (scores, room)
      components/lasergame/ écrans et interface (Framer Motion)
      hooks/                boucle de jeu, clavier, synchronisation réseau
      lib/lasergame/        moteur : engine, world, doors, bots, renderer, fx, audio, sync, net
      lib/server/           stockage Redis

## Déployer sur Vercel
1. Pousser ce dossier dans un nouveau dépôt GitHub :

       git init && git add . && git commit -m "Lasergame Evolution"
       git branch -M main
       git remote add origin https://github.com/VOTRE-UTILISATEUR/lasergame-evolution.git
       git push -u origin main

2. vercel.com → Add New → Project → importer (Framework : Next.js, détecté) → Deploy.
3. Storage → Upstash Redis → connecter au projet → Redeploy.
   Obligatoire pour des scores durables et un jeu en ligne stable.

## Commandes
Joueur 1 : Z Q S D + Espace · Joueur 2 : Flèches + Entrée · Échap : pause (hors ligne)

## Secrets (ne pas montrer aux joueurs)
Cyan → rose → or : SUPERNOVA. Trois portes de même couleur : +15 s.

## Limites connues
- En ligne : synchronisation HTTP (environ 4 par seconde), pas Socket.IO.
  Chacun a ses propres portes ; murs détruits et tirs sont partagés.
- Les scores sont envoyés par le navigateur : un joueur averti peut tricher.


## Sauvegarde locale des données

Le jeu utilise désormais le **localStorage** du navigateur pour conserver les données sur le même appareil et dans le même navigateur, même après la fermeture ou l'actualisation de la page.

Données conservées :
- Le pseudo du joueur et celui du second joueur.
- Le mode de jeu sélectionné.
- Le thème sélectionné.
- L'option de diffusion et le code de salon saisi.
- Les scores terminés et les statistiques associées (portes, actions, murs et temps).

Les préférences sont enregistrées sous la clé `lg-preferences-v1` et les scores sous la clé `lg-scores`. Le classement rassemble les scores locaux et ceux renvoyés par le serveur, en évitant les doublons d'une même partie.

**Limites :** les données locales restent propres au navigateur et à l'appareil. Elles peuvent être perdues si l'utilisateur efface les données du site ou utilise la navigation privée. La progression d'une partie en cours (position et état exact du labyrinthe) n'est pas restaurée après un rechargement. Les salons en ligne continuent de dépendre du serveur.


## Sauvegarde locale et classement

- Les préférences du menu (pseudos, mode, thème, partage et code saisi) sont enregistrées dans le `localStorage` du navigateur sous la clé `lg-preferences-v1`.
- Les scores terminés sont conservés sur l'appareil sous la clé `lg-scores` et peuvent être affichés même sans connexion au serveur.
- Une icône de corbeille permet de supprimer une ligne du classement. La suppression locale est immédiate ; si le serveur est joignable, le score correspondant y est également supprimé.
- La partie en cours, la position des joueurs et l'état temporaire d'un salon ne sont pas restaurés après fermeture ou actualisation de la page.
- Le `localStorage` n'est pas une sauvegarde garantie à vie : effacer les données du site ou utiliser un autre navigateur/appareil peut faire disparaître ou ne pas retrouver les données.
- Pour conserver les scores côté serveur après redémarrage ou déploiement, le stockage Redis/Upstash doit être configuré. Sans cette configuration, le stockage serveur de développement est temporaire.


## Liens visiteurs et déploiement Vercel

Les liens de partage ne contiennent **pas** `localhost` en dur. Le jeu utilise automatiquement le domaine actuellement ouvert dans le navigateur :

- En développement : `http://localhost:3000/?watch=CODE`
- Après déploiement : `https://VOTRE-DOMAINE-VERCEL/?watch=CODE`

Le code du salon est créé par `/api/room`. Le bouton de partage affiche le code et l'adresse visiteur complète, puis permet de copier ce lien. Un visiteur ouvre l'adresse `?watch=CODE` pour regarder la partie. Le lien d'invitation `?join=CODE` reste réservé au second joueur d'un duel en ligne.

### Configuration obligatoire sur Vercel

Les fonctions serverless Vercel ne partagent pas leur mémoire locale. Pour que les salons et leurs liens fonctionnent réellement entre plusieurs personnes, il faut connecter une base **Upstash Redis** au projet Vercel :

1. Dans le tableau de bord Vercel, ouvre le projet puis **Storage**.
2. Crée ou connecte une base **Upstash Redis** au projet.
3. Vérifie que les variables d'environnement suivantes sont présentes dans le projet :
   - `KV_REST_API_URL`
   - `KV_REST_API_TOKEN`
4. Si tu utilises les noms Upstash standards, le code accepte aussi `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN`.
5. Redéploie le projet après l'ajout des variables.

En production Vercel, si Redis n'est pas configuré, la création d'un salon renvoie maintenant un message explicite au lieu de générer un lien qui ne fonctionnerait pas de façon fiable. Les salons sont conservés pendant 15 minutes après la dernière synchronisation active ; leur durée de vie est renouvelée tant qu'un joueur synchronise sa partie.
=======

