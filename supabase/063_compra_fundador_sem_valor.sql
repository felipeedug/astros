-- =====================================================================
-- 063 — Regra de valor: compra "Membro Fundador" sem valor não é outra compra
-- Quem foi cadastrado como Fundador no Painel às vezes também ganhou um
-- "Registrar compra" do produto Membro Fundador, sem valor. Isso aparecia
-- como "outra compra" de R$ 0,00 (ex.: Cintia). O valor do Fundador já vem
-- da assinatura; esse registro agora é ignorado. Com valor preenchido, continua aparecendo.
-- Só troca a função linhas_de_valor() (a mesma regra do Painel e da página da parceira).
-- Rode no SQL Editor depois do 061 e 062. Pode rodar de novo.
-- =====================================================================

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
      -- Membro Fundador registrado também como compra, sem valor: o valor já vem da assinatura
      and not (coalesce(pr.slug, '') = 'membro-fundador' and coalesce(x.valor_centavos, 0) = 0)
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
revoke execute on function public.linhas_de_valor() from public, anon, authenticated;
grant  execute on function public.linhas_de_valor() to service_role;

-- ---------------------------------------------------------------- conferir
-- A linha "Membro Fundador · R$ 0,00" não aparece mais:
--   select c.nome, l.descricao, l.liquido_centavos from public.linhas_de_valor() l
--   join public.clientes c on c.id = l.cliente_id
--   where l.categoria = 'outras' and l.descricao ilike 'membro fundador%';
