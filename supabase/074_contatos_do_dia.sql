-- =====================================================================
-- 074 — Contatos do dia (Área da equipe → contatos.html)
-- Lista para conversar um a um no WhatsApp: membros (pedir indicação)
-- e indicados (convite para a comunidade). Quem envia é a pessoa da
-- equipe, pelo próprio WhatsApp: a tela só abre a conversa com o texto pronto.
-- Guarda quem indicou quem (base para os pontos da gamificação).
-- Só admin vê e mexe. Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

create table if not exists public.contatos_vendas (
  id              uuid primary key default gen_random_uuid(),
  tipo            text not null check (tipo in ('membro', 'indicado')),
  cliente_id      uuid unique references public.clientes (id) on delete cascade,  -- membros
  nome            text not null default '',
  whatsapp        text not null default '',
  indicado_por    uuid references public.clientes (id) on delete set null,        -- indicados
  status          text not null default 'novo'
                  check (status in ('novo', 'enviado', 'respondeu', 'entrou', 'nao_quer', 'parado')),
  tentativas      integer not null default 0,
  ultimo_contato  timestamptz,
  proximo_contato date,
  notas           text not null default '',
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);
create index if not exists contatos_vendas_fila on public.contatos_vendas (tipo, status, proximo_contato);

alter table public.contatos_vendas enable row level security;
drop policy if exists contatos_vendas_admin on public.contatos_vendas;
create policy contatos_vendas_admin on public.contatos_vendas
  for all to authenticated using (public.sou_admin()) with check (public.sou_admin());
grant select, insert, update, delete on public.contatos_vendas to authenticated;

-- Traz para a lista os membros (plano ativo) com WhatsApp que ainda não estão nela.
-- Devolve quantos entraram.
create or replace function public.contatos_importar_membros()
returns integer language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.sou_admin() then raise exception 'Somente a equipe.'; end if;
  insert into public.contatos_vendas (tipo, cliente_id, nome, whatsapp)
  select 'membro', c.id, coalesce(nullif(trim(c.nome), ''), split_part(c.email, '@', 1)), trim(c.whatsapp)
  from public.clientes c
  where coalesce(trim(c.whatsapp), '') <> ''
    and exists (select 1 from public.assinaturas a
                where a.cliente_id = c.id and a.status = 'ativa' and (a.fim is null or a.fim > now()))
    and not exists (select 1 from public.contatos_vendas v where v.cliente_id = c.id)
  on conflict (cliente_id) do nothing;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.contatos_importar_membros() from public, anon;
grant  execute on function public.contatos_importar_membros() to authenticated;

notify pgrst, 'reload schema';
