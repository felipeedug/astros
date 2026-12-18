-- =====================================================================
-- 093 · Prêmios do mês da Jornada (pontos da comunidade, 091)
--
-- Os 3 primeiros do mês ganham prêmios diferentes, e os prêmios mudam
-- de mês para mês. Eles ficam na tabela pontos_premios:
--   Supabase → Table Editor → pontos_premios
--   mes     = o primeiro dia do mês (ex.: 2027-01-01 para janeiro)
--   posicao = 1, 2 ou 3
--   premio  = o nome do prêmio, como aparece para a pessoa
--   link    = (opcional) a página do prêmio, ex.: produto.html?p=...
-- Mês sem prêmio cadastrado: a Minha área mostra "Os 3 primeiros ganham
-- um presente da equipe".
-- =====================================================================

create table if not exists public.pontos_premios (
  mes       date    not null check (extract(day from mes) = 1),
  posicao   integer not null check (posicao between 1 and 10),
  premio    text    not null,
  link      text,
  criado_em timestamptz not null default now(),
  primary key (mes, posicao)
);

alter table public.pontos_premios enable row level security;
drop policy if exists "pontos_premios: logados leem" on public.pontos_premios;
create policy "pontos_premios: logados leem" on public.pontos_premios
  for select to authenticated using (true);
grant select on public.pontos_premios to authenticated;

-- Dezembro de 2026
insert into public.pontos_premios (mes, posicao, premio, link) values
  (date '2026-12-01', 1, 'Bolsa Santa Lola', null),
  (date '2026-12-01', 2, 'Leitura de Runas com a Mara', 'produto.html?p=leitura-de-runas-com-a-mara'),
  (date '2026-12-01', 3, '1 hora de acompanhamento com uma especialista', 'produto.html?p=horas-de-acompanhamento')
on conflict (mes, posicao) do nothing;

-- A página da Leitura de Runas deixa de dizer que ela é "o" prêmio de todo mês
-- (só troca o texto provisório do 091; se a Mara já mandou o texto dela, nada muda).
update public.produtos
   set descricao = 'Um encontro com a Mara para uma leitura de runas, só para você. Um dos prêmios da Jornada da comunidade.',
       pagina = $md$## O que é

Um encontro com a Mara para uma leitura de runas, só para você.

## Como ganhar

- Todo mês, as 3 pessoas mais em movimento na Jornada da comunidade ganham um prêmio, e a Leitura de Runas com a Mara pode ser um deles
- O que vale é a média dos últimos 3 meses
- Quem ganhou passa a vez nos 3 meses seguintes, para o prêmio circular

## Onde acompanhar

A sua Jornada, a sua posição e os prêmios do mês ficam na sua Minha área.$md$
 where slug = 'leitura-de-runas-com-a-mara'
   and pagina like '%as 3 pessoas com a maior média da jornada ganham uma Leitura de Runas%';

notify pgrst, 'reload schema';

-- Conferência:
select mes, posicao, premio, link from public.pontos_premios order by mes desc, posicao;
