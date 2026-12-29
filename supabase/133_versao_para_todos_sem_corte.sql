-- 133 · Artigos: a versão "Para todos" aceita o mesmo tamanho da versão para astrólogos, 20.000 letras
-- (Felipe, 29/12/2026: é uma tradução, não um resumo). Antes, para ir à aprovação, o limite era 8.000.
-- Rode no SQL Editor (precisa do 132). Pode rodar de novo.

do $limite$
declare
  v_nome text;
  v_sql  text := pg_get_functiondef('public.guardar_texto_da_pagina(uuid, jsonb, boolean, uuid)'::regprocedure);
begin
  -- O texto espera a aprovação em Vídeos e textos, que também parava em 8.000
  for v_nome in
    select conname from pg_constraint
     where conrelid = 'public.videos_pedidos'::regclass and contype = 'c'
       and pg_get_constraintdef(oid) like '%roteiro)%' and pg_get_constraintdef(oid) like '%8000%'
  loop
    execute format('alter table public.videos_pedidos drop constraint %I', v_nome);
  end loop;
  if not exists (select 1 from pg_constraint where conrelid = 'public.videos_pedidos'::regclass and conname = 'videos_pedidos_roteiro_tamanho') then
    alter table public.videos_pedidos add constraint videos_pedidos_roteiro_tamanho check (char_length(roteiro) <= 20000);
  end if;

  if v_sql like '%> 8000%' then
    execute replace(replace(v_sql, '> 8000', '> 20000'), '8.000 letras', '20.000 letras');
  end if;
end $limite$;

notify pgrst, 'reload schema';

-- Conferência: deve aparecer "true"
select pg_get_functiondef('public.guardar_texto_da_pagina(uuid, jsonb, boolean, uuid)'::regprocedure) not like '%> 8000%'
   and exists (select 1 from pg_constraint where conrelid = 'public.videos_pedidos'::regclass and conname = 'videos_pedidos_roteiro_tamanho')
   as versao_para_todos_sem_corte;
