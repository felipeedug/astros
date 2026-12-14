-- =====================================================================
-- 078 — Mapa do Ano: lançamento para os Membros Fundadores em 23/12
-- Antes estava 15/12. A data aparece em "Em breve" (Minha área) e na
-- página O que oferecemos ("⭐ Fundadores: 23 de dezembro").
-- O lançamento para todos continua na data de "previsao".
-- Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

update public.produtos set previsao_fundadores = '2026-12-23'
 where slug = 'mapa-do-ano';

-- Conferência: previsao_fundadores deve mostrar 2026-12-23 e status deve ser 'em_breve'
select slug, nome, status, previsao, previsao_fundadores
  from public.produtos
 where slug = 'mapa-do-ano';
