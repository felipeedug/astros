-- ============================================================
-- 122 · "Versão para o dia a dia" passa a se chamar "Versão para todos"
-- Só troca o nome no pedido de aprovação, no e-mail e nos avisos (função do 121).
-- Depende do 121. Pode rodar mais de uma vez.
-- ============================================================

do $troca$
begin
  execute replace(replace(
    pg_get_functiondef('public.guardar_texto_da_pagina(uuid, jsonb, boolean, uuid)'::regprocedure),
    'Versão para o dia a dia', 'Versão para todos'),
    'versão para o dia a dia', 'versão para todos');
end $troca$;

-- Conferência: deve dar true
select pg_get_functiondef('public.guardar_texto_da_pagina(uuid, jsonb, boolean, uuid)'::regprocedure) like '%Versão para todos: %' as nome_trocado;
