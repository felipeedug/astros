-- =====================================================================
-- 059 — E-mail automático da compra + "Registrar presente" no Painel
-- • Cada pedido guarda se o e-mail da compra já foi enviado (para ir só um).
--   Pedidos que já estavam pagos ficam como "antigo": não recebem e-mail automático.
-- • A administração pode registrar um presente para alguém enviar, sem pagamento
--   (teste, cortesia ou pago por fora). Não cria pedido e não entra nas vendas.
-- Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

-- ---------------------------------------------------------------- E-mail da compra
do $$
begin
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'pedidos' and column_name = 'email_situacao') then
    alter table public.pedidos add column email_situacao text not null default 'pendente';
    -- Só na primeira vez: quem comprou antes não recebe e-mail automático
    execute 'update public.pedidos set email_situacao = ''antigo'' where status = ''pago''';
  end if;
end $$;
alter table public.pedidos
  add column if not exists email_tentativa_em timestamptz,
  add column if not exists email_enviado_em   timestamptz,
  add column if not exists email_tentativas   integer not null default 0;
alter table public.pedidos drop constraint if exists pedidos_email_situacao_ok;
alter table public.pedidos add constraint pedidos_email_situacao_ok
  check (email_situacao in ('antigo', 'pendente', 'enviando', 'enviado', 'erro'));

-- Reserva o envio: de vários avisos ao mesmo tempo, só um recebe "true" e envia.
-- p_reenviar = true: pedido pela administração no Painel (a função confere quem pediu).
create or replace function public.reservar_email_compra(p_pedido uuid, p_reenviar boolean default false)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update public.pedidos
     set email_situacao = 'enviando', email_tentativa_em = now(), email_tentativas = email_tentativas + 1
   where id = p_pedido
     and status = 'pago'
     and case
           when p_reenviar then email_situacao <> 'enviando' or email_tentativa_em < now() - interval '2 minutes'
           else email_situacao = 'pendente'
                or (email_situacao in ('erro', 'enviando') and email_tentativas < 5
                    and email_tentativa_em < now() - interval '5 minutes')
         end;
  return found;
end $$;
revoke execute on function public.reservar_email_compra(uuid, boolean) from public, anon, authenticated;
grant  execute on function public.reservar_email_compra(uuid, boolean) to service_role;

-- ---------------------------------------------------------------- Registrar presente
alter table public.presentes
  add column if not exists registrado_por uuid references public.clientes (id) on delete set null;

-- Cria um presente para p_cliente enviar a outra pessoa (só administração)
create or replace function public.adm_registrar_presente(p_cliente uuid, p_produto uuid, p_motivo text)
returns text language plpgsql security definer set search_path = public as $$
declare v_codigo text;
begin
  if not coalesce(public.sou_admin(), false) then
    raise exception 'Só a administração pode registrar presentes.';
  end if;
  if coalesce(p_motivo, '') not in ('teste', 'cortesia', 'pagamento') then
    raise exception 'Escolha o motivo do presente.';
  end if;
  if not exists (select 1 from public.clientes where id = p_cliente) then
    raise exception 'Cliente não encontrado.';
  end if;
  if not exists (select 1 from public.produtos
                  where id = p_produto and ativo and permite_presente and concede_plano is null) then
    raise exception 'Este produto não pode ser dado de presente.';
  end if;
  v_codigo := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  insert into public.presentes (codigo, produto_id, comprador_id, origem, visivel, registrado_por)
  values (v_codigo, p_produto, p_cliente, 'equipe-' || p_motivo, true, public.meu_cliente_id());
  return v_codigo;
end $$;
revoke execute on function public.adm_registrar_presente(uuid, uuid, text) from public, anon;
grant  execute on function public.adm_registrar_presente(uuid, uuid, text) to authenticated;

notify pgrst, 'reload schema';

-- Conferência: 1 linha. As duas últimas colunas precisam dar "false".
select (select count(*) from public.pedidos where email_situacao = 'antigo') as compras_antigas_sem_email,
       (select count(*) from public.produtos where ativo and permite_presente and concede_plano is null) as produtos_para_presente,
       has_function_privilege('anon', 'public.adm_registrar_presente(uuid, uuid, text)', 'execute') as publico_registra_presente,
       has_function_privilege('authenticated', 'public.reservar_email_compra(uuid, boolean)', 'execute') as logado_reserva_email;
