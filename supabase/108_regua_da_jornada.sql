-- =====================================================================
-- 108 — Régua da Jornada: "Voltando para a rota" começa em 60% do ideal
-- Antes: 80% (200 pontos). Agora: 60% (150 pontos). O ideal continua 250.
--   Fora da rota: abaixo de 150 · Voltando: 150 a 249 · Na rota: 250 ou mais
-- Não muda os pontos de nenhuma atividade. Pode rodar de novo.
-- =====================================================================
update public.pontos_regras
   set pontos = 60,
       descricao = 'A partir de quantos % do ideal a pessoa está "Voltando para a rota" (60% de 250 = 150 pontos)'
 where acao = '_perto_percentual';

-- Conferência: _ideal 250 e _perto_percentual 60
select acao, pontos, descricao from public.pontos_regras where acao in ('_ideal', '_perto_percentual') order by acao;
