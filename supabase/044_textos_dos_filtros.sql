-- =====================================================================
-- 044 — Textos dos filtros editáveis pela equipe (tela filtros.html)
-- Guarda só o que foi alterado em relação ao texto original do site (js/hoje.js).
-- Todo mundo lê (a página Hoje é aberta); a equipe (administração e parceiras) edita.
-- Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

create table if not exists public.conteudo_ajustes (
  chave          text primary key check (chave ~ '^[a-z0-9-]{2,40}$'),
  valor          jsonb not null default '{}'::jsonb,
  atualizado_por uuid references public.clientes (id) on delete set null,
  atualizado_em  timestamptz not null default now()
);
alter table public.conteudo_ajustes enable row level security;
revoke all on public.conteudo_ajustes from anon, authenticated;
grant select on public.conteudo_ajustes to anon, authenticated;
grant insert, update on public.conteudo_ajustes to authenticated;
drop policy if exists "todos leem os ajustes" on public.conteudo_ajustes;
create policy "todos leem os ajustes" on public.conteudo_ajustes for select using (true);
drop policy if exists "equipe grava os ajustes" on public.conteudo_ajustes;
create policy "equipe grava os ajustes" on public.conteudo_ajustes for insert with check (public.sou_equipe());
drop policy if exists "equipe altera os ajustes" on public.conteudo_ajustes;
create policy "equipe altera os ajustes" on public.conteudo_ajustes for update using (public.sou_equipe()) with check (public.sou_equipe());

notify pgrst, 'reload schema';

-- Conferência: deve mostrar a tabela
select to_regclass('public.conteudo_ajustes') as tabela;
