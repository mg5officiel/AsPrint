# AsPrint

Application web de gestion des commandes d'impression, construite avec React, Vite, TypeScript, Tailwind CSS et Supabase.

## Démarrage local

1. Installer Node.js 20 ou supérieur.
2. Installer les dépendances : `npm install`.
3. Copier `.env.example` vers `.env`.
4. Renseigner `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` pour le navigateur.
5. Lancer le serveur : `npm run dev`.
6. Vérifier la compilation : `npm run build`.

## Configuration Supabase

1. Créer un projet Supabase.
2. Exécuter les migrations SQL dans l'ordre depuis `supabase/migrations`.
3. Dans Authentication > Providers, activer Google et renseigner les identifiants OAuth.
4. Ajouter les URL de redirection locales et Vercel dans Authentication > URL Configuration.
5. Vérifier que le bucket `asprint-private` est privé.

Les migrations créent les tables, les contraintes, les index, les politiques RLS et le bucket privé. La migration de durcissement retire les insertions publiques directes : la création des commandes et l'envoi des fichiers doivent passer par les fonctions serveur prévues à cet effet.

## Variables Vercel

Définir dans Project Settings > Environment Variables :

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `CRON_SECRET`
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Ne jamais exposer `SUPABASE_SERVICE_ROLE_KEY` ni `CRON_SECRET` au navigateur ou dans une variable `VITE_*`.

## Nettoyage automatique

Le fichier `vercel.json` planifie `/api/cleanup` toutes les heures. La fonction vérifie le secret Bearer, récupère les commandes expirées, supprime d'abord leurs fichiers dans le bucket privé puis supprime les lignes en base. Les échecs sont inscrits dans `cleanup_logs` pour permettre une nouvelle tentative lors du prochain passage.

Le nettoyage est donc exécuté au plus tard lors du prochain passage planifié après l'expiration, et non à la seconde exacte des 24 heures.

## Sécurité

- La clé anon est publique par conception ; les politiques RLS restent la frontière d'accès aux données.
- Le bucket Storage des documents clients est privé.
- Les téléchargements administrateur doivent utiliser des URL signées à durée courte.
- Les opérations privilégiées sont côté serveur.
- Les transitions d'état des commandes sont contrôlées par un trigger SQL.
- Les clients anonymes ne disposent d'aucune politique de lecture des commandes.

## État d'avancement

- Fondation React/Vite/TypeScript/Tailwind et tableau de bord initial.
- Préférences de thème, accents, langues et direction RTL.
- Connexion Google et routes de tableau de bord protégées.
- Schéma Supabase initial, RLS, bucket privé et garde-fou de transitions.
- Fonction Vercel de nettoyage planifié.

Les flux complets de boutique, création de commande, upload avec reprise, gestion détaillée des commandes, Realtime, impression et affiche QR restent à implémenter et à tester.
