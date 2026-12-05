# AsPrint

Application web de gestion des commandes d'impression, construite avec React, Vite, TypeScript, Tailwind CSS et Supabase.

## Démarrage local

1. Installer Node.js 20 ou supérieur.
2. Installer les dépendances : `npm install`.
3. Copier `.env.example` vers `.env` et renseigner l'URL Supabase ainsi que la clé publique anon.
4. Lancer le serveur : `npm run dev`.
5. Vérifier la compilation : `npm run build`.

## Principes de sécurité

- La clé Supabase anon est destinée au navigateur ; la sécurité des données repose sur les politiques RLS.
- Ne jamais placer `SUPABASE_SERVICE_ROLE_KEY` ou `CRON_SECRET` dans une variable `VITE_*`.
- Le bucket Storage des documents clients devra rester privé.
- Les opérations de suppression et toute opération privilégiée seront exécutées côté serveur.

## État du projet

La fondation frontend est initialisée : navigation de base, thème clair/sombre, accents Orange/Pink/Rose, langues Bambara/Français/Anglais/Arabe et direction RTL pour l'arabe.

Les écrans métier, l'authentification Google, le schéma SQL/RLS, les commandes, l'upload sécurisé, le temps réel, l'impression et le nettoyage automatique seront ajoutés dans les phases suivantes.