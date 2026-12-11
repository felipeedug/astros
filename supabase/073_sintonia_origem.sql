-- Sintonia: guarda de onde a pessoa veio (etiqueta ?origem= do link ou QR Code, ex.: multimusic). Rodar depois do 072.
alter table public.sintonia_avaliacoes add column if not exists origem text check (origem is null or origem ~ '^[a-z0-9-]{1,40}$');

-- A função de gravar ganha p_origem (opcional: a página antiga continua funcionando)
drop function if exists public.registrar_sintonia(text, text, date, text, jsonb, int, boolean, int, boolean);
create or replace function public.registrar_sintonia(
  p_nome text, p_email text, p_nascimento date, p_hora text, p_respostas jsonb, p_pontos int,
  p_aceita_emails boolean default false, p_segundos int default null, p_tempo_esgotado boolean default false, p_origem text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_origem text := lower(nullif(trim(coalesce(p_origem, '')), ''));
begin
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
revoke all on function public.registrar_sintonia(text, text, date, text, jsonb, int, boolean, int, boolean, text) from public;
grant execute on function public.registrar_sintonia(text, text, date, text, jsonb, int, boolean, int, boolean, text) to anon, authenticated;
select 'sintonia: origem pronta' as ok;
