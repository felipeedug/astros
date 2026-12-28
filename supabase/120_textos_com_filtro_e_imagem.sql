-- =====================================================================
-- 120 · Meus textos: versão para o dia a dia, imagem e data
-- • Cada texto pode ter uma segunda versão, sem termos técnicos ("Para o
--   dia a dia"), uma imagem e a data em que saiu. Tudo opcional.
-- • As funções do 119 continuam funcionando: estas são novas.
-- Rode no SQL Editor (precisa do 119). Pode rodar de novo.
-- =====================================================================

begin;

alter table public.textos_especialistas
  add column if not exists titulo_dia    text check (length(titulo_dia) <= 160),
  add column if not exists texto_dia     text check (length(texto_dia) <= 20000),
  add column if not exists imagem_url    text,
  add column if not exists imagem_no_dia boolean not null default false; -- a imagem também serve para o dia a dia

-- Público: os textos publicados de uma página, do mais novo para o mais antigo
create or replace function public.textos_da_pagina(p_endereco text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x.j order by x.publicado_em desc, x.criado_em desc), '[]'::jsonb)
    from (select t.publicado_em, t.criado_em, jsonb_build_object(
                 'id', t.id, 'titulo', t.titulo, 'texto', t.texto, 'publicado_em', t.publicado_em,
                 'titulo_dia', t.titulo_dia, 'texto_dia', t.texto_dia,
                 'imagem_url', t.imagem_url, 'imagem_no_dia', t.imagem_no_dia) as j
            from public.textos_especialistas t
            join public.paginas_especialistas e on e.cliente_id = t.cliente_id
           where e.endereco = lower(trim(p_endereco))
             and t.publicado_em is not null
             and (e.situacao = 'no_ar' or public.sou_admin()
                  or (e.situacao = 'preparacao' and e.cliente_id = public.meu_cliente_id()))
           order by t.publicado_em desc, t.criado_em desc
           limit 200) x;
$$;
revoke execute on function public.textos_da_pagina(text) from public;
grant execute on function public.textos_da_pagina(text) to anon, authenticated;

-- Minha página: todos os meus, rascunhos primeiro
create or replace function public.meus_textos_completos(p_cliente uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_id uuid := public.dona_dos_textos(p_cliente);
begin
  return (select coalesce(jsonb_agg(jsonb_build_object(
                 'id', t.id, 'titulo', t.titulo, 'texto', t.texto, 'publicado_em', t.publicado_em,
                 'titulo_dia', t.titulo_dia, 'texto_dia', t.texto_dia,
                 'imagem_url', t.imagem_url, 'imagem_no_dia', t.imagem_no_dia)
                 order by t.publicado_em desc nulls first, t.criado_em desc), '[]'::jsonb)
            from public.textos_especialistas t where t.cliente_id = v_id);
end $$;
revoke execute on function public.meus_textos_completos(uuid) from public, anon;
grant execute on function public.meus_textos_completos(uuid) to authenticated;

-- p_dados: titulo, texto, titulo_dia, texto_dia, imagem_url, imagem_no_dia, data (AAAA-MM-DD).
-- Sem data: texto novo sai com a data de hoje, e texto já publicado mantém a que tinha.
create or replace function public.guardar_meu_texto(p_id uuid, p_dados jsonb, p_publicar boolean, p_cliente uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_dona   uuid := public.dona_dos_textos(p_cliente);
  v_dia    text := nullif(trim(coalesce(p_dados->>'texto_dia', '')), '');
  v_titdia text := nullif(trim(coalesce(p_dados->>'titulo_dia', '')), '');
  v_imagem text := nullif(trim(coalesce(p_dados->>'imagem_url', '')), '');
  v_data   date := nullif(p_dados->>'data', '')::date;
  v_hoje   date := (now() at time zone 'America/Sao_Paulo')::date;
  v_id     uuid;
begin
  if v_titdia is not null and v_dia is null then raise exception 'Falta o texto da versão para o dia a dia.'; end if;
  if length(v_titdia) > 160 then raise exception 'O título pode ter até 160 letras.'; end if;
  if length(v_dia) > 20000 then raise exception 'O texto pode ter até 20.000 letras.'; end if;
  if v_data > v_hoje then raise exception 'A data não pode ser depois de hoje.'; end if;
  if v_imagem is not null and v_imagem !~ ('^https://[a-z0-9.-]+/storage/v1/object/public/fotos/paginas/' || v_dona || '/[A-Za-z0-9._-]+$') then
    raise exception 'Envie a imagem pelo botão desta página.';
  end if;
  -- As regras de título, texto e dono são as do 119
  v_id := public.salvar_meu_texto(p_id, p_dados->>'titulo', p_dados->>'texto', p_publicar, p_cliente);
  update public.textos_especialistas t
     set titulo_dia = v_titdia, texto_dia = v_dia, imagem_url = v_imagem,
         imagem_no_dia = coalesce((p_dados->>'imagem_no_dia')::boolean, false),
         publicado_em = case
           when t.publicado_em is null or v_data is null
             or v_data = (t.publicado_em at time zone 'America/Sao_Paulo')::date then t.publicado_em
           else (v_data + time '12:00') at time zone 'America/Sao_Paulo' end
   where t.id = v_id;
  return v_id;
end $$;
revoke execute on function public.guardar_meu_texto(uuid, jsonb, boolean, uuid) from public, anon;
grant execute on function public.guardar_meu_texto(uuid, jsonb, boolean, uuid) to authenticated;

commit;

notify pgrst, 'reload schema';

-- Conferência: deve aparecer "true"
select to_regprocedure('public.guardar_meu_texto(uuid, jsonb, boolean, uuid)') is not null as filtro_pronto;
