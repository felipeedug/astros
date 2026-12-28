-- =====================================================================
-- 121 · A especialista aprova a versão para o dia a dia por e-mail
-- • Quando a administração publica um texto com a versão para o dia a dia,
--   nasce um item em Vídeos e textos → Aprovar, no nome da dona da página
--   (o mesmo caminho das colunas, com o mesmo e-mail).
-- • Ela aprova, ajusta ou pede ajuste. Aprovou: a versão entra na página
--   na hora. Até lá, o público vê só o texto original.
-- • Se quem escreve é a própria dona, não precisa de aprovação.
-- Rode no SQL Editor (precisa do 041 e do 120). Pode rodar de novo.
-- =====================================================================

begin;

alter table public.textos_especialistas add column if not exists dia_aprovado boolean not null default true;
alter table public.videos_pedidos add column if not exists texto_pagina_id uuid references public.textos_especialistas (id) on delete cascade;
create unique index if not exists videos_pedidos_texto_pagina on public.videos_pedidos (texto_pagina_id) where texto_pagina_id is not null;

-- O que acontece no item de aprovação vale para o texto da página
create or replace function public.levar_aprovacao_para_o_texto()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'publicado' and trim(coalesce(new.roteiro, '')) = '' then raise exception 'O texto está vazio.'; end if;
  update public.textos_especialistas t
     set texto_dia = coalesce(nullif(trim(new.roteiro), ''), t.texto_dia),
         dia_aprovado = (new.status = 'publicado'), atualizado_em = now()
   where t.id = new.texto_pagina_id;
  return new;
end $$;
revoke execute on function public.levar_aprovacao_para_o_texto() from public, anon, authenticated;
drop trigger if exists levar_aprovacao_para_o_texto on public.videos_pedidos;
create trigger levar_aprovacao_para_o_texto after insert or update on public.videos_pedidos
  for each row when (new.texto_pagina_id is not null) execute function public.levar_aprovacao_para_o_texto();

-- Público: igual ao 120, mas a versão do dia a dia só sai aprovada
create or replace function public.textos_da_pagina(p_endereco text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x.j order by x.publicado_em desc, x.criado_em desc), '[]'::jsonb)
    from (select t.publicado_em, t.criado_em, jsonb_build_object(
                 'id', t.id, 'titulo', t.titulo, 'texto', t.texto, 'publicado_em', t.publicado_em,
                 'titulo_dia', case when t.dia_aprovado then t.titulo_dia end,
                 'texto_dia', case when t.dia_aprovado then t.texto_dia end,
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

-- Minha página: com a situação da versão (aprovado, esperando, ajuste ou guardado)
create or replace function public.meus_textos_completos(p_cliente uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_id uuid := public.dona_dos_textos(p_cliente);
begin
  return (select coalesce(jsonb_agg(jsonb_build_object(
                 'id', t.id, 'titulo', t.titulo, 'texto', t.texto, 'publicado_em', t.publicado_em,
                 'titulo_dia', t.titulo_dia, 'texto_dia', t.texto_dia,
                 'imagem_url', t.imagem_url, 'imagem_no_dia', t.imagem_no_dia,
                 'dia_situacao', case when t.texto_dia is null then null when t.dia_aprovado then 'aprovado'
                                      when p.status = 'aprovar_roteiro' then 'esperando'
                                      when p.status = 'roteiro' then 'ajuste' else 'guardado' end,
                 'dia_comentario', case when p.status = 'roteiro' then p.comentario_revisao end)
                 order by t.publicado_em desc nulls first, t.criado_em desc), '[]'::jsonb)
            from public.textos_especialistas t
            left join public.videos_pedidos p on p.texto_pagina_id = t.id
           where t.cliente_id = v_id);
end $$;
revoke execute on function public.meus_textos_completos(uuid) from public, anon;
grant execute on function public.meus_textos_completos(uuid) to authenticated;

-- p_dados: os do 120 e dia_ok (a dona já aprovou por fora: não pede de novo).
-- Devolve o texto e, quando há algo novo para ela aprovar, o item do aviso por e-mail.
create or replace function public.guardar_texto_da_pagina(p_id uuid, p_dados jsonb, p_publicar boolean, p_cliente uuid default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_dona   uuid := public.dona_dos_textos(p_cliente);
  v_eu     uuid := public.meu_cliente_id();
  v_dia    text := nullif(trim(coalesce(p_dados->>'texto_dia', '')), '');
  v_titdia text := nullif(trim(coalesce(p_dados->>'titulo_dia', '')), '');
  v_imagem text := nullif(trim(coalesce(p_dados->>'imagem_url', '')), '');
  v_data   date := nullif(p_dados->>'data', '')::date;
  v_hoje   date := (now() at time zone 'America/Sao_Paulo')::date;
  v_antes  public.textos_especialistas;
  v_id     uuid;
  v_ok     boolean;
  v_mudou  boolean;
  v_pedido uuid;
begin
  if v_titdia is not null and v_dia is null then raise exception 'Falta o texto da versão para o dia a dia.'; end if;
  if length(v_titdia) > 160 then raise exception 'O título pode ter até 160 letras.'; end if;
  if length(v_dia) > 20000 then raise exception 'O texto pode ter até 20.000 letras.'; end if;
  if v_data > v_hoje then raise exception 'A data não pode ser depois de hoje.'; end if;
  if v_imagem is not null and v_imagem !~ ('^https://[a-z0-9.-]+/storage/v1/object/public/fotos/paginas/' || v_dona || '/[A-Za-z0-9._-]+$') then
    raise exception 'Envie a imagem pelo botão desta página.';
  end if;
  select * into v_antes from public.textos_especialistas where id = p_id and cliente_id = v_dona;
  -- As regras de título, texto e dono são as do 119
  v_id := public.salvar_meu_texto(p_id, p_dados->>'titulo', p_dados->>'texto', p_publicar, p_cliente);

  v_mudou := v_dia is distinct from v_antes.texto_dia or v_titdia is distinct from v_antes.titulo_dia;
  v_ok := v_dia is null or v_dona is not distinct from v_eu or coalesce((p_dados->>'dia_ok')::boolean, false)
          or (not v_mudou and v_antes.dia_aprovado);
  update public.textos_especialistas t
     set titulo_dia = v_titdia, texto_dia = v_dia, dia_aprovado = v_ok, imagem_url = v_imagem,
         imagem_no_dia = coalesce((p_dados->>'imagem_no_dia')::boolean, false),
         publicado_em = case
           when t.publicado_em is null or v_data is null
             or v_data = (t.publicado_em at time zone 'America/Sao_Paulo')::date then t.publicado_em
           else (v_data + time '12:00') at time zone 'America/Sao_Paulo' end
   where t.id = v_id;

  if v_dia is null then
    delete from public.videos_pedidos where texto_pagina_id = v_id;
  elsif v_ok then
    update public.videos_pedidos set roteiro = v_dia, status = 'publicado', atualizado_em = now() where texto_pagina_id = v_id;
  elsif p_publicar and (v_mudou or not exists (select 1 from public.videos_pedidos where texto_pagina_id = v_id)) then
    if length(v_dia) > 8000 then raise exception 'Para pedir aprovação, a versão para o dia a dia pode ter até 8.000 letras.'; end if;
    insert into public.videos_pedidos (texto_pagina_id, tipo, responsavel_id, roteirista_id, aprovador_roteiro_id, titulo, roteiro, observacao, status, criado_por)
    values (v_id, 'texto', v_eu, v_eu, v_dona, left('Versão para o dia a dia: ' || coalesce(v_titdia, trim(p_dados->>'titulo')), 160), v_dia,
            'É a versão sem termos técnicos do seu texto "' || trim(p_dados->>'titulo') || '". Quando você aprovar, ela entra na sua página na hora.',
            'aprovar_roteiro', v_eu)
    on conflict (texto_pagina_id) where texto_pagina_id is not null do update
      set titulo = excluded.titulo, roteiro = excluded.roteiro, observacao = excluded.observacao, status = 'aprovar_roteiro',
          roteirista_id = excluded.roteirista_id, comentario_revisao = '', atualizado_em = now()
    returning id into v_pedido;
  end if;
  return jsonb_build_object('id', v_id, 'pedido_id', v_pedido);
end $$;
revoke execute on function public.guardar_texto_da_pagina(uuid, jsonb, boolean, uuid) from public, anon;
grant execute on function public.guardar_texto_da_pagina(uuid, jsonb, boolean, uuid) to authenticated;

-- A do 120 passa a seguir a mesma regra (para quem estiver com a página antiga aberta)
create or replace function public.guardar_meu_texto(p_id uuid, p_dados jsonb, p_publicar boolean, p_cliente uuid default null)
returns uuid language sql security definer set search_path = public as $$
  select (public.guardar_texto_da_pagina(p_id, p_dados, p_publicar, p_cliente)->>'id')::uuid;
$$;
revoke execute on function public.guardar_meu_texto(uuid, jsonb, boolean, uuid) from public, anon;
grant execute on function public.guardar_meu_texto(uuid, jsonb, boolean, uuid) to authenticated;

commit;

notify pgrst, 'reload schema';

-- Conferência: deve aparecer "true"
select to_regprocedure('public.guardar_texto_da_pagina(uuid, jsonb, boolean, uuid)') is not null as aprovacao_pronta;
