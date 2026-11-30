-- =====================================================================
-- 054 — Tira "com preço especial de Black Friday" da página do Mapa da Vida
-- Só muda esse trecho do texto, na frase sobre o livro digital da Mara.
-- Não altera nenhum preço. Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

update public.produtos
   set pagina = replace(pagina, ', com preço especial de Black Friday', '')
 where slug = 'mapa-da-vida'
   and pagina like '%, com preço especial de Black Friday%';

-- Conferência: precisa dar "false"
select slug, pagina ilike '%black friday%' as ainda_fala_em_black_friday
  from public.produtos where slug = 'mapa-da-vida';
