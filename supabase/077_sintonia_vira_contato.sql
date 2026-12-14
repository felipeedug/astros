-- =====================================================================
-- 077 — Quem faz o Sintonia e não é membro vira contato (lead)
-- Cada avaliação nova de alguém que não é membro ativo entra sozinha na
-- tela Contatos do dia, na aba "Sintonia", para a equipe oferecer depois.
-- Também traz quem já fez a avaliação antes deste arquivo.
-- Precisa do 069 e do 074. Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

-- 1. Novo tipo de contato: 'lead'
alter table public.contatos_vendas drop constraint if exists contatos_vendas_tipo_check;
alter table public.contatos_vendas add constraint contatos_vendas_tipo_check check (tipo in ('membro', 'indicado', 'lead'));

-- 2. Regra: é membro ativo? (pelo e-mail)
create or replace function public.email_e_membro(p_email text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.clientes c join public.assinaturas a on a.cliente_id = c.id
                 where lower(c.email) = lower(trim(p_email)) and a.status = 'ativa' and (a.fim is null or a.fim > now()));
$$;
revoke execute on function public.email_e_membro(text) from public, anon, authenticated;

-- 3. Gatilho: avaliação nova → contato (se não for membro e ainda não estiver na lista)
create or replace function public.sintonia_vira_contato()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.email_e_membro(new.email)
     and not exists (select 1 from public.contatos_vendas v where lower(v.email) = lower(trim(new.email))) then
    insert into public.contatos_vendas (tipo, nome, email, notas)
    values ('lead', left(trim(new.nome), 80), lower(trim(new.email)),
            'Fez o Sintonia em ' || to_char(new.criado_em at time zone 'America/Sao_Paulo', 'DD/MM') || ': ' || round(new.pontos * 100.0 / new.total) || '%');
  end if;
  return new;
end $$;

drop trigger if exists sintonia_vira_contato on public.sintonia_avaliacoes;
create trigger sintonia_vira_contato after insert on public.sintonia_avaliacoes
  for each row execute function public.sintonia_vira_contato();

-- 4. Quem já fez antes (a avaliação mais recente de cada e-mail)
insert into public.contatos_vendas (tipo, nome, email, notas)
select 'lead', left(trim(s.nome), 80), lower(trim(s.email)),
       'Fez o Sintonia em ' || to_char(s.criado_em at time zone 'America/Sao_Paulo', 'DD/MM') || ': ' || round(s.pontos * 100.0 / s.total) || '%'
from (select distinct on (lower(trim(email))) * from public.sintonia_avaliacoes order by lower(trim(email)), criado_em desc) s
where not public.email_e_membro(s.email)
  and not exists (select 1 from public.contatos_vendas v where lower(v.email) = lower(trim(s.email)));

notify pgrst, 'reload schema';
