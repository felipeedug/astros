-- =====================================================================
-- 060 — Link do grupo dos Fundadores no WhatsApp, só na Minha área
-- • O link NÃO fica no código do site nem nos e-mails (o código do site é público).
--   Ele fica guardado no banco, numa tabela que ninguém lê direto.
-- • Só quem tem o plano Fundador ativo (ou a administração) recebe o link,
--   pela função grupo_dos_fundadores().
-- Rode no SQL Editor. Pode rodar de novo.
-- Depois, grave o link com o comando que está no fim deste arquivo (troque o texto).
-- =====================================================================

create table if not exists public.links_privados (
  chave         text primary key,
  valor         text not null,
  atualizado_em timestamptz not null default now()
);
alter table public.links_privados enable row level security;

-- Só a administração lê e altera a tabela direto. As outras pessoas só pela função abaixo.
drop policy if exists links_privados_admin on public.links_privados;
create policy links_privados_admin on public.links_privados for all to authenticated
  using (public.sou_admin()) with check (public.sou_admin());
revoke all on public.links_privados from anon;
grant select, insert, update, delete on public.links_privados to authenticated;

-- Link do grupo: só para Membro Fundador com o plano ativo (ou administração). Para os outros, nulo.
create or replace function public.grupo_dos_fundadores()
returns text language sql stable security definer set search_path = public as $$
  select l.valor from public.links_privados l
  where l.chave = 'grupo-fundadores'
    and l.valor like 'https://chat.whatsapp.com/%'
    and (public.sou_admin() or exists (
      select 1 from public.assinaturas a
      where a.cliente_id = public.meu_cliente_id() and a.plano_id = 'fundador' and a.status = 'ativa'
        and a.inicio <= now() and (a.fim is null or a.fim > now())
    ));
$$;
revoke execute on function public.grupo_dos_fundadores() from public, anon;
grant  execute on function public.grupo_dos_fundadores() to authenticated;

notify pgrst, 'reload schema';

-- Conferência: 1 linha. "anon_le_tabela" e "anon_usa_funcao" precisam dar "false".
select has_table_privilege('anon', 'public.links_privados', 'select') as anon_le_tabela,
       has_function_privilege('anon', 'public.grupo_dos_fundadores()', 'execute') as anon_usa_funcao,
       (select count(*) from public.links_privados where chave = 'grupo-fundadores') as link_gravado;

-- ---------------------------------------------------------------------
-- Para gravar ou trocar o link (rode à parte, com o link certo no lugar):
--
-- insert into public.links_privados (chave, valor) values ('grupo-fundadores', 'https://chat.whatsapp.com/COLE_O_CODIGO_AQUI')
-- on conflict (chave) do update set valor = excluded.valor, atualizado_em = now();
-- ---------------------------------------------------------------------
