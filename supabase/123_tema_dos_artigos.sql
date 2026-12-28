-- =====================================================================
-- 123 · Artigos das especialistas: tema
-- • Cada artigo pode ter um tema (opcional). Na página, a pessoa procura
--   os artigos por data ou por tema.
-- • Inclui também a troca de nome do 122 ("versão para todos"): quem ainda
--   não rodou o 122 pode rodar só este.
-- Rode no SQL Editor (precisa do 121). Pode rodar de novo.
-- =====================================================================

begin;

alter table public.textos_especialistas add column if not exists tema text check (length(tema) <= 40);

-- As funções são as do 121; aqui só entra o tema em cada uma
do $tema$
declare
  v_f   text;
  v_sql text;
begin
  foreach v_f in array array['public.textos_da_pagina(text)', 'public.meus_textos_completos(uuid)'] loop
    execute replace(pg_get_functiondef(v_f::regprocedure), $a$'id', t.id, 'titulo'$a$, $a$'id', t.id, 'tema', t.tema, 'titulo'$a$);
  end loop;

  v_sql := pg_get_functiondef('public.guardar_texto_da_pagina(uuid, jsonb, boolean, uuid)'::regprocedure);
  v_sql := replace(v_sql, 'dia_aprovado = v_ok, imagem_url',
    $a$dia_aprovado = v_ok, tema = case when p_dados ? 'tema' then nullif(left(regexp_replace(trim(coalesce(p_dados->>'tema', '')), '\s+', ' ', 'g'), 40), '') else t.tema end, imagem_url$a$);
  v_sql := replace(replace(v_sql, 'Versão para o dia a dia', 'Versão para todos'), 'versão para o dia a dia', 'versão para todos');
  execute v_sql;
end $tema$;

commit;

notify pgrst, 'reload schema';

-- Conferência: deve aparecer "true"
select bool_and(pg_get_functiondef(f::regprocedure) like '%tema%') as tema_pronto
  from unnest(array['public.textos_da_pagina(text)', 'public.meus_textos_completos(uuid)', 'public.guardar_texto_da_pagina(uuid, jsonb, boolean, uuid)']) f;
