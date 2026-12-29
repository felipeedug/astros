-- 132 · Artigos das especialistas: uma imagem para cada leitura (Felipe, 29/12/2026).
-- "Para astrólogos" usa a imagem do artigo; "Para todos" pode ter a dela. Opcional.
-- Rode no SQL Editor (precisa do 123). Pode rodar de novo.

alter table public.textos_especialistas add column if not exists imagem_dia_url text;

do $imagem$
declare
  v_f   text;
  v_sql text;
begin
  foreach v_f in array array['public.textos_da_pagina(text)', 'public.meus_textos_completos(uuid)'] loop
    v_sql := pg_get_functiondef(v_f::regprocedure);
    if v_sql not like '%imagem_dia_url%' then
      execute replace(v_sql, $a$'imagem_no_dia', t.imagem_no_dia$a$, $a$'imagem_no_dia', t.imagem_no_dia, 'imagem_dia_url', t.imagem_dia_url$a$);
    end if;
  end loop;

  -- Ao salvar: só aceita imagem enviada pela própria página. Sem esse campo, mantém a que já estava.
  v_sql := pg_get_functiondef('public.guardar_texto_da_pagina(uuid, jsonb, boolean, uuid)'::regprocedure);
  if v_sql not like '%imagem_dia_url%' then
    v_sql := replace(v_sql, 'select * into v_antes from',
      $a$if nullif(trim(coalesce(p_dados->>'imagem_dia_url', '')), '') !~ ('^https://[a-z0-9.-]+/storage/v1/object/public/fotos/paginas/' || v_dona || '/[A-Za-z0-9._-]+$') then
    raise exception 'Envie a imagem pelo botão desta página.';
  end if;
  select * into v_antes from$a$);
    v_sql := replace(v_sql, 'imagem_url = v_imagem,',
      $a$imagem_url = v_imagem, imagem_dia_url = case when p_dados ? 'imagem_dia_url' then nullif(trim(coalesce(p_dados->>'imagem_dia_url', '')), '') else t.imagem_dia_url end,$a$);
    execute v_sql;
  end if;
end $imagem$;

notify pgrst, 'reload schema';

-- Conferência: deve aparecer "true"
select bool_and(pg_get_functiondef(f::regprocedure) like '%imagem_dia_url%') as imagem_para_cada_leitura
  from unnest(array['public.textos_da_pagina(text)', 'public.meus_textos_completos(uuid)', 'public.guardar_texto_da_pagina(uuid, jsonb, boolean, uuid)']) f;
