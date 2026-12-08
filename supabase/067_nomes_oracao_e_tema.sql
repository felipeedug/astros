-- =====================================================================
-- 067 — Nomes novos, iguais aos das ilustrações
--   "Oração do Mapa"  → "Oração do Mapa da Vida" (para não confundir com o Mapa do Ano)
--   "O Tema de 2027"  → "Tema do Ano de 2027"
-- Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

update public.produtos
set nome = 'Oração do Mapa da Vida',
    pagina = replace(pagina, 'A partir do seu mapa, você escolhe', 'A partir do seu Mapa da Vida, você escolhe')
where slug = 'oracao-do-mapa';

update public.produtos
set nome = 'Tema do Ano de 2027',
    pagina = replace(replace(pagina, 'O Tema de 2027 é uma reflexão', 'O Tema do Ano de 2027 é uma reflexão'),
                     'sobre o tema de 2027', 'sobre o tema do ano de 2027')
where slug = 'tema-do-ano-2027';

-- Confere
select slug, nome from public.produtos where slug in ('oracao-do-mapa', 'tema-do-ano-2027');
