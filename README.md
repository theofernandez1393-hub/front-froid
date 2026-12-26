# Front Froid — serveur de jeu

Ce dossier met le jeu en ligne sur ton propre serveur :

- `index.html` : le jeu (même jeu que sur claude.ai, mais le duel passe par ce serveur) ;
- `server.js` : affiche la page et relaie les messages du duel entre les deux joueurs (WebSocket `/ws`) ;
- `jeu/` : fichiers chargés par la page (moteur 3D, textures, sons), servis par `server.js` ;
- `package.json` : déclare la seule dépendance (`ws`) ;
- `render.yaml` : réglages pour Render (Francfort, offre gratuite).

L'hôte calcule toujours toute la partie ; le serveur ne fait que transmettre. Le PC reste le meilleur hôte.

## Mise en ligne (une seule fois)

1. **GitHub** : crée un compte sur github.com, puis **New repository** (nom : `front-froid`, Public ou Private).
   Sur la page du dépôt vide, touche **uploading an existing file** et ajoute les 5 fichiers de ce dossier
   (`index.html`, `server.js`, `package.json`, `render.yaml`, `README.md`), puis **Commit changes**.
2. **Render** : crée un compte sur render.com avec **Sign in with GitHub**.
   **New + → Web Service** → choisis le dépôt `front-froid`, puis :
   - Region : **Frankfurt**
   - Build Command : `npm install`
   - Start Command : `node server.js`
   - Instance Type : **Free**
   
   Touche **Deploy**. Après 1 à 2 minutes, Render affiche l'adresse du jeu, du type `https://front-froid-xxxx.onrender.com`.
3. Envoie cette adresse à tes amis. Menu → Duel → Héberger / Rejoindre, avec le code de 4 lettres comme avant.

Astuce iPhone : dans Safari, **Partager → Sur l'écran d'accueil** ouvre le jeu en plein écran comme une app.

## Offre gratuite : le serveur s'endort

Sans visite pendant 15 minutes, Render met le serveur en veille. La visite suivante le réveille en une minute environ
(page d'attente de Render). Ouvre le lien une minute avant de jouer. Pendant une partie, il reste éveillé.
Pour supprimer la veille : passer le service en offre payante (Starter) dans Render.

## Nouvelle version du jeu

Remplacer `index.html` **et le dossier `jeu/`** dans le dépôt GitHub (**Add file → Upload files**, mêmes noms) : Render redéploie tout seul en 1 à 2 minutes.
Les deux joueurs rechargent la page.

## Essai sur un ordinateur

```
npm install
node server.js          # puis ouvrir http://localhost:3000
```
