-- =====================================================================
-- 076 — Indicar alguém só com o e-mail
-- Antes o WhatsApp era obrigatório. Agora basta o WhatsApp OU o e-mail.
-- Evita repetidos pelo número e também pelo e-mail.
-- Precisa do 074 e do 075. Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

create or replace function public.indicar_contato(p_nome text, p_whatsapp text, p_email text default '', p_identificar boolean default false)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_eu     uuid := public.meu_cliente_id();
  v_numero text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
  v_email  text := left(lower(trim(coalesce(p_email, ''))), 120);
begin
  if v_eu is null then raise exception 'Entre na sua conta para indicar.'; end if;
  if length(trim(coalesce(p_nome, ''))) < 2 then raise exception 'Coloque o nome de quem você quer indicar.'; end if;
  if v_email <> '' and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Confira o e-mail, parece incompleto.'; end if;
  if v_numero = '' and v_email = '' then raise exception 'Coloque o WhatsApp ou o e-mail da pessoa.'; end if;
  if v_numero <> '' then
    if length(v_numero) in (10, 11) then v_numero := '55' || v_numero; end if;
    if length(v_numero) < 12 or length(v_numero) > 13 then raise exception 'Confira o WhatsApp: coloque o DDD e o número.'; end if;
  end if;
  -- Limite para evitar abuso: até 20 indicações por pessoa por dia
  if (select count(*) from public.contatos_vendas
      where indicado_por = v_eu and criado_em > now() - interval '1 day') >= 20 then
    raise exception 'Você já indicou bastante gente hoje. Obrigado! Amanhã dá para indicar mais.';
  end if;
  if v_numero <> '' and exists (select 1 from public.contatos_vendas
             where regexp_replace(whatsapp, '\D', '', 'g') in (v_numero, substr(v_numero, 3))) then
    return 'ja_existe';
  end if;
  if v_email <> '' and exists (select 1 from public.contatos_vendas where lower(email) = v_email) then
    return 'ja_existe';
  end if;
  insert into public.contatos_vendas (tipo, nome, whatsapp, email, indicado_por, identificar)
  values ('indicado', left(trim(p_nome), 80), v_numero, v_email, v_eu, coalesce(p_identificar, false));
  return 'ok';
end $$;
revoke execute on function public.indicar_contato(text, text, text, boolean) from public, anon;
grant  execute on function public.indicar_contato(text, text, text, boolean) to authenticated;

notify pgrst, 'reload schema';
