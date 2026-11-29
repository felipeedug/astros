-- =====================================================================
-- 037 — Pedidos de vídeo e biblioteca de roteiros (tela gravacoes.html)
-- • A administração pede um vídeo para qualquer pessoa (Mara, colunistas, a própria equipe…),
--   com roteiro e prazo. Pode ser ligado a uma coluna e a um dia da página Hoje.
-- • A pessoa vê as suas pendências em Minha área → Minhas gravações, ajusta o roteiro,
--   marca "gravei" e cola os links. Se o pedido for de uma coluna, publicar já leva o
--   conteúdo para a página Hoje.
-- • Biblioteca de roteiros: modelos que a equipe inclui e reaproveita.
-- Rode no SQL Editor depois do 036. Pode rodar de novo.
-- =====================================================================

create table if not exists public.videos_pedidos (
  id             uuid primary key default gen_random_uuid(),
  responsavel_id uuid not null references public.clientes (id) on delete cascade,
  titulo         text not null check (char_length(trim(titulo)) between 1 and 160),
  roteiro        text not null default '' check (char_length(roteiro) <= 8000),
  observacao     text not null default '' check (char_length(observacao) <= 1000),
  prazo          date,
  coluna         text check (coluna is null or coluna ~ '^[a-z0-9-]{2,40}$'),
  dia            date,
  status         text not null default 'pendente' check (status in ('pendente', 'gravado', 'publicado')),
  texto          text not null default '' check (char_length(texto) <= 2000),   -- texto que acompanha o vídeo na coluna
  youtube        text not null default '' check (char_length(youtube) <= 300),
  instagram      text not null default '' check (char_length(instagram) <= 300),
  tiktok         text not null default '' check (char_length(tiktok) <= 300),
  criado_por     uuid references public.clientes (id) on delete set null,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
create index if not exists videos_pedidos_por_pessoa on public.videos_pedidos (responsavel_id, status);
alter table public.videos_pedidos enable row level security;
revoke all on public.videos_pedidos from anon, authenticated;
grant select on public.videos_pedidos to authenticated;
drop policy if exists "ve os seus pedidos ou é da equipe" on public.videos_pedidos;
create policy "ve os seus pedidos ou é da equipe" on public.videos_pedidos for select
  using (responsavel_id = public.meu_cliente_id() or coalesce(public.meu_papel()::text, '') in ('admin', 'astrologa'));

-- Cria ou edita um pedido (só admin)
create or replace function public.salvar_pedido_video(
  p_id uuid, p_responsavel uuid, p_titulo text, p_roteiro text, p_observacao text, p_prazo date, p_coluna text, p_dia date)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.sou_admin() then raise exception 'Só a administração pode pedir vídeos.'; end if;
  if p_responsavel is null then raise exception 'Escolha para quem é o pedido.'; end if;
  if trim(coalesce(p_titulo, '')) = '' then raise exception 'Dê um título ao pedido.'; end if;
  if p_id is null then
    insert into public.videos_pedidos (responsavel_id, titulo, roteiro, observacao, prazo, coluna, dia, criado_por)
    values (p_responsavel, trim(p_titulo), coalesce(p_roteiro, ''), coalesce(p_observacao, ''), p_prazo,
            nullif(p_coluna, ''), p_dia, public.meu_cliente_id())
    returning id into v_id;
  else
    update public.videos_pedidos
       set responsavel_id = p_responsavel, titulo = trim(p_titulo), roteiro = coalesce(p_roteiro, ''),
           observacao = coalesce(p_observacao, ''), prazo = p_prazo, coluna = nullif(p_coluna, ''), dia = p_dia,
           atualizado_em = now()
     where id = p_id
     returning id into v_id;
  end if;
  return v_id;
end $$;
revoke execute on function public.salvar_pedido_video(uuid, uuid, text, text, text, date, text, date) from public, anon;
grant  execute on function public.salvar_pedido_video(uuid, uuid, text, text, text, date, text, date) to authenticated;

-- A pessoa (ou a administração) ajusta o roteiro, marca como gravado ou publica com os links.
-- Se o pedido for de uma coluna e for publicado, o conteúdo vai para a página Hoje.
create or replace function public.atualizar_pedido_video(
  p_id uuid, p_roteiro text, p_status text, p_texto text, p_youtube text, p_instagram text, p_tiktok text)
returns void language plpgsql security definer set search_path = public as $$
declare v public.videos_pedidos;
begin
  select * into v from public.videos_pedidos where id = p_id;
  if not found then raise exception 'Pedido não encontrado.'; end if;
  if v.responsavel_id <> public.meu_cliente_id() and not public.sou_admin() then
    raise exception 'Este pedido não é seu.';
  end if;
  if p_status not in ('pendente', 'gravado', 'publicado') then raise exception 'Status inválido.'; end if;
  if p_status = 'publicado' and trim(coalesce(p_youtube, '')) = '' and trim(coalesce(p_instagram, '')) = ''
     and trim(coalesce(p_tiktok, '')) = '' and trim(coalesce(p_texto, '')) = '' then
    raise exception 'Para publicar, cole pelo menos um link do vídeo.';
  end if;
  update public.videos_pedidos
     set roteiro = coalesce(p_roteiro, roteiro), status = p_status, texto = trim(coalesce(p_texto, '')),
         youtube = trim(coalesce(p_youtube, '')), instagram = trim(coalesce(p_instagram, '')),
         tiktok = trim(coalesce(p_tiktok, '')), atualizado_em = now()
   where id = p_id;
  if p_status = 'publicado' and v.coluna is not null and v.dia is not null then
    insert into public.colunas_posts (coluna, dia, titulo, texto, youtube, instagram, tiktok, autor_id, atualizado_em)
    values (v.coluna, v.dia, v.titulo, trim(coalesce(p_texto, '')), trim(coalesce(p_youtube, '')),
            trim(coalesce(p_instagram, '')), trim(coalesce(p_tiktok, '')), v.responsavel_id, now())
    on conflict (coluna, dia) do update
      set titulo = excluded.titulo, texto = excluded.texto, youtube = excluded.youtube, instagram = excluded.instagram,
          tiktok = excluded.tiktok, autor_id = excluded.autor_id, atualizado_em = now();
  end if;
end $$;
revoke execute on function public.atualizar_pedido_video(uuid, text, text, text, text, text, text) from public, anon;
grant  execute on function public.atualizar_pedido_video(uuid, text, text, text, text, text, text) to authenticated;

create or replace function public.apagar_pedido_video(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração pode apagar pedidos.'; end if;
  delete from public.videos_pedidos where id = p_id;
end $$;
revoke execute on function public.apagar_pedido_video(uuid) from public, anon;
grant  execute on function public.apagar_pedido_video(uuid) to authenticated;

-- Pessoas que podem receber pedidos: a equipe e qualquer pessoa já cadastrada (busca por nome ou e-mail)
create or replace function public.pessoas_para_pedido(p_busca text default '')
returns table (id uuid, nome text, email text, papel text)
language sql stable security definer set search_path = public as $$
  select c.id, c.nome, c.email, c.papel::text
    from public.clientes c
   where public.sou_admin()
     and (c.papel::text in ('admin', 'astrologa') or c.parceiro
          or (char_length(trim(coalesce(p_busca, ''))) >= 3
              and (c.email ilike '%' || trim(p_busca) || '%' or c.nome ilike '%' || trim(p_busca) || '%')))
   order by (c.papel::text in ('admin', 'astrologa')) desc, c.nome nulls last
   limit 60;
$$;
revoke execute on function public.pessoas_para_pedido(text) from public, anon;
grant  execute on function public.pessoas_para_pedido(text) to authenticated;

-- Biblioteca de roteiros
create table if not exists public.roteiros_modelos (
  id            uuid primary key default gen_random_uuid(),
  coluna        text not null default '' check (char_length(coluna) <= 40),   -- vazio = qualquer vídeo
  filtro        text not null default '' check (char_length(filtro) <= 40),   -- id do filtro ou da fase; vazio = qualquer dia
  tom           text not null default 'serio' check (tom in ('serio', 'divertido')),
  titulo        text not null default '' check (char_length(titulo) <= 160),
  texto         text not null check (char_length(texto) between 1 and 8000),
  criado_por    uuid references public.clientes (id) on delete set null,
  atualizado_em timestamptz not null default now()
);
alter table public.roteiros_modelos enable row level security;
revoke all on public.roteiros_modelos from anon, authenticated;
grant select, insert, update, delete on public.roteiros_modelos to authenticated;
drop policy if exists "equipe cuida dos roteiros" on public.roteiros_modelos;
create policy "equipe cuida dos roteiros" on public.roteiros_modelos for all
  using (coalesce(public.meu_papel()::text, '') in ('admin', 'astrologa'))
  with check (coalesce(public.meu_papel()::text, '') in ('admin', 'astrologa'));

notify pgrst, 'reload schema';

-- Conferência: deve mostrar as duas tabelas e as quatro funções
select 'tabela' as tipo, to_regclass('public.videos_pedidos')::text as nome
union all select 'tabela', to_regclass('public.roteiros_modelos')::text
union all select 'função', proname from pg_proc
 where proname in ('salvar_pedido_video', 'atualizar_pedido_video', 'apagar_pedido_video', 'pessoas_para_pedido');
