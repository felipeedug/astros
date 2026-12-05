-- =====================================================================
-- 061 — Central das parceiras: uma regra de valor só, no banco
-- • clientes.tipo_parceiro: 'parceira' (pessoa, recebe repasse) ou 'canal'
--   (link só para medir de onde as pessoas vêm: ee-linkedin, extam...).
-- • regras_repasse: a porcentagem de cada parte (Membro Fundador e outras
--   compras), calculadas separadas. Para mudar: edite a tabela no Table Editor.
-- • linhas_de_valor(): cada valor que entrou, já sem a taxa da InfinitePay.
--   É a ÚNICA regra: o Painel e a página da parceira usam esta função.
-- • central_das_parceiras() (só admin) e painel_da_parceira(id) (a parceira
--   vê só a dela; o admin vê a de qualquer uma).
-- Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

-- ---------------------------------------------------------------- tipo
alter table public.clientes add column if not exists tipo_parceiro text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'clientes_tipo_parceiro_valido') then
    alter table public.clientes add constraint clientes_tipo_parceiro_valido
      check (tipo_parceiro is null or tipo_parceiro in ('parceira', 'canal'));
  end if;
end $$;

-- Os links de canal criados pelo Felipe (LinkedIn e ex-colegas da TAM)
update public.clientes set tipo_parceiro = 'canal'
where lower(codigo_indicacao) in ('ee-linkedin', 'extam') and tipo_parceiro is distinct from 'canal';
update public.clientes set tipo_parceiro = 'parceira'
where parceiro and tipo_parceiro is null;

-- Só admin muda o tipo (mesma proteção dos outros campos de indicação)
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
       or new.codigo_indicacao is distinct from old.codigo_indicacao
       or new.valor_fundador_centavos is distinct from old.valor_fundador_centavos
       or (new.indicado_por is distinct from old.indicado_por
           and coalesce(current_setting('app.registrando_indicacao', true), '') <> 'sim') then
      raise exception 'Somente administradores podem alterar este campo.';
    end if;
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------- regras
create table if not exists public.regras_repasse (
  categoria     text primary key check (categoria in ('fundador', 'outras')),
  percentual    numeric(5,2) not null check (percentual between 0 and 100),
  vale_desde    date,          -- compras antes desta data não geram repasse; vazio = todas
  observacao    text,
  atualizado_em timestamptz not null default now()
);
alter table public.regras_repasse enable row level security;
drop policy if exists regras_repasse_admin on public.regras_repasse;
create policy regras_repasse_admin on public.regras_repasse for all to authenticated
  using (public.sou_admin()) with check (public.sou_admin());
grant select, insert, update, delete on public.regras_repasse to authenticated;
grant all on public.regras_repasse to service_role;

insert into public.regras_repasse (categoria, percentual, observacao) values
  ('fundador', 50, 'Associação de Membro Fundador das pessoas indicadas'),
  ('outras',   50, 'Outras compras das pessoas indicadas (Mapa da Vida, Árvore, presentes que elas compraram)')
on conflict (categoria) do nothing;

-- ---------------------------------------------------------------- taxa
-- Taxas da InfinitePay (plano 1 dia útil). Pix: 0%. Cartão: 4,2% (crédito à vista;
-- o site não sabe em quantas parcelas foi). Outras formas: sem taxa.
create or replace function public.taxa_infinitepay(p_forma text)
returns numeric language sql immutable set search_path = public as $$
  select case
    when coalesce(p_forma, '') ~* 'pix' then 0
    when coalesce(p_forma, '') ~* '(cred|card|cart|deb)' then 0.042
    else 0
  end::numeric;
$$;

-- ---------------------------------------------------------------- a regra
-- Uma linha por valor que entrou, de cada pessoa:
--   fundador: item membro-fundador de pedido pago pelo site (líquido da taxa)
--             + Fundador cadastrado à mão ou importado (origem pagamento/importacao,
--               sem referência externa) = R$ 49,85 cada.
--             Se clientes.valor_fundador_centavos estiver preenchido, ele substitui tudo isso.
--   outras:   demais itens de pedidos pagos (líquido da taxa)
--             + compras registradas à mão (origem pagamento, sem referência externa).
-- Presente conta para quem COMPROU (o pedido é de quem pagou).
-- repasse = líquido × percentual da categoria (sem arredondar; arredonda no total).
create or replace function public.linhas_de_valor()
returns table (cliente_id uuid, categoria text, descricao text, quando timestamptz,
               liquido_centavos integer, presente boolean, repasse numeric)
language sql stable security definer set search_path = public as $$
  with base as (
    select p.cliente_id,
           case when i->>'slug' = 'membro-fundador' then 'fundador' else 'outras' end as categoria,
           coalesce(nullif(i->>'nome', ''), 'Compra pelo site') as descricao,
           coalesce(p.pago_em, p.criado_em) as quando,
           round(coalesce(nullif(i->>'preco_centavos', '')::numeric, 0)
                 * (1 - public.taxa_infinitepay(p.forma_pagamento)))::integer as liquido,
           coalesce(i->>'presente', '') = 'true' as presente
    from public.pedidos p
    cross join lateral jsonb_array_elements(
      case when jsonb_typeof(p.itens) = 'array' then p.itens else '[]'::jsonb end) as i
    where p.status = 'pago'
    union all
    select a.cliente_id, 'fundador', 'Membro Fundador (registrado no Painel)', a.inicio, 4985, false
    from public.assinaturas a
    where a.plano_id = 'fundador' and a.origem in ('pagamento', 'importacao') and a.referencia_externa is null
    union all
    select x.cliente_id, 'outras', coalesce(pr.nome, 'Compra registrada no Painel'), x.pago_em,
           coalesce(x.valor_centavos, 0), false
    from public.compras x
    left join public.produtos pr on pr.id = x.produto_id
    where x.status = 'pago' and x.origem = 'pagamento' and x.referencia_externa is null
  ),
  ajustado as (
    select b.* from base b
    join public.clientes c on c.id = b.cliente_id
    where not (b.categoria = 'fundador' and c.valor_fundador_centavos is not null)
    union all
    select c.id, 'fundador', 'Membro Fundador (valor informado no Painel)',
           coalesce((select min(a.inicio) from public.assinaturas a
                     where a.cliente_id = c.id and a.plano_id = 'fundador'), c.criado_em),
           c.valor_fundador_centavos, false
    from public.clientes c
    where c.valor_fundador_centavos is not null
  )
  select a.cliente_id, a.categoria, a.descricao, a.quando, a.liquido, a.presente,
         case when r.categoria is null then 0
              when r.vale_desde is not null and (a.quando at time zone 'America/Sao_Paulo')::date < r.vale_desde then 0
              else a.liquido * r.percentual / 100 end
  from ajustado a
  left join public.regras_repasse r on r.categoria = a.categoria;
$$;

-- Situação de cada pessoa (Fundador ativo, pago ou de apoio) e nome para mostrar
create or replace function public.pessoas_para_indicacoes()
returns table (id uuid, nome text, email text, whatsapp text, criado_em timestamptz,
               indicado_por uuid, parceiro boolean, tipo_parceiro text, codigo_indicacao text,
               fundador boolean, fundador_pago boolean, fundador_desde timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id,
         coalesce(nullif(trim(c.nome), ''),
                  (select m.nome from public.mapas_nascimento m where m.cliente_id = c.id and m.proprio limit 1)),
         c.email, c.whatsapp, c.criado_em, c.indicado_por, c.parceiro,
         case when c.parceiro then coalesce(c.tipo_parceiro, 'parceira') end,
         c.codigo_indicacao,
         f.cliente_id is not null, coalesce(f.pago, false), f.desde
  from public.clientes c
  left join (
    select a.cliente_id, bool_or(a.origem in ('pagamento', 'importacao')) as pago, min(a.inicio) as desde
    from public.assinaturas a
    where a.plano_id = 'fundador' and a.status = 'ativa' and (a.fim is null or a.fim > now())
    group by a.cliente_id
  ) f on f.cliente_id = c.id;
$$;

-- Estas duas enxergam tudo: ninguém chama direto, só as funções abaixo.
revoke execute on function public.linhas_de_valor() from public, anon, authenticated;
revoke execute on function public.pessoas_para_indicacoes() from public, anon, authenticated;
grant  execute on function public.linhas_de_valor() to service_role;
grant  execute on function public.pessoas_para_indicacoes() to service_role;

-- ---------------------------------------------------------------- uma parceira
-- p_admin = true acrescenta e-mail e ids (para o Painel). A parceira vê nome,
-- desde quando está no cadastro, WhatsApp (para dar boas-vindas) e valores.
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
           coalesce(sum(v_fundador), 0) as v_fundador, coalesce(sum(v_outras), 0) as v_outras,
           round(coalesce(sum(r_fundador), 0))::bigint as r_fundador,
           round(coalesce(sum(r_outras), 0))::bigint as r_outras
    from indicadas
  ),
  pago as (select coalesce(sum(valor_centavos), 0)::bigint as total from public.repasses where parceiro_id = p_parceiro)
  select jsonb_build_object(
    'id', eu.id,
    'nome', coalesce(eu.nome, case when p_admin then eu.email end, 'Parceira(o)'),
    'tipo', eu.tipo_parceiro,
    'codigo', eu.codigo_indicacao,
    'regras', (select coalesce(jsonb_agg(jsonb_build_object('categoria', categoria, 'percentual', percentual, 'vale_desde', vale_desde)), '[]'::jsonb) from public.regras_repasse),
    'totais', jsonb_build_object(
      'pessoas', tot.pessoas, 'fundadores', tot.fundadores,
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
  from pessoas eu, tot, pago
  where eu.id = p_parceiro;
$$;
revoke execute on function public.dados_da_parceira(uuid, boolean) from public, anon, authenticated;
grant  execute on function public.dados_da_parceira(uuid, boolean) to service_role;

-- A página da parceira. Sem id = a minha. Com id de outra pessoa = só admin.
create or replace function public.painel_da_parceira(p_parceiro uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_eu    uuid := public.meu_cliente_id();
  v_admin boolean := public.sou_admin();
  v_alvo  uuid := coalesce(p_parceiro, v_eu);
begin
  if v_eu is null then raise exception 'Entre na sua conta para ver esta página.'; end if;
  if v_alvo <> v_eu and not v_admin then
    raise exception 'Você só pode ver as suas próprias indicações.';
  end if;
  if not v_admin and not exists (select 1 from public.clientes where id = v_alvo and parceiro) then
    raise exception 'Esta página é para parceiras(os) de indicação.';
  end if;
  return public.dados_da_parceira(v_alvo, v_admin);
end $$;
revoke execute on function public.painel_da_parceira(uuid) from public, anon;
grant  execute on function public.painel_da_parceira(uuid) to authenticated;

-- ---------------------------------------------------------------- central (só admin)
create or replace function public.central_das_parceiras()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v jsonb;
begin
  if not public.sou_admin() then raise exception 'Somente administradores.'; end if;
  with pessoas as (select * from public.pessoas_para_indicacoes()),
  linhas as (select * from public.linhas_de_valor()),
  valores as (
    select l.cliente_id,
           sum(l.liquido_centavos) filter (where l.categoria = 'fundador') as v_fundador,
           sum(l.liquido_centavos) filter (where l.categoria = 'outras')   as v_outras
    from linhas l group by l.cliente_id
  ),
  -- quem é parceira (pessoa), mais quem não está marcado mas ainda tem indicações
  parceiras as (
    select p.id from pessoas p
    where (p.parceiro and p.tipo_parceiro = 'parceira')
       or (not p.parceiro and exists (select 1 from pessoas x where x.indicado_por = p.id))
  ),
  canais as (select p.* from pessoas p where p.parceiro and p.tipo_parceiro = 'canal'),
  sem as (select p.*, coalesce(v.v_fundador, 0) as vf, coalesce(v.v_outras, 0) as vo
          from pessoas p left join valores v on v.cliente_id = p.id
          where p.indicado_por is null and coalesce(p.tipo_parceiro, '') <> 'canal')
  select jsonb_build_object(
    'regras', (select coalesce(jsonb_agg(jsonb_build_object('categoria', categoria, 'percentual', percentual, 'vale_desde', vale_desde)), '[]'::jsonb) from public.regras_repasse),
    'totais', (select jsonb_build_object(
        'pessoas', count(*),
        'inscritos_pagos', count(*) filter (where p.fundador and p.fundador_pago),
        'fundadores', count(*) filter (where p.fundador),
        'valor_fundador', coalesce(sum(v.v_fundador), 0),
        'valor_outras', coalesce(sum(v.v_outras), 0))
      from pessoas p left join valores v on v.cliente_id = p.id
      where coalesce(p.tipo_parceiro, '') <> 'canal'),
    'parceiras', (select coalesce(jsonb_agg(
        public.dados_da_parceira(pa.id, true)
          || jsonb_build_object('marcada_parceira', (select parceiro from pessoas where id = pa.id))
        order by lower(coalesce((select nome from pessoas where id = pa.id), ''))), '[]'::jsonb) from parceiras pa),
    'canais', (select coalesce(jsonb_agg(jsonb_build_object(
        'id', c.id, 'nome', coalesce(c.nome, c.codigo_indicacao, c.email), 'codigo', c.codigo_indicacao,
        'pessoas', (select count(*) from pessoas x where x.indicado_por = c.id),
        'fundadores', (select count(*) from pessoas x where x.indicado_por = c.id and x.fundador),
        'fundadores_pagos', (select count(*) from pessoas x where x.indicado_por = c.id and x.fundador and x.fundador_pago))
        order by lower(coalesce(c.codigo_indicacao, ''))), '[]'::jsonb) from canais c),
    'sem_indicacao', (select jsonb_build_object(
        'pessoas', count(*),
        'fundadores', count(*) filter (where fundador),
        'inscritos_pagos', count(*) filter (where fundador and fundador_pago),
        'valor_fundador', coalesce(sum(vf), 0), 'valor_outras', coalesce(sum(vo), 0)) from sem)
  ) into v;
  return v;
end $$;
revoke execute on function public.central_das_parceiras() from public, anon;
grant  execute on function public.central_das_parceiras() to authenticated;

-- ---------------------------------------------------------------- conferir
-- Depois de rodar, confira no próprio SQL Editor (aqui você é o dono do banco):
--   select categoria, count(*), sum(liquido_centavos) / 100.0 as reais, round(sum(repasse)) / 100.0 as repasse_reais
--   from public.linhas_de_valor() group by categoria;
