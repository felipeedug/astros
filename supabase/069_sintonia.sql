-- Sintonia · Avaliação de Autoconhecimento (página sintonia/)
-- Guarda cada avaliação feita: nome, e-mail, nascimento, respostas e o Índice de Sintonia (0 a 200).
-- Qualquer pessoa pode registrar a própria avaliação (sem login), mas ninguém lê pelo site:
-- só a equipe, pelo Supabase. Rodar uma vez no SQL Editor.

create table if not exists public.sintonia_avaliacoes (
  id          uuid primary key default gen_random_uuid(),
  nome        text not null check (char_length(trim(nome)) between 1 and 120),
  email       text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  nascimento  date not null,
  hora        text check (hora is null or hora ~ '^\d{2}:\d{2}$'),
  respostas   jsonb not null default '{}'::jsonb,
  pontos      int not null check (pontos between 0 and 200),
  total       int not null default 200,
  aceita_emails boolean not null default false,
  criado_em   timestamptz not null default now()
);
create index if not exists sintonia_avaliacoes_email on public.sintonia_avaliacoes (lower(email), criado_em desc);

alter table public.sintonia_avaliacoes enable row level security;
-- Sem políticas de leitura: o site só grava, pela função abaixo

create or replace function public.registrar_sintonia(
  p_nome text, p_email text, p_nascimento date, p_hora text, p_respostas jsonb, p_pontos int, p_aceita_emails boolean default false)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  -- Freio simples contra abuso: no máximo 5 avaliações por e-mail por dia
  if (select count(*) from public.sintonia_avaliacoes
       where lower(email) = lower(trim(p_email)) and criado_em > now() - interval '1 day') >= 5 then
    raise exception 'Muitas avaliações com este e-mail hoje. Tente de novo amanhã.';
  end if;
  insert into public.sintonia_avaliacoes (nome, email, nascimento, hora, respostas, pontos, aceita_emails)
  values (trim(p_nome), lower(trim(p_email)), p_nascimento, nullif(trim(coalesce(p_hora, '')), ''),
          coalesce(p_respostas, '{}'::jsonb), p_pontos, coalesce(p_aceita_emails, false))
  returning id into v_id;
  return v_id;
end $$;

revoke all on function public.registrar_sintonia(text, text, date, text, jsonb, int, boolean) from public;
grant execute on function public.registrar_sintonia(text, text, date, text, jsonb, int, boolean) to anon, authenticated;

select 'sintonia_avaliacoes pronta' as ok;
