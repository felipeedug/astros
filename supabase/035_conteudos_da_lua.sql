-- =====================================================================
-- 035 — Conteúdos das colunas da página da Lua (entreestrelas.com/lua)
-- • Todo mundo pode ver (a página é aberta).
-- • Só a equipe (admin e astrólogas) cadastra, troca e apaga, pela tela lua-conteudos.html.
-- • Um conteúdo por coluna e signo: salvar de novo no mesmo signo substitui o anterior.
-- Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

create table if not exists public.conteudos_lua (
  coluna        text not null check (coluna ~ '^[a-z0-9-]{2,40}$'),
  signo         text not null check (signo in ('aries','touro','gemeos','cancer','leao','virgem','libra',
                                               'escorpiao','sagitario','capricornio','aquario','peixes')),
  dica          text not null default '' check (char_length(dica) <= 500),
  youtube       text not null default '' check (char_length(youtube) <= 300),
  instagram     text not null default '' check (char_length(instagram) <= 300),
  tiktok        text not null default '' check (char_length(tiktok) <= 300),
  autor_id      uuid references public.clientes (id) on delete set null,
  atualizado_em timestamptz not null default now(),
  primary key (coluna, signo)
);
alter table public.conteudos_lua enable row level security;
revoke all on public.conteudos_lua from anon, authenticated;
grant select on public.conteudos_lua to anon, authenticated;
drop policy if exists "todos leem os conteudos da lua" on public.conteudos_lua;
create policy "todos leem os conteudos da lua" on public.conteudos_lua for select using (true);

-- Salva (ou substitui) o conteúdo de uma coluna num signo. Só a equipe.
create or replace function public.salvar_conteudo_lua(
  p_coluna text, p_signo text, p_dica text, p_youtube text, p_instagram text, p_tiktok text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(public.meu_papel()::text, '') not in ('admin', 'astrologa') then
    raise exception 'Somente a equipe pode cadastrar conteúdos da Lua.';
  end if;
  if trim(coalesce(p_dica, '')) = '' and trim(coalesce(p_youtube, '')) = ''
     and trim(coalesce(p_instagram, '')) = '' and trim(coalesce(p_tiktok, '')) = '' then
    raise exception 'Preencha a dica ou pelo menos um link.';
  end if;
  insert into public.conteudos_lua (coluna, signo, dica, youtube, instagram, tiktok, autor_id, atualizado_em)
  values (p_coluna, p_signo, trim(coalesce(p_dica, '')), trim(coalesce(p_youtube, '')),
          trim(coalesce(p_instagram, '')), trim(coalesce(p_tiktok, '')), public.meu_cliente_id(), now())
  on conflict (coluna, signo) do update
    set dica = excluded.dica, youtube = excluded.youtube, instagram = excluded.instagram,
        tiktok = excluded.tiktok, autor_id = excluded.autor_id, atualizado_em = now();
end $$;
revoke execute on function public.salvar_conteudo_lua(text, text, text, text, text, text) from public, anon;
grant  execute on function public.salvar_conteudo_lua(text, text, text, text, text, text) to authenticated;

-- Apaga o conteúdo de uma coluna num signo. Só a equipe.
create or replace function public.apagar_conteudo_lua(p_coluna text, p_signo text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(public.meu_papel()::text, '') not in ('admin', 'astrologa') then
    raise exception 'Somente a equipe pode apagar conteúdos da Lua.';
  end if;
  delete from public.conteudos_lua where coluna = p_coluna and signo = p_signo;
end $$;
revoke execute on function public.apagar_conteudo_lua(text, text) from public, anon;
grant  execute on function public.apagar_conteudo_lua(text, text) to authenticated;

notify pgrst, 'reload schema';

-- Conferência: deve mostrar a tabela e as duas funções
select 'tabela' as tipo, to_regclass('public.conteudos_lua')::text as nome
union all
select 'função', proname from pg_proc where proname in ('salvar_conteudo_lua', 'apagar_conteudo_lua');
