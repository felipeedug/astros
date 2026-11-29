-- =====================================================================
-- 039 — Fluxo dos vídeos: roteiro → gravação → revisão → publicação
-- • Séries recorrentes (ex.: coluna da Ana Lia, diária): quem escreve, quem grava, quem revisa.
--   O site cria sozinho as pendências dos próximos dias, já com o roteiro sugerido.
-- • Cada vídeo passa pelas etapas:
--     'roteiro'   → falta escrever o roteiro (quem escreve)
--     'gravar'    → roteiro pronto, falta gravar (quem grava)
--     'revisar'   → gravado, falta revisar e publicar (quem revisa)
--     'publicado' → no ar (se for de coluna, já aparece na página Hoje)
-- Rode no SQL Editor depois do 037. Pode rodar de novo.
-- =====================================================================

-- Séries recorrentes
create table if not exists public.videos_series (
  id               uuid primary key default gen_random_uuid(),
  nome             text not null check (char_length(trim(nome)) between 1 and 120),
  coluna           text check (coluna is null or coluna ~ '^[a-z0-9-]{2,40}$'),
  frequencia       text not null default 'diaria' check (frequencia in ('diaria', 'alternada', 'semanal', 'dias')),
  dias_semana      integer[] not null default '{}',          -- 0 = domingo … 6 = sábado (para 'semanal' e 'dias')
  tom              text not null default 'serio' check (tom in ('serio', 'divertido')),
  roteirista_id    uuid references public.clientes (id) on delete set null,
  gravador_id      uuid references public.clientes (id) on delete set null,
  revisor_id       uuid references public.clientes (id) on delete set null,
  antecedencia     integer not null default 1 check (antecedencia between 0 and 14),  -- dias antes da publicação para gravar
  inicio           date not null default current_date,
  ativo            boolean not null default true,
  criado_em        timestamptz not null default now()
);
alter table public.videos_series enable row level security;
revoke all on public.videos_series from anon, authenticated;
grant select on public.videos_series to authenticated;
drop policy if exists "series: equipe e participantes" on public.videos_series;
create policy "series: equipe e participantes" on public.videos_series for select
  using (public.sou_admin() or public.meu_cliente_id() in (roteirista_id, gravador_id, revisor_id));

-- Pedidos: novas colunas e etapas
alter table public.videos_pedidos add column if not exists serie_id uuid references public.videos_series (id) on delete set null;
alter table public.videos_pedidos add column if not exists roteirista_id uuid references public.clientes (id) on delete set null;
alter table public.videos_pedidos add column if not exists revisor_id uuid references public.clientes (id) on delete set null;
alter table public.videos_pedidos add column if not exists prazo_roteiro date;
alter table public.videos_pedidos add column if not exists comentario_revisao text not null default '';
alter table public.videos_pedidos drop constraint if exists videos_pedidos_status_check;
update public.videos_pedidos set status = 'gravar' where status = 'pendente';
update public.videos_pedidos set status = 'revisar' where status = 'gravado';
alter table public.videos_pedidos alter column status set default 'gravar';
alter table public.videos_pedidos add constraint videos_pedidos_status_check check (status in ('roteiro', 'gravar', 'revisar', 'publicado'));
create unique index if not exists videos_pedidos_serie_dia on public.videos_pedidos (serie_id, dia) where serie_id is not null;

drop policy if exists "ve os seus pedidos ou é da equipe" on public.videos_pedidos;
drop policy if exists "pedidos: participantes e equipe" on public.videos_pedidos;
create policy "pedidos: participantes e equipe" on public.videos_pedidos for select
  using (public.meu_cliente_id() in (responsavel_id, roteirista_id, revisor_id)
         or coalesce(public.meu_papel()::text, '') in ('admin', 'astrologa'));

-- Salva uma série (só admin)
create or replace function public.salvar_serie_video(
  p_id uuid, p_nome text, p_coluna text, p_frequencia text, p_dias integer[], p_tom text,
  p_roteirista uuid, p_gravador uuid, p_revisor uuid, p_antecedencia integer, p_inicio date, p_ativo boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.sou_admin() then raise exception 'Só a administração cuida das séries.'; end if;
  if p_gravador is null then raise exception 'Escolha quem grava.'; end if;
  if p_id is null then
    insert into public.videos_series (nome, coluna, frequencia, dias_semana, tom, roteirista_id, gravador_id, revisor_id, antecedencia, inicio, ativo)
    values (trim(p_nome), nullif(p_coluna, ''), p_frequencia, coalesce(p_dias, '{}'), p_tom, p_roteirista, p_gravador, p_revisor,
            coalesce(p_antecedencia, 1), coalesce(p_inicio, current_date), coalesce(p_ativo, true))
    returning id into v_id;
  else
    update public.videos_series
       set nome = trim(p_nome), coluna = nullif(p_coluna, ''), frequencia = p_frequencia, dias_semana = coalesce(p_dias, '{}'),
           tom = p_tom, roteirista_id = p_roteirista, gravador_id = p_gravador, revisor_id = p_revisor,
           antecedencia = coalesce(p_antecedencia, 1), inicio = coalesce(p_inicio, inicio), ativo = coalesce(p_ativo, true)
     where id = p_id returning id into v_id;
  end if;
  return v_id;
end $$;
revoke execute on function public.salvar_serie_video(uuid, text, text, text, integer[], text, uuid, uuid, uuid, integer, date, boolean) from public, anon;
grant  execute on function public.salvar_serie_video(uuid, text, text, text, integer[], text, uuid, uuid, uuid, integer, date, boolean) to authenticated;

-- Cria a pendência de um dia da série (se ainda não existir). Admin ou quem escreve a série.
create or replace function public.criar_dia_da_serie(p_serie uuid, p_dia date, p_titulo text, p_roteiro text)
returns void language plpgsql security definer set search_path = public as $$
declare s public.videos_series;
begin
  select * into s from public.videos_series where id = p_serie and ativo;
  if not found then return; end if;
  if not public.sou_admin() and public.meu_cliente_id() is distinct from s.roteirista_id then
    raise exception 'Sem permissão para criar os vídeos desta série.';
  end if;
  insert into public.videos_pedidos (serie_id, responsavel_id, roteirista_id, revisor_id, titulo, roteiro, coluna, dia,
                                     prazo, prazo_roteiro, status, criado_por)
  values (s.id, s.gravador_id, s.roteirista_id, s.revisor_id, trim(p_titulo), coalesce(p_roteiro, ''), s.coluna, p_dia,
          p_dia - s.antecedencia, p_dia - s.antecedencia - 2,
          case when s.roteirista_id is null then 'gravar' else 'roteiro' end, public.meu_cliente_id())
  on conflict (serie_id, dia) where serie_id is not null do nothing;
end $$;
revoke execute on function public.criar_dia_da_serie(uuid, date, text, text) from public, anon;
grant  execute on function public.criar_dia_da_serie(uuid, date, text, text) to authenticated;

-- Avança o vídeo de etapa. Cada papel só faz a sua parte (a administração faz tudo).
--   'salvar'    → só salva o roteiro (quem escreve ou quem grava)
--   'enviar'    → roteiro pronto: vai para quem grava
--   'gravei'    → gravado, com os links: vai para revisão (ou publica direto, se não houver revisor)
--   'publicar'  → publica (quem revisa)
--   'devolver'  → volta para quem grava, com o comentário da revisão
create or replace function public.avancar_video(
  p_id uuid, p_acao text, p_roteiro text, p_texto text, p_youtube text, p_instagram text, p_tiktok text, p_comentario text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v public.videos_pedidos;
  eu uuid := public.meu_cliente_id();
  adm boolean := public.sou_admin();
  novo text;
begin
  select * into v from public.videos_pedidos where id = p_id;
  if not found then raise exception 'Vídeo não encontrado.'; end if;
  if p_acao in ('salvar', 'enviar') and not (adm or eu in (v.roteirista_id, v.responsavel_id)) then
    raise exception 'Este roteiro não é seu.';
  end if;
  if p_acao = 'gravei' and not (adm or eu = v.responsavel_id) then raise exception 'Esta gravação não é sua.'; end if;
  if p_acao in ('publicar', 'devolver') and not (adm or eu = v.revisor_id) then raise exception 'Esta revisão não é sua.'; end if;

  if p_acao = 'gravei' and trim(coalesce(p_youtube, '')) = '' and trim(coalesce(p_instagram, '')) = '' and trim(coalesce(p_tiktok, '')) = '' then
    raise exception 'Cole pelo menos um link do vídeo (YouTube, Instagram ou TikTok).';
  end if;

  novo := case p_acao
    when 'salvar' then v.status
    when 'enviar' then 'gravar'
    when 'gravei' then case when v.revisor_id is null then 'publicado' else 'revisar' end
    when 'publicar' then 'publicado'
    when 'devolver' then 'gravar'
    else null end;
  if novo is null then raise exception 'Ação inválida.'; end if;

  update public.videos_pedidos
     set roteiro = coalesce(p_roteiro, roteiro), status = novo,
         texto = case when p_texto is null then texto else trim(p_texto) end,
         youtube = case when p_youtube is null then youtube else trim(p_youtube) end,
         instagram = case when p_instagram is null then instagram else trim(p_instagram) end,
         tiktok = case when p_tiktok is null then tiktok else trim(p_tiktok) end,
         comentario_revisao = case when p_acao = 'devolver' then coalesce(p_comentario, '') when p_acao = 'gravei' then '' else comentario_revisao end,
         atualizado_em = now()
   where id = p_id
   returning * into v;

  if novo = 'publicado' and v.coluna is not null and v.dia is not null then
    insert into public.colunas_posts (coluna, dia, titulo, texto, youtube, instagram, tiktok, autor_id, atualizado_em)
    values (v.coluna, v.dia, v.titulo, v.texto, v.youtube, v.instagram, v.tiktok, v.responsavel_id, now())
    on conflict (coluna, dia) do update
      set titulo = excluded.titulo, texto = excluded.texto, youtube = excluded.youtube, instagram = excluded.instagram,
          tiktok = excluded.tiktok, autor_id = excluded.autor_id, atualizado_em = now();
  end if;
  return novo;
end $$;
revoke execute on function public.avancar_video(uuid, text, text, text, text, text, text, text) from public, anon;
grant  execute on function public.avancar_video(uuid, text, text, text, text, text, text, text) to authenticated;

-- Pedido avulso agora também tem quem escreve e quem revisa
drop function if exists public.salvar_pedido_video(uuid, uuid, text, text, text, date, text, date);
create or replace function public.salvar_pedido_video(
  p_id uuid, p_responsavel uuid, p_titulo text, p_roteiro text, p_observacao text, p_prazo date, p_coluna text, p_dia date,
  p_roteirista uuid default null, p_revisor uuid default null, p_status text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.sou_admin() then raise exception 'Só a administração pode pedir vídeos.'; end if;
  if p_responsavel is null then raise exception 'Escolha quem grava.'; end if;
  if trim(coalesce(p_titulo, '')) = '' then raise exception 'Dê um título ao vídeo.'; end if;
  if p_id is null then
    insert into public.videos_pedidos (responsavel_id, roteirista_id, revisor_id, titulo, roteiro, observacao, prazo, coluna, dia, status, criado_por)
    values (p_responsavel, p_roteirista, p_revisor, trim(p_titulo), coalesce(p_roteiro, ''), coalesce(p_observacao, ''), p_prazo,
            nullif(p_coluna, ''), p_dia, coalesce(nullif(p_status, ''), 'gravar'), public.meu_cliente_id())
    returning id into v_id;
  else
    update public.videos_pedidos
       set responsavel_id = p_responsavel, roteirista_id = p_roteirista, revisor_id = p_revisor, titulo = trim(p_titulo),
           roteiro = coalesce(p_roteiro, ''), observacao = coalesce(p_observacao, ''), prazo = p_prazo,
           coluna = nullif(p_coluna, ''), dia = p_dia, status = coalesce(nullif(p_status, ''), status), atualizado_em = now()
     where id = p_id
     returning id into v_id;
  end if;
  return v_id;
end $$;
revoke execute on function public.salvar_pedido_video(uuid, uuid, text, text, text, date, text, date, uuid, uuid, text) from public, anon;
grant  execute on function public.salvar_pedido_video(uuid, uuid, text, text, text, date, text, date, uuid, uuid, text) to authenticated;

drop function if exists public.atualizar_pedido_video(uuid, text, text, text, text, text, text);

notify pgrst, 'reload schema';

-- Conferência: deve mostrar a tabela de séries e as quatro funções
select 'tabela' as tipo, to_regclass('public.videos_series')::text as nome
union all select 'função', proname from pg_proc
 where proname in ('salvar_serie_video', 'criar_dia_da_serie', 'avancar_video', 'salvar_pedido_video');
