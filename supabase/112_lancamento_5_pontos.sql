-- =====================================================================
-- 112 — Pontos: se inscrever num lançamento passa de 3 para 5, sem teto
-- (decisão do Felipe: há poucos lançamentos pela frente). Dezembro de 2026 inteiro passa a valer assim.
-- Precisa do 111. Pode rodar de novo.
-- =====================================================================
update public.pontos_regras
   set pontos = 5, limite_mes = null
 where acao = 'inscricao_lancamento';

-- Conferência 1: todas as ações (o mínimo é 5; o Sintonia é 2 porque multiplica o Índice)
-- Conferência 2: o ranking de agora
select acao, pontos, limite_mes, descricao from public.pontos_regras where acao not like '\_%' order by ordem;

select r.posicao, p.nome, r.media as pontos, floor(r.media * 100 / public.pontos_valor('_ideal')) as pct
  from public.pontos_ranking() r
  join public.pontos_participantes() p on p.cliente_id = r.cliente_id
 where r.media > 0
 order by r.posicao;
