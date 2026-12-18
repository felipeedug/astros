-- =====================================================================
-- 094 · Prêmio de dezembro: nome certo (Santa Lolla) e a página com as fotos
-- (premio-bolsa-santa-lolla.html). Só muda a linha do 1º lugar de dezembro.
-- =====================================================================

update public.pontos_premios
   set premio = 'Bolsa Santa Lolla',
       link   = 'premio-bolsa-santa-lolla.html'
 where mes = date '2026-12-01' and posicao = 1;

-- Conferência:
select mes, posicao, premio, link from public.pontos_premios order by mes desc, posicao;
