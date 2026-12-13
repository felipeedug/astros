-- =====================================================================
-- 075 — Indicar alguém (página indicar.html, para quem está logado)
-- A pessoa passa nome + WhatsApp (e o e-mail, se quiser) de alguém com o
-- perfil da comunidade, e escolhe se podemos dizer que foi ela.
-- O contato entra na lista "Indicados" da tela Contatos do dia (074),
-- com quem indicou guardado (base dos pontos da gamificação).
-- Precisa do 074. Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

alter table public.contatos_vendas add column if not exists email text not null default '';
alter table public.contatos_vendas add column if not exists identificar boolean not null default false;

-- Indica alguém. Devolve 'ok' ou 'ja_existe' (número já na lista).
create or replace function public.indicar_contato(p_nome text, p_whatsapp text, p_email text default '', p_identificar boolean default false)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_eu     uuid := public.meu_cliente_id();
  v_numero text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
begin
  if v_eu is null then raise exception 'Entre na sua conta para indicar.'; end if;
  if length(trim(coalesce(p_nome, ''))) < 2 then raise exception 'Coloque o nome de quem você quer indicar.'; end if;
  if length(v_numero) in (10, 11) then v_numero := '55' || v_numero; end if;
  if length(v_numero) < 12 or length(v_numero) > 13 then raise exception 'Confira o WhatsApp: coloque o DDD e o número.'; end if;
  -- Limite para evitar abuso: até 20 indicações por pessoa por dia
  if (select count(*) from public.contatos_vendas
      where indicado_por = v_eu and criado_em > now() - interval '1 day') >= 20 then
    raise exception 'Você já indicou bastante gente hoje. Obrigado! Amanhã dá para indicar mais.';
  end if;
  if exists (select 1 from public.contatos_vendas
             where regexp_replace(whatsapp, '\D', '', 'g') in (v_numero, substr(v_numero, 3))) then
    return 'ja_existe';
  end if;
  insert into public.contatos_vendas (tipo, nome, whatsapp, email, indicado_por, identificar)
  values ('indicado', left(trim(p_nome), 80), v_numero, left(lower(trim(coalesce(p_email, ''))), 120), v_eu, coalesce(p_identificar, false));
  return 'ok';
end $$;
revoke execute on function public.indicar_contato(text, text, text, boolean) from public, anon;
grant  execute on function public.indicar_contato(text, text, text, boolean) to authenticated;

-- Quantas pessoas eu indiquei e quantas já entraram (sem mostrar dados de ninguém)
create or replace function public.minhas_indicacoes()
returns table (indicadas integer, entraram integer)
language sql stable security definer set search_path = public as $$
  select count(*)::integer, count(*) filter (where status = 'entrou')::integer
  from public.contatos_vendas where indicado_por = public.meu_cliente_id();
$$;
revoke execute on function public.minhas_indicacoes() from public, anon;
grant  execute on function public.minhas_indicacoes() to authenticated;

notify pgrst, 'reload schema';
