-- =====================================================================
-- 124 · Repasse das parceiras: Membro Fundador 50%, todo o resto 30%
-- • "outras" passa de 50% para 30%, para compras a partir de 29/12/2026.
-- • O que já foi vendido antes disso continua com a regra da época (50%):
--   nada do que a parceira já viu na página dela diminui.
-- • Para mudar a data: Table Editor, tabela regras_repasse, coluna mudou_em.
--   Vazia = os 30% valem para tudo, inclusive o que já foi vendido.
-- Precisa do 117. Pode rodar de novo.
-- =====================================================================
begin;

alter table public.regras_repasse
  add column if not exists percentual_antes numeric,
  add column if not exists mudou_em date;   -- compras antes desta data usam percentual_antes

update public.regras_repasse
   set percentual_antes = percentual, percentual = 30, mudou_em = date '2026-12-29',
       observacao = 'Todas as outras compras: 30% desde 29/12/2026 (antes, 50%)'
 where categoria = 'outras' and percentual_antes is null;

do $r$
declare v_sql text := pg_get_functiondef('public.linhas_de_valor()'::regprocedure);
begin
  if position('percentual_antes' in v_sql) > 0 then return; end if;
  if position('a.liquido * r.percentual / 100' in v_sql) = 0 or position('then ''comunidade'' else a.categoria end' in v_sql) = 0 then raise exception 'Rode antes o SQL 117.'; end if;
  -- Membro Fundador lançado em "Registrar compra" entra em "outras" nos totais, mas o repasse é o de Fundador
  v_sql := replace(v_sql, 'then ''comunidade'' else a.categoria end', 'then ''comunidade'' when a.slug = ''membro-fundador'' then ''fundador'' else a.categoria end');
  execute replace(v_sql, 'a.liquido * r.percentual / 100',
    $a$a.liquido * (case when (a.quando at time zone 'America/Sao_Paulo')::date < r.mudou_em
                             then coalesce(r.percentual_antes, r.percentual) else r.percentual end) / 100$a$);
end $r$;

commit;

notify pgrst, 'reload schema';

-- Conferência: comunidade 30, fundador 50, outras 30
select categoria, percentual, percentual_antes, mudou_em from public.regras_repasse order by categoria;
