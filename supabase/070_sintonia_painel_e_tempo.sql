-- Sintonia: tempo gasto na avaliação e consulta pelo Painel (rodar depois do 069)
alter table public.sintonia_avaliacoes add column if not exists segundos int check (segundos is null or segundos between 0 and 86400);
alter table public.sintonia_avaliacoes add column if not exists tempo_esgotado boolean not null default false;

-- A função de gravar passa a receber o tempo (troca a assinatura antiga)
drop function if exists public.registrar_sintonia(text, text, date, text, jsonb, int, boolean);
create or replace function public.registrar_sintonia(
  p_nome text, p_email text, p_nascimento date, p_hora text, p_respostas jsonb, p_pontos int,
  p_aceita_emails boolean default false, p_segundos int default null, p_tempo_esgotado boolean default false)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if (select count(*) from public.sintonia_avaliacoes
       where lower(email) = lower(trim(p_email)) and criado_em > now() - interval '1 day') >= 5 then
    raise exception 'Muitas avaliações com este e-mail hoje. Tente de novo amanhã.';
  end if;
  insert into public.sintonia_avaliacoes (nome, email, nascimento, hora, respostas, pontos, aceita_emails, segundos, tempo_esgotado)
  values (trim(p_nome), lower(trim(p_email)), p_nascimento, nullif(trim(coalesce(p_hora, '')), ''),
          coalesce(p_respostas, '{}'::jsonb), p_pontos, coalesce(p_aceita_emails, false), p_segundos, coalesce(p_tempo_esgotado, false))
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.registrar_sintonia(text, text, date, text, jsonb, int, boolean, int, boolean) from public;
grant execute on function public.registrar_sintonia(text, text, date, text, jsonb, int, boolean, int, boolean) to anon, authenticated;

-- Leitura para o Painel: só a administração
create or replace function public.adm_listar_sintonia()
returns setof public.sintonia_avaliacoes language plpgsql security definer stable set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração pode ver as avaliações.'; end if;
  return query select * from public.sintonia_avaliacoes order by criado_em desc;
end $$;
revoke all on function public.adm_listar_sintonia() from public;
grant execute on function public.adm_listar_sintonia() to authenticated;

select 'sintonia: tempo e painel prontos' as ok;
