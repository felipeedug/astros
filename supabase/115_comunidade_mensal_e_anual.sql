-- =====================================================================
-- 115 · Comunidade: mensal e anual pelo pagamento do próprio site
-- • A pessoa paga na página da comunidade e o acesso é liberado na hora.
-- • Mensal: o site cobra só o 1º mês. As próximas mensalidades são cadastradas
--   à mão no app da InfinitePay (Painel → Clientes → Assinantes da comunidade).
--   O acesso vale 1 mês e mais 5 dias de folga. Quando a equipe marca
--   "Já cadastrei a cobrança", ele passa a valer sem data de fim.
-- • Anual: 12 meses de acesso.
-- • Membro Fundador continua exatamente igual (sem data de fim).
-- Rode ANTES de atualizar as funções criar-pagamento e email-compra. Pode rodar de novo
-- (não mexe no preço, se ele já tiver sido mudado no Table Editor).
--
-- Quando a abertura acabar (quem já entrou continua pagando o que combinou):
--   update public.produtos set preco_centavos = 4580  where slug = 'comunidade-mensal';
--   update public.produtos set preco_centavos = 45800 where slug = 'comunidade-anual';
-- =====================================================================

-- Quando a equipe cadastrou a cobrança das próximas mensalidades (só no mensal)
alter table public.assinaturas add column if not exists cobranca_cadastrada_em timestamptz;

insert into public.planos (id, nome, descricao, inclui_todos_produtos)
values ('comunidade', 'Comunidade', 'Assinatura com acesso a todas as análises.', true)
on conflict (id) do nothing;

-- validade_meses, em produto que concede plano = por quantos meses o pagamento libera o acesso
insert into public.produtos (slug, nome, descricao, preco_centavos, ativo, nivel, fora_dos_planos, permite_presente, concede_plano, validade_meses, icone, ordem)
values
  ('comunidade-mensal', 'Comunidade Entre Estrelas, mensal', 'Um mês de acesso à comunidade. Renova todo mês.',
   3590, true, 'pago', true, false, 'comunidade', 1, 'estrela', 997),
  ('comunidade-anual', 'Comunidade Entre Estrelas, anual', 'Doze meses de acesso à comunidade.',
   35900, true, 'pago', true, false, 'comunidade', 12, 'estrela', 998)
on conflict (slug) do update set
  concede_plano    = excluded.concede_plano,
  validade_meses   = excluded.validade_meses,
  permite_presente = false,
  fora_dos_planos  = true;

create or replace function public.liberar_pedido(p_pedido uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_pedido public.pedidos;
  v_item   jsonb;
  v_codigo text;
  v_plano  text;
  v_meses  integer;
  v_atual  public.assinaturas;
begin
  select * into v_pedido from public.pedidos where id = p_pedido for update;
  if not found or v_pedido.status = 'pago' then
    return;  -- não existe ou já foi liberado (aviso repetido)
  end if;

  update public.pedidos set status = 'pago', pago_em = now() where id = p_pedido;

  for v_item in select * from jsonb_array_elements(v_pedido.itens) loop
    select concede_plano, validade_meses into v_plano, v_meses
      from public.produtos where id = (v_item ->> 'produto_id')::uuid;

    if v_plano is not null then
      -- Plano: cria a assinatura, se não houver uma valendo. Plano vencido não conta.
      select * into v_atual from public.assinaturas a
       where a.cliente_id = v_pedido.cliente_id and a.plano_id = v_plano and a.status = 'ativa'
         and (a.fim is null or a.fim > now())
       order by a.fim desc nulls first limit 1;
      if not found then
        insert into public.assinaturas (cliente_id, plano_id, origem, referencia_externa, fim)
        values (v_pedido.cliente_id, v_plano, 'pagamento', p_pedido::text,
                case when v_meses is null then null  -- Membro Fundador: sem fim
                     when v_meses = 1 then now() + interval '1 month 5 days'
                     else now() + make_interval(months => v_meses) end);
      elsif v_meses is not null and v_atual.fim is not null then
        -- Pagou de novo com o plano ainda valendo: soma o tempo, não perde o pagamento
        update public.assinaturas set fim = v_atual.fim + make_interval(months => v_meses) where id = v_atual.id;
      end if;
    elsif coalesce((v_item ->> 'presente')::boolean, false) then
      v_codigo := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
      insert into public.presentes (codigo, pedido_id, produto_id, comprador_id)
      values (v_codigo, p_pedido, (v_item ->> 'produto_id')::uuid, v_pedido.cliente_id);
    else
      insert into public.compras (cliente_id, produto_id, valor_centavos, origem, referencia_externa)
      values (v_pedido.cliente_id, (v_item ->> 'produto_id')::uuid,
              (v_item ->> 'preco_centavos')::integer, 'pagamento', p_pedido::text);
    end if;
  end loop;
end $$;
revoke execute on function public.liberar_pedido(uuid) from public, anon, authenticated;
grant execute on function public.liberar_pedido(uuid) to service_role;

notify pgrst, 'reload schema';

-- Conferência: devem aparecer 3 linhas (mensal 3590 e 1 mês, anual 35900 e 12 meses, Fundador sem meses)
select slug, nome, preco_centavos, concede_plano, validade_meses, ativo
  from public.produtos where concede_plano is not null order by slug;
