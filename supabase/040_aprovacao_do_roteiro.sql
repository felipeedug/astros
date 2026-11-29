-- =====================================================================
-- 040 — Aprovação do roteiro e trabalho compartilhado
-- • Nova etapa: roteiro → aprovar_roteiro → gravar → revisar (aprovar para o ar) → publicado
-- • Quem está indicado (escreve, grava) é sugestão: qualquer pessoa da equipe (admin ou
--   astróloga) pode escrever, ajustar e marcar como gravado.
-- • As aprovações (do roteiro e para ir ao ar) são da administração ou de quem foi indicado
--   como aprovador (ex.: a Mara).
-- Rode no SQL Editor depois do 039. Pode rodar de novo.
-- =====================================================================

alter table public.videos_series  add column if not exists aprovador_roteiro_id uuid references public.clientes (id) on delete set null;
alter table public.videos_pedidos add column if not exists aprovador_roteiro_id uuid references public.clientes (id) on delete set null;
alter table public.videos_pedidos drop constraint if exists videos_pedidos_status_check;
alter table public.videos_pedidos add constraint videos_pedidos_status_check
  check (status in ('roteiro', 'aprovar_roteiro', 'gravar', 'revisar', 'publicado'));

-- Quem é da equipe
create or replace function public.sou_equipe()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.meu_papel()::text, '') in ('admin', 'astrologa');
$$;
grant execute on function public.sou_equipe() to authenticated;

-- Séries: quem vê (participantes, inclusive o aprovador do roteiro, e a equipe)
drop policy if exists "series: equipe e participantes" on public.videos_series;
create policy "series: equipe e participantes" on public.videos_series for select
  using (public.sou_equipe() or public.meu_cliente_id() in (roteirista_id, gravador_id, revisor_id, aprovador_roteiro_id));

drop policy if exists "pedidos: participantes e equipe" on public.videos_pedidos;
create policy "pedidos: participantes e equipe" on public.videos_pedidos for select
  using (public.sou_equipe() or public.meu_cliente_id() in (responsavel_id, roteirista_id, revisor_id, aprovador_roteiro_id));

-- Salva uma série (só admin)
drop function if exists public.salvar_serie_video(uuid, text, text, text, integer[], text, uuid, uuid, uuid, integer, date, boolean);
create or replace function public.salvar_serie_video(
  p_id uuid, p_nome text, p_coluna text, p_frequencia text, p_dias integer[], p_tom text,
  p_roteirista uuid, p_gravador uuid, p_revisor uuid, p_antecedencia integer, p_inicio date, p_ativo boolean,
  p_aprovador_roteiro uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.sou_admin() then raise exception 'Só a administração cuida das séries.'; end if;
  if p_id is null then
    insert into public.videos_series (nome, coluna, frequencia, dias_semana, tom, roteirista_id, gravador_id, revisor_id,
                                      aprovador_roteiro_id, antecedencia, inicio, ativo)
    values (trim(p_nome), nullif(p_coluna, ''), p_frequencia, coalesce(p_dias, '{}'), p_tom, p_roteirista, p_gravador, p_revisor,
            p_aprovador_roteiro, coalesce(p_antecedencia, 1), coalesce(p_inicio, current_date), coalesce(p_ativo, true))
    returning id into v_id;
  else
    update public.videos_series
       set nome = trim(p_nome), coluna = nullif(p_coluna, ''), frequencia = p_frequencia, dias_semana = coalesce(p_dias, '{}'),
           tom = p_tom, roteirista_id = p_roteirista, gravador_id = p_gravador, revisor_id = p_revisor,
           aprovador_roteiro_id = p_aprovador_roteiro, antecedencia = coalesce(p_antecedencia, 1),
           inicio = coalesce(p_inicio, inicio), ativo = coalesce(p_ativo, true)
     where id = p_id returning id into v_id;
    -- os vídeos ainda não publicados da série passam a seguir as novas indicações
    update public.videos_pedidos
       set roteirista_id = p_roteirista, revisor_id = p_revisor, aprovador_roteiro_id = p_aprovador_roteiro,
           responsavel_id = coalesce(p_gravador, responsavel_id)
     where serie_id = p_id and status <> 'publicado';
  end if;
  return v_id;
end $$;
revoke execute on function public.salvar_serie_video(uuid, text, text, text, integer[], text, uuid, uuid, uuid, integer, date, boolean, uuid) from public, anon;
grant  execute on function public.salvar_serie_video(uuid, text, text, text, integer[], text, uuid, uuid, uuid, integer, date, boolean, uuid) to authenticated;

-- Cria o vídeo de um dia da série (qualquer pessoa da equipe)
create or replace function public.criar_dia_da_serie(p_serie uuid, p_dia date, p_titulo text, p_roteiro text)
returns void language plpgsql security definer set search_path = public as $$
declare s public.videos_series;
begin
  select * into s from public.videos_series where id = p_serie and ativo;
  if not found then return; end if;
  if not public.sou_equipe() and public.meu_cliente_id() is distinct from s.roteirista_id then
    raise exception 'Sem permissão para criar os vídeos desta série.';
  end if;
  insert into public.videos_pedidos (serie_id, responsavel_id, roteirista_id, revisor_id, aprovador_roteiro_id, titulo, roteiro,
                                     coluna, dia, prazo, prazo_roteiro, status, criado_por)
  values (s.id, coalesce(s.gravador_id, public.meu_cliente_id()), s.roteirista_id, s.revisor_id, s.aprovador_roteiro_id,
          trim(p_titulo), coalesce(p_roteiro, ''), s.coluna, p_dia, p_dia - s.antecedencia, p_dia - s.antecedencia - 2,
          'roteiro', public.meu_cliente_id())
  on conflict (serie_id, dia) where serie_id is not null do nothing;
end $$;

-- Avança o vídeo de etapa.
--   'salvar'          → salva o roteiro (qualquer pessoa da equipe ou indicada)
--   'enviar'          → roteiro pronto: vai para aprovação (se houver aprovador) ou para gravar
--   'aprovar_roteiro' → aprovado: vai para gravar (admin ou aprovador do roteiro)
--   'ajustar_roteiro' → volta para quem escreve, com comentário (admin ou aprovador do roteiro)
--   'gravei'          → gravado, com os links: vai para aprovação final (equipe ou quem grava)
--   'publicar'        → vai ao ar (admin ou aprovador final)
--   'devolver'        → volta para gravar, com comentário (admin ou aprovador final)
drop function if exists public.avancar_video(uuid, text, text, text, text, text, text, text);
create or replace function public.avancar_video(
  p_id uuid, p_acao text, p_roteiro text, p_texto text, p_youtube text, p_instagram text, p_tiktok text, p_comentario text)
returns text language plpgsql security definer set search_path = public as $$
declare
  v public.videos_pedidos;
  eu uuid := public.meu_cliente_id();
  adm boolean := public.sou_admin();
  equipe boolean := public.sou_equipe();
  participante boolean;
  novo text;
begin
  select * into v from public.videos_pedidos where id = p_id;
  if not found then raise exception 'Vídeo não encontrado.'; end if;
  participante := equipe or eu in (v.responsavel_id, v.roteirista_id, v.revisor_id, v.aprovador_roteiro_id);

  if p_acao in ('salvar', 'enviar', 'gravei') and not participante then raise exception 'Este vídeo não é com você.'; end if;
  if p_acao in ('aprovar_roteiro', 'ajustar_roteiro') and not (adm or eu = v.aprovador_roteiro_id) then
    raise exception 'Só a administração ou quem aprova o roteiro pode fazer isso.';
  end if;
  if p_acao in ('publicar', 'devolver') and not (adm or eu = v.revisor_id) then
    raise exception 'Só a administração ou quem aprova para ir ao ar pode fazer isso.';
  end if;
  if p_acao = 'gravei' and trim(coalesce(p_youtube, v.youtube, '')) = '' and trim(coalesce(p_instagram, v.instagram, '')) = ''
     and trim(coalesce(p_tiktok, v.tiktok, '')) = '' then
    raise exception 'Cole pelo menos um link do vídeo (YouTube, Instagram ou TikTok).';
  end if;

  novo := case p_acao
    when 'salvar' then v.status
    when 'enviar' then case when v.aprovador_roteiro_id is null then 'gravar' else 'aprovar_roteiro' end
    when 'aprovar_roteiro' then 'gravar'
    when 'ajustar_roteiro' then 'roteiro'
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
         comentario_revisao = case when p_acao in ('devolver', 'ajustar_roteiro') then coalesce(p_comentario, '')
                                   when p_acao in ('gravei', 'enviar') then '' else comentario_revisao end,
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

-- Vídeo avulso: também com aprovador do roteiro
drop function if exists public.salvar_pedido_video(uuid, uuid, text, text, text, date, text, date, uuid, uuid, text);
create or replace function public.salvar_pedido_video(
  p_id uuid, p_responsavel uuid, p_titulo text, p_roteiro text, p_observacao text, p_prazo date, p_coluna text, p_dia date,
  p_roteirista uuid default null, p_revisor uuid default null, p_status text default null, p_aprovador_roteiro uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.sou_admin() then raise exception 'Só a administração pode criar vídeos avulsos.'; end if;
  if trim(coalesce(p_titulo, '')) = '' then raise exception 'Dê um título ao vídeo.'; end if;
  if p_id is null then
    insert into public.videos_pedidos (responsavel_id, roteirista_id, revisor_id, aprovador_roteiro_id, titulo, roteiro, observacao,
                                       prazo, coluna, dia, status, criado_por)
    values (coalesce(p_responsavel, public.meu_cliente_id()), p_roteirista, p_revisor, p_aprovador_roteiro, trim(p_titulo),
            coalesce(p_roteiro, ''), coalesce(p_observacao, ''), p_prazo, nullif(p_coluna, ''), p_dia,
            coalesce(nullif(p_status, ''), 'roteiro'), public.meu_cliente_id())
    returning id into v_id;
  else
    update public.videos_pedidos
       set responsavel_id = coalesce(p_responsavel, responsavel_id), roteirista_id = p_roteirista, revisor_id = p_revisor,
           aprovador_roteiro_id = p_aprovador_roteiro, titulo = trim(p_titulo), roteiro = coalesce(p_roteiro, ''),
           observacao = coalesce(p_observacao, ''), prazo = p_prazo, coluna = nullif(p_coluna, ''), dia = p_dia,
           status = coalesce(nullif(p_status, ''), status), atualizado_em = now()
     where id = p_id
     returning id into v_id;
  end if;
  return v_id;
end $$;
revoke execute on function public.salvar_pedido_video(uuid, uuid, text, text, text, date, text, date, uuid, uuid, text, uuid) from public, anon;
grant  execute on function public.salvar_pedido_video(uuid, uuid, text, text, text, date, text, date, uuid, uuid, text, uuid) to authenticated;

notify pgrst, 'reload schema';

-- Conferência: deve mostrar as duas colunas novas e as funções
select 'coluna' as tipo, table_name || '.' || column_name as nome from information_schema.columns
 where column_name = 'aprovador_roteiro_id'
union all select 'função', proname from pg_proc
 where proname in ('sou_equipe', 'salvar_serie_video', 'avancar_video', 'salvar_pedido_video');
