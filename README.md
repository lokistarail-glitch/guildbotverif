# Bot de Recrutement de Guilde

Bot Discord **dédié uniquement** au système de recrutement de guilde.

## Fonctionnalités

- Commande `/guilde recrutement` :  
  - Sélection du type de guilde (PVE / PVP / RP / PVX)
  - Modal de création de post (Nom, ID de guilde numérique, description, url image/logo)
  - Envoi automatique du message dans le fil configuré selon le type de guilde
  - Limite d’un post par utilisateur toutes les **24h**
  - Détection de doublons :
    - Même **Guild ID**
    - Même **nom de guilde** (insensible à la casse)
  - Logging complet dans un channel dédié, avec ping d’un rôle staff en cas de doublon

- Commande `/guilde recrutement-reset` (Staff uniquement) :  
  - `type = user` : reset du cooldown 24h d’un utilisateur
  - `type = guild` : suppression d’un Guild ID du système de doublons


## 🚀 Installation Rapide

1. **Installez les dépendances :**
```bash
npm install
```

2. **Configurez le bot :**
   - Copiez `env.template` et renommez-le en `.env`
   - Remplissez toutes les variables avec vos IDs Discord

3. **Déployez les commandes :**
```bash
npm run deploy-commands
```

4. **Lancez le bot :**
```bash
npm start
```

📖 **Pour un guide d'installation détaillé** (hébergement local ou externe), consultez le fichier `INSTALLATION.md`


## Dossier `data/`

Le bot crée automatiquement un dossier `data/` local qui contient :

- `recruitment.json` : stockage des cooldowns utilisateurs et des Guild ID / noms de guilde déjà utilisés.



## Intégration pour un client

- Vous n'avez simplement qu'à :
  - Créer une application/bot Discord
  - Inviter le bot sur son serveur (permissions : `applications.commands`, `Send Messages`, `Embed Links`, `Read Message History`)
  - Créer les fils (threads) PVE / PVP / RP / PVX et les IDs correspondants
  - Configurer le `.env`
  - Lancer `npm run deploy-commands` puis `npm start`

