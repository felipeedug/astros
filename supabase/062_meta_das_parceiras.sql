-- =====================================================================
-- 062 — Meta de cada parceira(o)
-- • clientes.meta_fundadores: quantos Membros Fundadores COM PAGAMENTO a
--   parceira(o) tem como meta. Vazio = 25. Mara 50, Felipe 100.
-- • A página da parceira e a Central mostram "X de Y · Z%".
-- Rode no SQL Editor depois do 061. Pode rodar de novo.
-- =====================================================================

alter table public.clientes add column if not exists meta_fundadores integer;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'clientes_meta_fundadores_valida') then
    alter table public.clientes add constraint clientes_meta_fundadores_valida
      check (meta_fundadores is null or meta_fundadores > 0);
  end if;
end $$;

-- Metas combinadas (só preenche se ainda estiver vazio)
update public.clientes set meta_fundadores = 100 where lower(codigo_indicacao) = 'feg'  and meta_fundadores is null;
update public.clientes set meta_fundadores = 50  where lower(codigo_indicacao) = 'mgm'  and meta_fundadores is null;

-- Só admin muda a meta (mesma proteção dos outros campos de indicação)
create or replace function public.proteger_campos_cliente()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.sou_admin() then
    if new.papel is distinct from old.papel
       or new.email is distinct from old.email
       or new.user_id is distinct from old.user_id
       or new.observacoes is distinct from old.observacoes
       or new.parceiro is distinct from old.parceiro
       or new.tipo_parceiro is distinct from old.tipo_parceiro
       or new.meta_fundadores is distinct from old.meta_fundadores
       or new.codigo_indicacao is distinct from old.codigo_indicacao
       or new.valor_fundador_centavos is distinct from old.valor_fundador_centavos
       or (new.indicado_por is distinct from old.indicado_por
           and coalesce(current_setting('app.registrando_indicacao', true), '') <> 'sim') then
      raise exception 'Somente administradores podem alterar este campo.';
    end if;
  end if;
  return new;
end $$;

-- A mesma função do 061, agora com Fundadores pagos e a meta
create or replace function public.dados_da_parceira(p_parceiro uuid, p_admin boolean)
returns jsonb language sql stable security definer set search_path = public as $$
  with pessoas as (select * from public.pessoas_para_indicacoes()),
  linhas as (select * from public.linhas_de_valor()),
  indicadas as (
    select p.*,
      coalesce((select sum(l.liquido_centavos) from linhas l where l.cliente_id = p.id and l.categoria = 'fundador'), 0) as v_fundador,
      coalesce((select sum(l.liquido_centavos) from linhas l where l.cliente_id = p.id and l.categoria = 'outras'), 0)   as v_outras,
      coalesce((select sum(l.repasse) from linhas l where l.cliente_id = p.id and l.categoria = 'fundador'), 0) as r_fundador,
      coalesce((select sum(l.repasse) from linhas l where l.cliente_id = p.id and l.categoria = 'outras'), 0)   as r_outras
    from pessoas p where p.indicado_por = p_parceiro
  ),
  tot as (
    select count(*) as pessoas,
           count(*) filter (where fundador) as fundadores,
           count(*) filter (where fundador and fundador_pago) as fundadores_pagos,
           coalesce(sum(v_fundador), 0) as v_fundador, coalesce(sum(v_outras), 0) as v_outras,
           round(coalesce(sum(r_fundador), 0))::bigint as r_fundador,
           round(coalesce(sum(r_outras), 0))::bigint as r_outras
    from indicadas
  ),
  pago as (select coalesce(sum(valor_centavos), 0)::bigint as total from public.repasses where parceiro_id = p_parceiro),
  -- Meta de Membros Fundadores com pagamento: a do cadastro; vazio = 25 para parceiras (canais não têm meta)
  meta as (select case when c.meta_fundadores is not null then c.meta_fundadores
                       when c.parceiro and coalesce(c.tipo_parceiro, 'parceira') = 'canal' then null
                       else 25 end as valor
           from public.clientes c where c.id = p_parceiro)
  select jsonb_build_object(
    'id', eu.id,
    'nome', coalesce(eu.nome, case when p_admin then eu.email end, 'Parceira(o)'),
    'tipo', eu.tipo_parceiro,
    'codigo', eu.codigo_indicacao,
    'regras', (select coalesce(jsonb_agg(jsonb_build_object('categoria', categoria, 'percentual', percentual, 'vale_desde', vale_desde)), '[]'::jsonb) from public.regras_repasse),
    'totais', jsonb_build_object(
      'pessoas', tot.pessoas, 'fundadores', tot.fundadores, 'fundadores_pagos', tot.fundadores_pagos,
      'meta', meta.valor,
      'valor_fundador', tot.v_fundador, 'valor_outras', tot.v_outras,
      'repasse_fundador', tot.r_fundador, 'repasse_outras', tot.r_outras,
      'devido', tot.r_fundador + tot.r_outras, 'pago', pago.total,
      'falta', tot.r_fundador + tot.r_outras - pago.total),
    'repasses', (select coalesce(jsonb_agg(jsonb_build_object(
                   'id', case when p_admin then r.id end, 'valor', r.valor_centavos,
                   'pago_em', r.pago_em, 'observacao', r.observacao) order by r.pago_em, r.criado_em), '[]'::jsonb)
                 from public.repasses r where r.parceiro_id = p_parceiro),
    'indicacoes', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', case when p_admin then i.id end,
        'nome', coalesce(i.nome, case when p_admin then i.email end, 'Pessoa sem nome no cadastro'),
        'email', case when p_admin then i.email end,
        'whatsapp', i.whatsapp,
        'desde', i.criado_em,
        'fundador', i.fundador, 'fundador_pago', i.fundador_pago, 'fundador_desde', i.fundador_desde,
        'valor_fundador', i.v_fundador, 'valor_outras', i.v_outras,
        'repasse_fundador', round(i.r_fundador)::bigint, 'repasse_outras', round(i.r_outras)::bigint,
        'compras', (select coalesce(jsonb_agg(jsonb_build_object(
                       'categoria', l.categoria, 'descricao', l.descricao, 'quando', l.quando,
                       'valor', l.liquido_centavos, 'repasse', round(l.repasse)::bigint, 'presente', l.presente)
                     order by l.quando), '[]'::jsonb)
                    from linhas l where l.cliente_id = i.id)
      ) order by i.fundador desc, lower(coalesce(i.nome, i.email))), '[]'::jsonb) from indicadas i)
  )
  from pessoas eu, tot, pago, meta
  where eu.id = p_parceiro;
$$;
revoke execute on function public.dados_da_parceira(uuid, boolean) from public, anon, authenticated;
grant  execute on function public.dados_da_parceira(uuid, boolean) to service_role;

-- ---------------------------------------------------------------- conferir
--   select coalesce(nome, email) as quem, codigo_indicacao, coalesce(meta_fundadores, 25) as meta
--   from public.clientes where parceiro and coalesce(tipo_parceiro, 'parceira') = 'parceira' order by 3 desc, 1;
