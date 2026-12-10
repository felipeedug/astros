-- Sintonia: marca quando o resultado foi enviado por e-mail (função email-sintonia). Rodar depois do 070.
alter table public.sintonia_avaliacoes add column if not exists email_enviado_em timestamptz;
select 'sintonia: e-mail pronto' as ok;
