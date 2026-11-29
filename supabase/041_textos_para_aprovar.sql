-- =====================================================================
-- 041 — Textos para aprovar (além de vídeos)
-- Um item pode ser 'video' (roteiro → aprovação → gravar e postar) ou 'texto'
-- (texto de produto, de coluna…: escrever → aprovação → aprovado, sem gravação).
-- Rode no SQL Editor depois do 040. Pode rodar de novo.
-- =====================================================================

alter table public.videos_pedidos add column if not exists tipo text not null default 'video';
alter table public.videos_pedidos drop constraint if exists videos_pedidos_tipo_check;
alter table public.videos_pedidos add constraint videos_pedidos_tipo_check check (tipo in ('video', 'texto'));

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
  if not found then raise exception 'Item não encontrado.'; end if;
  participante := equipe or eu in (v.responsavel_id, v.roteirista_id, v.revisor_id, v.aprovador_roteiro_id);

  if p_acao in ('salvar', 'enviar', 'gravei') and not participante then raise exception 'Este item não é com você.'; end if;
  if p_acao in ('aprovar_roteiro', 'ajustar_roteiro') and not (adm or eu = v.aprovador_roteiro_id) then
    raise exception 'Só a administração ou quem aprova pode fazer isso.';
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
    when 'enviar' then case when v.aprovador_roteiro_id is not null then 'aprovar_roteiro'
                            when v.tipo = 'texto' then 'publicado' else 'gravar' end
    when 'aprovar_roteiro' then case when v.tipo = 'texto' then 'publicado' else 'gravar' end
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

  if novo = 'publicado' and v.tipo = 'video' and v.coluna is not null and v.dia is not null then
    insert into public.colunas_posts (coluna, dia, titulo, texto, youtube, instagram, tiktok, autor_id, atualizado_em)
    values (v.coluna, v.dia, v.titulo, v.texto, v.youtube, v.instagram, v.tiktok, v.responsavel_id, now())
    on conflict (coluna, dia) do update
      set titulo = excluded.titulo, texto = excluded.texto, youtube = excluded.youtube, instagram = excluded.instagram,
          tiktok = excluded.tiktok, autor_id = excluded.autor_id, atualizado_em = now();
  end if;
  return novo;
end $$;

drop function if exists public.salvar_pedido_video(uuid, uuid, text, text, text, date, text, date, uuid, uuid, text, uuid);
create or replace function public.salvar_pedido_video(
  p_id uuid, p_responsavel uuid, p_titulo text, p_roteiro text, p_observacao text, p_prazo date, p_coluna text, p_dia date,
  p_roteirista uuid default null, p_revisor uuid default null, p_status text default null, p_aprovador_roteiro uuid default null,
  p_tipo text default 'video')
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not public.sou_equipe() then raise exception 'Só a equipe pode criar itens.'; end if;
  if trim(coalesce(p_titulo, '')) = '' then raise exception 'Dê um título.'; end if;
  if p_id is null then
    insert into public.videos_pedidos (tipo, responsavel_id, roteirista_id, revisor_id, aprovador_roteiro_id, titulo, roteiro, observacao,
                                       prazo, coluna, dia, status, criado_por)
    values (coalesce(nullif(p_tipo, ''), 'video'), coalesce(p_responsavel, public.meu_cliente_id()), p_roteirista, p_revisor,
            p_aprovador_roteiro, trim(p_titulo), coalesce(p_roteiro, ''), coalesce(p_observacao, ''), p_prazo, nullif(p_coluna, ''),
            p_dia, coalesce(nullif(p_status, ''), 'roteiro'), public.meu_cliente_id())
    returning id into v_id;
  else
    if not public.sou_admin() and not exists (select 1 from public.videos_pedidos where id = p_id and criado_por = public.meu_cliente_id()) then
      raise exception 'Só quem criou (ou a administração) pode editar.';
    end if;
    update public.videos_pedidos
       set tipo = coalesce(nullif(p_tipo, ''), tipo), responsavel_id = coalesce(p_responsavel, responsavel_id),
           roteirista_id = p_roteirista, revisor_id = p_revisor, aprovador_roteiro_id = p_aprovador_roteiro, titulo = trim(p_titulo),
           roteiro = coalesce(p_roteiro, ''), observacao = coalesce(p_observacao, ''), prazo = p_prazo,
           coluna = nullif(p_coluna, ''), dia = p_dia, status = coalesce(nullif(p_status, ''), status), atualizado_em = now()
     where id = p_id
     returning id into v_id;
  end if;
  return v_id;
end $$;
revoke execute on function public.salvar_pedido_video(uuid, uuid, text, text, text, date, text, date, uuid, uuid, text, uuid, text) from public, anon;
grant  execute on function public.salvar_pedido_video(uuid, uuid, text, text, text, date, text, date, uuid, uuid, text, uuid, text) to authenticated;

notify pgrst, 'reload schema';

-- Conferência: deve mostrar "tipo"
select column_name from information_schema.columns where table_name = 'videos_pedidos' and column_name = 'tipo';
