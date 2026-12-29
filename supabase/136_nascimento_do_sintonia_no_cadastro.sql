-- =====================================================================
-- 136 · O nascimento informado no Sintonia entra no cadastro
--   Antes, data, hora e cidade ficavam só na avaliação, e o Painel mostrava "falta".
--   1. Quem tem cadastro e faz o Sintonia com o mesmo e-mail: o nascimento entra sozinho.
--   2. Quem fez o Sintonia e vira cliente depois: também.
--   3. Quem já fez: botão "Trazer do Sintonia" no Painel.
--   Só preenche quem está sem os dados; nunca troca o que já existe.
--   A pessoa confere na Minha área e, enquanto não confirmar, pode refazer.
-- Precisa do 068 e do 109. Pode rodar de novo sem problema.
-- =====================================================================
begin;

alter table public.mapas_nascimento add column if not exists origem text;
alter table public.mapas_nascimento add column if not exists conferido_em timestamptz;

-- Copia a avaliação mais recente do mesmo e-mail. Devolve true se preencheu.
create or replace function public.trazer_nascimento_do_sintonia(
  p_cliente uuid, p_latitude double precision default null, p_longitude double precision default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare c record; s record; v_partes text[]; n int; v_feitas int;
begin
  select id, nome, email into c from public.clientes where id = p_cliente;
  if c.id is null or c.email is null
     or exists (select 1 from public.mapas_nascimento m where m.cliente_id = c.id and m.proprio) then
    return false;
  end if;
  select a.nome, a.nascimento, a.hora, a.respostas -> '_v' as v into s
    from public.sintonia_avaliacoes a
   where lower(a.email) = lower(trim(c.email)) and coalesce(a.respostas -> '_v' ->> 'lugar', '') <> ''
   order by a.criado_em desc limit 1;
  if not found then return false; end if;

  -- "Cidade, UF, País" (o nome da cidade pode ter vírgula)
  v_partes := string_to_array(s.v ->> 'lugar', ', ');
  n := array_length(v_partes, 1);
  if n < 3 then return false; end if;

  insert into public.mapas_nascimento
    (cliente_id, proprio, nome, data_nascimento, hora_nascimento, hora_desconhecida, pais, regiao, cidade, latitude, longitude, origem)
  values (c.id, true, coalesce(nullif(trim(c.nome), ''), s.nome), s.nascimento, coalesce(s.hora, '12:00')::time, s.hora is null,
          v_partes[n], nullif(v_partes[n - 1], ''), array_to_string(v_partes[1:n - 2], ', '),
          coalesce(p_latitude, case when jsonb_typeof(s.v -> 'lat') = 'number' then (s.v ->> 'lat')::double precision end),
          coalesce(p_longitude, case when jsonb_typeof(s.v -> 'lon') = 'number' then (s.v ->> 'lon')::double precision end),
          'sintonia')
  on conflict do nothing;
  get diagnostics v_feitas = row_count;
  return v_feitas > 0;
end $$;
revoke all on function public.trazer_nascimento_do_sintonia(uuid, double precision, double precision) from public, anon, authenticated;

-- 1. Avaliação nova. Se algo falhar aqui, a avaliação é guardada do mesmo jeito.
create or replace function public.sintonia_preenche_nascimento()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.trazer_nascimento_do_sintonia(c.id) from public.clientes c where lower(trim(c.email)) = lower(new.email);
  return null;
exception when others then
  raise warning 'Nascimento do Sintonia não copiado: %', sqlerrm;
  return null;
end $$;
revoke all on function public.sintonia_preenche_nascimento() from public, anon, authenticated;
drop trigger if exists sintonia_preenche_nascimento on public.sintonia_avaliacoes;
create trigger sintonia_preenche_nascimento after insert on public.sintonia_avaliacoes
  for each row execute function public.sintonia_preenche_nascimento();

-- 2. Cadastro novo de quem já tinha feito. Se falhar, o cadastro (e a compra) seguem normais.
create or replace function public.cliente_novo_traz_nascimento()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.trazer_nascimento_do_sintonia(new.id);
  return null;
exception when others then
  raise warning 'Nascimento do Sintonia não copiado: %', sqlerrm;
  return null;
end $$;
revoke all on function public.cliente_novo_traz_nascimento() from public, anon, authenticated;
drop trigger if exists cliente_novo_traz_nascimento on public.clientes;
create trigger cliente_novo_traz_nascimento after insert on public.clientes
  for each row execute function public.cliente_novo_traz_nascimento();

-- 3. Painel: quem está sem os dados, e o botão que traz (o site manda as coordenadas da cidade)
create or replace function public.adm_nascimentos_no_sintonia()
returns table (cliente_id uuid, nome text, lugar text, latitude double precision, longitude double precision)
language plpgsql security definer stable set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração pode ver isto.'; end if;
  return query
    select c.id, coalesce(c.nome, s.nome), s.respostas -> '_v' ->> 'lugar',
           case when jsonb_typeof(s.respostas -> '_v' -> 'lat') = 'number' then (s.respostas -> '_v' ->> 'lat')::double precision end,
           case when jsonb_typeof(s.respostas -> '_v' -> 'lon') = 'number' then (s.respostas -> '_v' ->> 'lon')::double precision end
      from public.clientes c
      join lateral (select a.nome, a.respostas from public.sintonia_avaliacoes a
                     where lower(a.email) = lower(trim(c.email)) and coalesce(a.respostas -> '_v' ->> 'lugar', '') <> ''
                     order by a.criado_em desc limit 1) s on true
     where not exists (select 1 from public.mapas_nascimento m where m.cliente_id = c.id and m.proprio)
     order by 2;
end $$;
revoke all on function public.adm_nascimentos_no_sintonia() from public, anon;
grant execute on function public.adm_nascimentos_no_sintonia() to authenticated;

create or replace function public.adm_trazer_nascimento(p_cliente uuid, p_latitude double precision, p_longitude double precision)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração pode fazer isto.'; end if;
  return public.trazer_nascimento_do_sintonia(p_cliente, p_latitude, p_longitude);
end $$;
revoke all on function public.adm_trazer_nascimento(uuid, double precision, double precision) from public, anon;
grant execute on function public.adm_trazer_nascimento(uuid, double precision, double precision) to authenticated;

-- 4. A pessoa confere na Minha área: "Está certo" fecha; "Corrigir" limpa para ela preencher de novo.
--    Só vale para o que veio do Sintonia e ainda não foi confirmado.
create or replace function public.conferir_meu_nascimento(p_certo boolean)
returns boolean language plpgsql security definer set search_path = public as $$
declare v_feitas int;
begin
  if p_certo is null then return false; end if;
  if p_certo then
    update public.mapas_nascimento set conferido_em = now()
     where cliente_id = public.meu_cliente_id() and proprio and origem = 'sintonia' and conferido_em is null;
  else
    delete from public.mapas_nascimento
     where cliente_id = public.meu_cliente_id() and proprio and origem = 'sintonia' and conferido_em is null;
  end if;
  get diagnostics v_feitas = row_count;
  return v_feitas > 0;
end $$;
revoke all on function public.conferir_meu_nascimento(boolean) from public, anon;
grant execute on function public.conferir_meu_nascimento(boolean) to authenticated;

commit;
notify pgrst, 'reload schema';

-- Conferência: deve dar true
select count(*) = 2 as tudo_certo from pg_trigger
 where tgname in ('sintonia_preenche_nascimento', 'cliente_novo_traz_nascimento');
