-- =====================================================================
-- 036 — Colunas do dia (página entreestrelas.com/hoje)
-- Cada colunista publica o texto e/ou o vídeo do dia na sua coluna.
-- • Todo mundo pode ler (a página é aberta).
-- • Só a equipe (admin e astrólogas) publica, troca e apaga, pela tela colunas.html.
-- • Um post por coluna e por dia: publicar de novo no mesmo dia substitui.
-- Substitui a ideia do 035 (conteúdo por signo), que não é mais usado.
-- Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

create table if not exists public.colunas_posts (
  coluna        text not null check (coluna ~ '^[a-z0-9-]{2,40}$'),
  dia           date not null,
  titulo        text not null default '' check (char_length(titulo) <= 120),
  texto         text not null default '' check (char_length(texto) <= 2000),
  youtube       text not null default '' check (char_length(youtube) <= 300),
  instagram     text not null default '' check (char_length(instagram) <= 300),
  tiktok        text not null default '' check (char_length(tiktok) <= 300),
  autor_id      uuid references public.clientes (id) on delete set null,
  atualizado_em timestamptz not null default now(),
  primary key (coluna, dia)
);
alter table public.colunas_posts enable row level security;
revoke all on public.colunas_posts from anon, authenticated;
grant select on public.colunas_posts to anon, authenticated;
drop policy if exists "todos leem as colunas" on public.colunas_posts;
create policy "todos leem as colunas" on public.colunas_posts for select using (true);

create or replace function public.publicar_coluna(
  p_coluna text, p_dia date, p_titulo text, p_texto text, p_youtube text, p_instagram text, p_tiktok text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(public.meu_papel()::text, '') not in ('admin', 'astrologa') then
    raise exception 'Somente a equipe pode publicar nas colunas.';
  end if;
  if p_dia is null then raise exception 'Escolha o dia.'; end if;
  if trim(coalesce(p_texto, '')) = '' and trim(coalesce(p_youtube, '')) = ''
     and trim(coalesce(p_instagram, '')) = '' and trim(coalesce(p_tiktok, '')) = '' then
    raise exception 'Escreva o texto ou cole pelo menos um link de vídeo.';
  end if;
  insert into public.colunas_posts (coluna, dia, titulo, texto, youtube, instagram, tiktok, autor_id, atualizado_em)
  values (p_coluna, p_dia, trim(coalesce(p_titulo, '')), trim(coalesce(p_texto, '')), trim(coalesce(p_youtube, '')),
          trim(coalesce(p_instagram, '')), trim(coalesce(p_tiktok, '')), public.meu_cliente_id(), now())
  on conflict (coluna, dia) do update
    set titulo = excluded.titulo, texto = excluded.texto, youtube = excluded.youtube, instagram = excluded.instagram,
        tiktok = excluded.tiktok, autor_id = excluded.autor_id, atualizado_em = now();
end $$;
revoke execute on function public.publicar_coluna(text, date, text, text, text, text, text) from public, anon;
grant  execute on function public.publicar_coluna(text, date, text, text, text, text, text) to authenticated;

create or replace function public.apagar_post_coluna(p_coluna text, p_dia date)
returns void language plpgsql security definer set search_path = public as $$
begin
  if coalesce(public.meu_papel()::text, '') not in ('admin', 'astrologa') then
    raise exception 'Somente a equipe pode apagar posts das colunas.';
  end if;
  delete from public.colunas_posts where coluna = p_coluna and dia = p_dia;
end $$;
revoke execute on function public.apagar_post_coluna(text, date) from public, anon;
grant  execute on function public.apagar_post_coluna(text, date) to authenticated;

notify pgrst, 'reload schema';

-- Conferência: deve mostrar a tabela e as duas funções
select 'tabela' as tipo, to_regclass('public.colunas_posts')::text as nome
union all
select 'função', proname from pg_proc where proname in ('publicar_coluna', 'apagar_post_coluna');
