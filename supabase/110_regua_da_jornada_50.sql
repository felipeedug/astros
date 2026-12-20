-- =====================================================================
-- 110 — Régua da Jornada: "Voltando para a rota" começa em 50% do ideal
-- Antes: 60% (150 pontos, 108). Agora: 50% (125 pontos). O ideal continua 250.
--   Fora da rota: abaixo de 125 · Voltando: 125 a 249 · Na rota: 250 ou mais
-- Não muda os pontos de nenhuma atividade nem a média de 3 meses. Pode rodar de novo.
-- =====================================================================
update public.pontos_regras
   set pontos = 50,
       descricao = 'A partir de quantos % do ideal a pessoa está "Voltando para a rota" (50% de 250 = 125 pontos)'
 where acao = '_perto_percentual';

-- Conferência: _ideal 250 e _perto_percentual 50
select acao, pontos, descricao from public.pontos_regras where acao in ('_ideal', '_perto_percentual') order by acao;
