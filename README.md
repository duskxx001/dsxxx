# JoyStickLovers

Boutique en ligne avec backend **Node.js / Express** et base de données **MongoDB**.

## Installation

1. Cloner le dépôt :
   ```bash
   git clone https://github.com/skandersafer/hichems.git
   cd hichems
   ```

2. Installer les dépendances :
   ```bash
   npm install
   ```

3. Configurer la base de données :
   - Copier `.env.example` en `.env`
   - Mettre votre lien MongoDB (local ou MongoDB Atlas) dans `.env` :
     ```env
     MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/joysticklovers?retryWrites=true&w=majority
     PORT=3000
     ```

4. Lancer l'application :
   ```bash
   npm start
   ```

5. Ouvrir `http://localhost:3000` dans le navigateur.  
   *(Les 22 produits par défaut sont ajoutés automatiquement dans MongoDB au premier démarrage si la base est vide.)*
