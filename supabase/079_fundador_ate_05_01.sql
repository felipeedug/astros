-- =====================================================================
-- 079 — Membro Fundador prorrogado até 05/01/2027, 23h59
-- • As vendas do Membro Fundador continuam abertas até 05/01/2027 (antes: 14/12).
-- • Quem virar Fundador até lá continua ganhando o Mapa da Vida para presentear.
-- Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

update public.produtos
   set venda_ate = timestamptz '2027-01-05 23:59:59-03'
 where slug = 'membro-fundador';

create or replace function public.presente_ao_virar_fundador()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.plano_id = 'fundador' and new.status = 'ativa' and now() < timestamptz '2027-01-06 00:00:00-03' then
    perform public.dar_presente_de_fundador(new.cliente_id);
  end if;
  return new;
end $$;

-- Conferência: a nova data de encerramento
select slug, venda_ate at time zone 'America/Sao_Paulo' as vendas_ate_horario_de_brasilia
  from public.produtos where slug = 'membro-fundador';
