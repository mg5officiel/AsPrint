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

Le fichier `api/cleanup.ts` est une fonction serveur Vercel protégée par `CRON_SECRET`. Le planning horaire est délégué à Supabase Cron dans `supabase/schedules/cleanup_hourly.sql`, afin de ne pas dépendre de la fréquence Cron autorisée par le plan Vercel Hobby.

1. Dans Supabase, activer les extensions `pg_cron`, `pg_net` et Vault.
2. Définir `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` et `CRON_SECRET` dans les variables d'environnement Vercel.
3. Dans `cleanup_hourly.sql`, remplacer les deux valeurs factices par l'URL de production et le même `CRON_SECRET` que dans Vercel. Exécuter ce script une seule fois dans Supabase SQL Editor.
4. Vérifier les exécutions dans Supabase > Integrations > Cron.

À chaque exécution, la fonction supprime d'abord les fichiers du bucket privé, puis les commandes expirées. Les échecs sont inscrits dans `cleanup_logs` pour une nouvelle tentative au passage suivant. La suppression est déclenchée au premier passage réussi après `expires_at` ; elle n'est donc pas garantie à la seconde exacte des 24 heures.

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
- Fonction Vercel de nettoyage planifié, déclenchée par Supabase Cron toutes les heures.
- Parcours client de commande avec génération d'URL d'upload signée et reprise idempotente des envois.
- API administrateur authentifiée pour les boutiques et les commandes.
- Première interface de suivi des commandes avec notifications Realtime.

Le parcours public de commande et l'upload signé sont en place. Le tableau de bord dispose d'une première liste de commandes, de filtres, de détails, de liens signés temporaires, de changements d'état et d'une écoute Realtime. La création guidée de boutique, les paramètres complets, les statistiques, l'impression multi-fichiers et l'affiche QR restent à finaliser et à tester.
