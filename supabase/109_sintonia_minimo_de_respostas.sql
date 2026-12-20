-- =====================================================================
-- 109 — Sintonia: sem responder, não conta como avaliação feita
-- 1. Uma avaliação só é guardada com pelo menos 6 das 12 situações respondidas
--    (a página sintonia/ também barra; aqui é a garantia).
-- 2. As que já estão na base sem NENHUMA resposta saem para o arquivo.
-- Rodar depois do 073. Pode rodar de novo.
-- =====================================================================
begin;

-- Quantas situações a pessoa respondeu
create or replace function public.sintonia_respondidas(p_respostas jsonb)
returns integer language sql immutable set search_path = public as $$
  select count(*)::integer
    from jsonb_each(case when jsonb_typeof(p_respostas) = 'object' then p_respostas else '{}'::jsonb end) as r(chave, valor)
   where jsonb_typeof(r.valor) = 'object' and r.valor ->> 'escolhido' is not null;
$$;

create or replace function public.registrar_sintonia(
  p_nome text, p_email text, p_nascimento date, p_hora text, p_respostas jsonb, p_pontos int,
  p_aceita_emails boolean default false, p_segundos int default null, p_tempo_esgotado boolean default false, p_origem text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_origem text := lower(nullif(trim(coalesce(p_origem, '')), ''));
begin
  if public.sintonia_respondidas(p_respostas) < 6 then
    raise exception 'Responda pelo menos 6 situações para ver o seu resultado.';
  end if;
  if (select count(*) from public.sintonia_avaliacoes
       where lower(email) = lower(trim(p_email)) and criado_em > now() - interval '1 day') >= 5 then
    raise exception 'Muitas avaliações com este e-mail hoje. Tente de novo amanhã.';
  end if;
  if v_origem is not null and v_origem !~ '^[a-z0-9-]{1,40}$' then v_origem := null; end if;
  insert into public.sintonia_avaliacoes (nome, email, nascimento, hora, respostas, pontos, aceita_emails, segundos, tempo_esgotado, origem)
  values (trim(p_nome), lower(trim(p_email)), p_nascimento, nullif(trim(coalesce(p_hora, '')), ''),
          coalesce(p_respostas, '{}'::jsonb), p_pontos, coalesce(p_aceita_emails, false), p_segundos, coalesce(p_tempo_esgotado, false), v_origem)
  returning id into v_id;
  return v_id;
end $$;

-- Arquivo das avaliações retiradas (só pelo Supabase; o site não lê)
create table if not exists public.sintonia_avaliacoes_arquivo (like public.sintonia_avaliacoes);
alter table public.sintonia_avaliacoes_arquivo add column if not exists arquivada_em timestamptz not null default now();
alter table public.sintonia_avaliacoes_arquivo enable row level security;
revoke all on public.sintonia_avaliacoes_arquivo from public, anon, authenticated;

with tiradas as (
  delete from public.sintonia_avaliacoes s
   where s.pontos = 0 and public.sintonia_respondidas(s.respostas) = 0
  returning s.*
)
insert into public.sintonia_avaliacoes_arquivo select t.*, now() from tiradas t;

commit;
notify pgrst, 'reload schema';

-- Conferência: quem saiu agora e quem ficou, com quantas situações cada pessoa respondeu
select 'saiu' as situacao, nome, round(pontos * 100.0 / nullif(total, 0)) as indice_pct, public.sintonia_respondidas(respostas) as respondidas
  from public.sintonia_avaliacoes_arquivo where arquivada_em > now() - interval '10 minutes' and public.sintonia_respondidas(respostas) = 0
union all
select 'ficou', nome, round(pontos * 100.0 / nullif(total, 0)), public.sintonia_respondidas(respostas)
  from public.sintonia_avaliacoes
 order by 1 desc, 3 desc;
