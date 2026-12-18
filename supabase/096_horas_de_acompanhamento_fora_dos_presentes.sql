-- =====================================================================
-- 096 · Horas de Acompanhamento fora dos presentes
-- As horas são para quem já faz parte da comunidade e quer aprofundar.
-- Para presentear alguém de fora, a porta de entrada é o Mapa da Vida ou
-- outra análise. Então os pacotes de horas (1, 4, 8 e em grupo) deixam de
-- aparecer no Presentear e na página do produto como presente.
-- Para voltar atrás: troque false por true e rode de novo.
-- Pode rodar de novo.
-- =====================================================================

update public.produtos
   set permite_presente = false
 where slug like 'horas-de-acompanhamento%' or slug = 'acompanhamento-em-grupo';

-- Conferir: os quatro devem aparecer com permite_presente = false
select slug, nome, permite_presente
  from public.produtos
 where slug like 'horas-de-acompanhamento%' or slug = 'acompanhamento-em-grupo'
 order by preco_centavos;
