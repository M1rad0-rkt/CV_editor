# CV Studio

Créateur de CV : éditeur, aperçu réel du PDF, vue robot, analyse ATS, versions multiples. React + Vite + Supabase.

## 1. Lancer en local
    npm install
    npm run dev
Sans variables d'environnement, l'application fonctionne en mode local (données dans le navigateur).

## 2. Supabase
1. Créer un projet sur supabase.com.
2. SQL Editor : coller et exécuter `supabase/schema.sql`.
3. Project Settings > API : copier l'URL du projet et la clé publique (`anon` / publishable). Ne jamais utiliser la clé `service_role`.
4. Copier `.env.example` en `.env.local` et remplir les deux valeurs.

## 3. Vercel
1. Pousser ce dossier sur un dépôt GitHub.
2. Vercel > Add New > Project > importer le dépôt (framework détecté : Vite).
3. Ajouter `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans Environment Variables, puis Deploy.
4. Supabase > Authentication > URL Configuration : mettre l'adresse Vercel dans « Site URL ».

## 4. Importer votre CV
Bouton « Importer » puis choisir `mon-cv.json`. Ce fichier contient vos données personnelles : ne le mettez pas sur GitHub.

## Limites
- Les polices PDF standard couvrent le latin occidental ; les autres caractères (emoji, etc.) sont retirés.
- Le score ATS est indicatif.
- En cas de modification simultanée sur deux appareils, la version la plus récente l'emporte.
