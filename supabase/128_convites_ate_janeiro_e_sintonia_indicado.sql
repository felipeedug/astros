-- 128 · 1. Os convites de Membro Fundador valem até 31/01/2027 (antes: 05/01), com o Mapa da Vida para presentear.
--       2. Quem fez o Sintonia pelo link de alguém (sintonia/?indicacao=CODIGO) e compra ou se cadastra depois,
--          mesmo em outro aparelho, já fica com a indicação dessa pessoa.
-- Pode rodar de novo.

update public.produtos set venda_ate = timestamptz '2027-01-31 23:59:59-03' where slug = 'membro-fundador';

create or replace function public.presente_ao_virar_fundador()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.plano_id = 'fundador' and new.status = 'ativa' and now() < timestamptz '2027-02-01 00:00:00-03' then
    perform public.dar_presente_de_fundador(new.cliente_id);
  end if;
  return new;
end $$;

-- O Sintonia guarda em "origem" o código de quem indicou, no formato "de-CODIGO".
-- Só vale para cadastro novo e sem indicação; nunca troca uma que já existe nem impede o cadastro.
create or replace function public.indicacao_pelo_sintonia()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.indicado_por is null and new.email is not null then
    begin
      select p.id into new.indicado_por
        from public.sintonia_avaliacoes s
        join public.clientes p on p.parceiro and lower(p.codigo_indicacao) = substr(s.origem, 4)
       where s.origem like 'de-%' and lower(s.email) = lower(trim(new.email))
         and lower(p.email) <> lower(trim(new.email))
       order by s.criado_em desc limit 1;
    exception when others then new.indicado_por := null;
    end;
  end if;
  return new;
end $$;
revoke execute on function public.indicacao_pelo_sintonia() from public, anon, authenticated;
drop trigger if exists indicacao_pelo_sintonia on public.clientes;
create trigger indicacao_pelo_sintonia before insert on public.clientes
  for each row execute function public.indicacao_pelo_sintonia();

-- Conferência 1 (última data) e 2 (os links de cada pessoa)
select coalesce(nome, email) as quem,
       'https://entreestrelas.com/sintonia/?indicacao=' || codigo_indicacao as link_do_sintonia,
       'https://entreestrelas.com/convite/comunidade/?de=' || codigo_indicacao as link_da_comunidade,
       'https://entreestrelas.com/convite/?de=' || codigo_indicacao as link_do_fundador,
       (select to_char(venda_ate at time zone 'America/Sao_Paulo', 'DD/MM/YYYY') from public.produtos where slug = 'membro-fundador') as fundador_ate
from public.clientes where parceiro and coalesce(tipo_parceiro, '') <> 'canal' and codigo_indicacao is not null order by 1;
