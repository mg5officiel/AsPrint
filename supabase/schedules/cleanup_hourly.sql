-- Configure this once in the Supabase SQL Editor after enabling pg_cron,
-- pg_net and Vault from Database > Extensions.
-- Replace the two placeholder values with your deployed Vercel URL and the
-- exact CRON_SECRET value configured in Vercel Project Settings.
-- Do not commit real secrets to this file or to Git.

select vault.create_secret(
  'https://YOUR-APP.vercel.app/api/cleanup',
  'asprint_cleanup_url'
);

select vault.create_secret(
  'REPLACE_WITH_THE_SAME_CRON_SECRET_AS_VERCEL',
  'asprint_cleanup_bearer'
);

select cron.schedule(
  'asprint-hourly-cleanup',
  '0 * * * *',
  $$
    select net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'asprint_cleanup_url'),
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'asprint_cleanup_bearer')
      ),
      body := jsonb_build_object('source', 'supabase-cron')
    );
  $$
);

-- Monitor execution in the Supabase Dashboard > Integrations > Cron.
-- This runs hourly; deletion is performed on the first successful run after
-- expires_at. The cleanup API is idempotent and logs failed deletions.
