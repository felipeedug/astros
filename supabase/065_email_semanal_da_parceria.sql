-- 065 — E-mail semanal da parceria: toda segunda-feira, 9h de Brasília (12h UTC),
-- o banco chama a função email-parceria, que manda o resumo para cada pessoa da parceria.
--
-- ANTES DE RODAR: troque COLE_AQUI_O_SEGREDO (linha mais abaixo) pelo mesmo texto que você
-- colocou no segredo PARCERIA_SEGREDO da função (Edge Functions → Secrets).
-- Rode só depois de conferir a prévia no Painel. Pode rodar de novo: o agendamento é substituído.

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'email-semanal-da-parceria',
  '0 12 * * 1',
  $$
  select net.http_post(
    url     := 'https://tnvzvexolyrrzhoftknp.supabase.co/functions/v1/email-parceria',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-segredo', 'COLE_AQUI_O_SEGREDO'),
    body    := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $$
);

-- Conferência: deve aparecer uma linha, com schedule 0 12 * * 1 e active = true
select jobname, schedule, active from cron.job where jobname = 'email-semanal-da-parceria';

-- Para parar os envios um dia: select cron.unschedule('email-semanal-da-parceria');
