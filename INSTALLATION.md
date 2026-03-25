# Guide d'Installation - Bot de Recrutement de Guilde

Ce guide vous explique comment installer et héberger ce bot Discord sur votre PC ou sur un hébergeur externe.

## 📋 Prérequis

- Node.js version 16.9.0 ou supérieure ([Télécharger Node.js](https://nodejs.org/))
- Un compte Discord avec un serveur
- Une application Discord créée ([Discord Developer Portal](https://discord.com/developers/applications))

## 🚀 Installation Locale (sur votre PC)

### Étape 1 : Préparer les fichiers

1. Extrayez tous les fichiers dans un dossier (par exemple `guild-recruitment-bot`)
2. Ouvrez un terminal dans ce dossier

### Étape 2 : Installer les dépendances

```bash
npm install
```

### Étape 3 : Configurer le bot

1. Copiez le fichier `.env.example` et renommez-le en `.env`
2. Ouvrez le fichier `.env` et remplissez toutes les variables :

```env
DISCORD_TOKEN_RECRUITMENT=votre_token_ici
CLIENT_ID_RECRUITMENT=votre_client_id_ici
GUILD_ID_RECRUITMENT=id_du_serveur_discord
THREAD_PVE=id_du_thread_pve
THREAD_PVP=id_du_thread_pvp
THREAD_RP=id_du_thread_rp
THREAD_PVX=id_du_thread_pvx
RECRUITMENT_LOG_CHANNEL_ID=id_du_channel_logs
ADMIN_ROLE_ID=id_du_role_admin
```

**Comment obtenir ces informations :**

- **Token du bot** : Discord Developer Portal > Votre application > Bot > Reset Token
- **Client ID** : Discord Developer Portal > Votre application > General Information > Application ID
- **Guild ID** : Clic droit sur votre serveur Discord > Copier l'ID (activer le mode développeur)
- **Thread IDs** : Clic droit sur chaque thread > Copier l'ID
- **Channel ID** : Clic droit sur le channel > Copier l'ID
- **Role ID** : Clic droit sur le rôle > Copier l'ID

### Étape 4 : Déployer les commandes

```bash
npm run deploy-commands
```

### Étape 5 : Lancer le bot

```bash
npm start
```

Le bot devrait maintenant être en ligne ! ✅

---

## 🌐 Installation sur un Hébergeur (SparkedHost, etc.)

### Méthode 1 : Via le Panel de Contrôle (Recommandé)

1. **Connectez-vous à votre hébergeur** (ex: SparkedHost)
2. **Créez un nouveau service** "Discord Bot" ou "Node.js"
3. **Téléversez tous les fichiers** du bot via FTP ou le gestionnaire de fichiers
4. **Installez les dépendances** via le terminal intégré :
   ```bash
   npm install
   ```
5. **Créez le fichier `.env`** avec vos configurations (via le gestionnaire de fichiers)
6. **Déployez les commandes** :
   ```bash
   npm run deploy-commands
   ```
7. **Démarrez le bot** via le panel de contrôle

### Méthode 2 : Via Git (si disponible)

1. **Créez un repository Git** avec vos fichiers (sans le `.env` !)
2. **Sur l'hébergeur**, clonez le repository :
   ```bash
   git clone votre_repo_url
   cd votre_repo
   ```
3. **Installez les dépendances** :
   ```bash
   npm install
   ```
4. **Créez le fichier `.env`** manuellement avec vos configurations
5. **Déployez et démarrez** :
   ```bash
   npm run deploy-commands
   npm start
   ```

### Configuration sur SparkedHost

**Commandes de démarrage :**
- Commande de démarrage : `npm start`
- Dossier de travail : `/` (racine du projet)

**Variables d'environnement :**
Certains hébergeurs permettent de définir les variables d'environnement directement dans le panel. Si c'est le cas, utilisez cette méthode au lieu du fichier `.env`.

**Port :**
Ce bot n'utilise pas de port HTTP, donc aucune configuration de port n'est nécessaire.

---

## 🔧 Maintenance

### Redémarrer le bot

**Local :**
- Appuyez sur `Ctrl+C` dans le terminal, puis relancez `npm start`

**Hébergeur :**
- Utilisez le bouton "Restart" dans le panel de contrôle

### Mettre à jour le bot

1. Remplacez les fichiers modifiés
2. Redémarrez le bot

### Voir les logs

**Local :**
- Les logs s'affichent dans le terminal

**Hébergeur :**
- Consultez la section "Logs" ou "Console" du panel de contrôle

---

## ❓ Dépannage

### Le bot ne se connecte pas

- Vérifiez que le token dans `.env` est correct
- Vérifiez que le bot est bien invité sur le serveur avec les bonnes permissions

### Les commandes ne s'affichent pas

- Exécutez `npm run deploy-commands` à nouveau
- Attendez quelques minutes (Discord peut mettre du temps à mettre à jour)

### Erreur "Missing environment variables"

- Vérifiez que tous les champs du `.env` sont remplis
- Vérifiez qu'il n'y a pas d'espaces avant/après les valeurs

### Le bot crash au démarrage

- Vérifiez les logs pour voir l'erreur exacte
- Assurez-vous que Node.js est à jour (version 16.9.0+)

---

## 📞 Support

Pour toute question ou problème, contactez moi sur discord directement "snt_rvn".
