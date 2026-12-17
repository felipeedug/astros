-- =====================================================================
-- 091 · Pontos da comunidade (valem a partir de dezembro de 2026)
--
-- A ideia: autoconhecimento é contínuo. Os pontos fecham por mês e o número
-- que vale é a MÉDIA DOS ÚLTIMOS 3 MESES FECHADOS (o mês atual aparece como
-- "parcial"). Quem tem menos de 3 meses fechados fica com a média dos meses
-- que já teve; sem nenhum mês fechado (dezembro de 2026), vale o mês atual.
--
-- Pontos do mês = tudo o que a pessoa fez naquele mês + o Sintonia que estava
-- valendo no fim do mês (a avaliação mais recente, se feita nos últimos 90 dias).
--
-- Nada fica guardado como "pontos": tudo é calculado na hora, a partir das
-- tabelas que já existem. Os valores ficam num lugar só: a tabela
-- pontos_regras. Para mudar um número, abra a tabela no Supabase (Table
-- Editor → pontos_regras) e troque o valor. Vale na hora, sem rodar nada.
--
-- Quem participa: quem tem plano ativo (Membro Fundador e, quando abrir,
-- Comunidade). A equipe (admin, astróloga) e as parceiras ficam de fora,
-- como no 083.
--
-- Funções para o site:
--   meus_pontos() ................. Minha área: mês atual, média, distância até
--                                   o ideal, posição, detalhe por ação
--   top3_pontos() ................. os 3 primeiros (só primeiro nome e média)
--   registrar_presenca_live(texto)  "Esteve na live? Digite a palavra-chave"
--   adm_ranking_pontos() .......... Painel: ranking completo
--   adm_ganhadores_pontos() ....... Painel: os 3 ganhadores de cada mês fechado
--   adm_abaixo_do_ideal() ......... Painel e Contatos do dia: quem está abaixo
--
-- Rode no SQL Editor do Supabase. Pode rodar de novo: não muda os valores
-- que você já tiver trocado na tabela pontos_regras.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Tabela de valores (o único lugar para mudar os números)
-- ---------------------------------------------------------------------
create table if not exists public.pontos_regras (
  acao        text primary key,
  pontos      numeric not null,
  limite_mes  integer,             -- vazio = sem limite no mês
  descricao   text not null,
  ordem       integer not null default 100
);
alter table public.pontos_regras enable row level security;
revoke all on public.pontos_regras from anon, authenticated;   -- o site lê pelas funções

insert into public.pontos_regras (acao, pontos, limite_mes, descricao, ordem) values
  -- Ações que dão pontos
  ('sintonia',             2,  null, 'Sintonia: Índice de Sintonia × 2 (100% = 200 pontos). Vale a avaliação mais recente dos últimos 90 dias', 10),
  ('comprou_horas',        25, null, 'Comprou Horas de Acompanhamento (qualquer opção), por compra', 20),
  ('hora_usada',           25, null, 'Usou uma hora de acompanhamento (encontro que aconteceu), por hora', 21),
  ('encontro_grupo',       15, null, 'Participou de um encontro em grupo (que aconteceu)', 22),
  ('live_presenca',        20, null, 'Participou de uma live (digitou a palavra-chave na Minha área)', 30),
  ('mara_curtiu',          1,  null, 'Conteúdo do dia da Mara: curtiu (1 por dia; quando a página existir)', 40),
  ('mara_comentou',        3,  10,   'Conteúdo do dia da Mara: comentou (quando a página existir)', 41),
  ('indicacao_entrou',     20, null, 'Indicou alguém que entrou na comunidade', 50),
  ('presente_comprado',    15, null, 'Comprou um presente para alguém', 60),
  ('presente_aberto',      5,  null, 'O presente foi aberto por quem recebeu', 61),
  ('conteudo_aberto',      5,  null, 'Abriu uma análise ou conteúdo pela primeira vez', 70),
  ('inscricao_evento',     2,  null, 'Se inscreveu numa live ou encontro', 80),
  ('inscricao_lancamento', 3,  null, 'Se inscreveu num lançamento', 81),
  ('voto',                 2,  5,    'Votou no que quer que a gente lance', 90),
  ('comentario',           3,  5,    'Comentou um vídeo ou respondeu a pesquisa do Mapa da Vida', 91),
  -- Regras gerais (não são ações: são os números do jeito de contar)
  ('_ideal',               250, null, 'Média ideal por mês', 900),
  ('_perto_percentual',    80,  null, 'A partir de quantos % do ideal a pessoa está "perto"', 901),
  ('_acima_percentual',    120, null, 'A partir de quantos % do ideal a pessoa está "acima"', 902),
  ('_sintonia_dias',       90,  null, 'Por quantos dias uma avaliação do Sintonia vale', 903),
  ('_premio_quantos',      3,   null, 'Quantas pessoas ganham o prêmio do mês', 904),
  ('_premio_pausa_meses',  3,   null, 'Quem ganhou passa a vez por quantos meses', 905)
on conflict (acao) do nothing;

-- ---------------------------------------------------------------------
-- 2. Palavra-chave da live e presença
-- ---------------------------------------------------------------------
alter table public.eventos            add column if not exists palavra_chave text;
alter table public.inscricoes_eventos add column if not exists presente_em  timestamptz;

-- ---------------------------------------------------------------------
-- 3. Funções de apoio (uso interno: o site não chama estas)
-- ---------------------------------------------------------------------
create or replace function public.pontos_valor(p_acao text)
returns numeric language sql stable security definer set search_path = public as $$
  select pontos from public.pontos_regras where acao = p_acao;
$$;

-- Mês no horário de Brasília (dia 1 do mês)
create or replace function public.pontos_mes(p_quando timestamptz)
returns date language sql stable as $$
  select date_trunc('month', p_quando at time zone 'America/Sao_Paulo')::date;
$$;

-- Fim de um mês (meia-noite do dia 1 do mês seguinte, em Brasília)
create or replace function public.pontos_fim_mes(p_mes date)
returns timestamptz language sql stable as $$
  select (p_mes + interval '1 month')::timestamp at time zone 'America/Sao_Paulo';
$$;

-- Primeiro mês dos pontos
create or replace function public.pontos_mes_inicial()
returns date language sql immutable as $$ select date '2026-12-01'; $$;

-- Sem acento e em minúsculas (para comparar a palavra-chave)
create or replace function public.pontos_normaliza(p_texto text)
returns text language sql immutable as $$
  select translate(lower(trim(coalesce(p_texto, ''))),
                   'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc');
$$;

-- Quem participa: plano ativo, sem a equipe e sem as parceiras
create or replace function public.pontos_participantes()
returns table (cliente_id uuid, nome text, email text, whatsapp text, entrou_em timestamptz)
language sql stable security definer set search_path = public as $$
  select c.id,
         coalesce(nullif(trim(c.nome), ''), split_part(c.email, '@', 1)),
         c.email, c.whatsapp, min(a.inicio)
    from public.clientes c
    join public.assinaturas a
      on a.cliente_id = c.id and a.status = 'ativa' and a.inicio <= now() and (a.fim is null or a.fim > now())
   where c.papel::text not in ('admin', 'astrologa')
     and not coalesce(c.parceiro, false)
     and c.tipo_parceiro is null
   group by c.id;
$$;

-- Pontos por pessoa, mês e ação. Com p_cliente: só aquela pessoa (mesmo que
-- seja da equipe, para ela ver a conta). Sem: todos os participantes.
-- Cada mês da pessoa aparece pelo menos com a linha '_mes' (zero), para os
-- meses sem nada também entrarem na média.
create or replace function public.pontos_detalhe(p_cliente uuid default null)
returns table (cliente_id uuid, mes date, acao text, vezes numeric, pontos numeric, ultimo_em timestamptz)
language sql stable security definer set search_path = public as $$
  with
  pessoas as (
    select pp.cliente_id, pp.entrou_em from public.pontos_participantes() pp where p_cliente is null
    union all
    select c.id, coalesce((select min(a.inicio) from public.assinaturas a
                            where a.cliente_id = c.id and a.status = 'ativa'), c.criado_em)
      from public.clientes c where c.id = p_cliente
  ),
  meses as (
    select p.cliente_id, m::date as mes
      from pessoas p
      cross join lateral generate_series(greatest(public.pontos_mes_inicial(), public.pontos_mes(p.entrou_em))::timestamp,
                                         public.pontos_mes(now())::timestamp, interval '1 month') m
  ),
  ativ as (
    -- Comprou Horas de Acompanhamento (qualquer opção, inclusive em grupo)
    select co.cliente_id, 'comprou_horas'::text as acao, co.pago_em as quando, 1::numeric as qtd
      from public.compras co join public.produtos p on p.id = co.produto_id
     where co.status = 'pago' and p.tipo = 'acompanhamento'
    union all
    -- Usou horas: encontro individual que aconteceu (conta as horas do encontro)
    select e.cliente_id, 'hora_usada', e.inicio, e.horas
      from public.encontros e where e.situacao = 'aconteceu' and e.grupo_id is null
    union all
    -- Encontro em grupo que aconteceu (uma vez por grupo)
    select g.cliente_id, 'encontro_grupo', min(g.quando), 1
      from (select gp.cliente_id, gr.id as grupo_id, coalesce(gr.inicio, gr.criado_em) as quando
              from public.grupo_participantes gp
              join public.acompanhamento_grupos gr on gr.id = gp.grupo_id
             where gr.situacao = 'aconteceu'
            union all
            select e.cliente_id, e.grupo_id, e.inicio
              from public.encontros e where e.situacao = 'aconteceu' and e.grupo_id is not null) g
     group by g.cliente_id, g.grupo_id
    union all
    -- Live: digitou a palavra-chave
    select i.cliente_id, 'live_presenca', i.presente_em, 1
      from public.inscricoes_eventos i where i.presente_em is not null
    union all
    -- Inscrição numa live ou encontro
    select i.cliente_id, 'inscricao_evento', i.criado_em, 1 from public.inscricoes_eventos i
    union all
    -- Inscrição num lançamento
    select i.cliente_id, 'inscricao_lancamento', i.criado_em, 1 from public.inscricoes i
    union all
    -- Voto no que quer que a gente lance
    select v.cliente_id, 'voto', v.criado_em, 1 from public.votos v
    union all
    -- Abriu um conteúdo pela primeira vez
    select a.cliente_id, 'conteudo_aberto', a.primeiro_em, 1 from public.acessos_conteudo a
    union all
    -- Comentários nos vídeos e pesquisa do Mapa da Vida (somam juntos no limite)
    select co.cliente_id, 'comentario', co.criado_em, 1 from public.comentarios co where not co.apagado
    union all
    select f.cliente_id, 'comentario', f.criado_em, 1 from public.feedback_mapa f
    union all
    -- Comprou um presente (pedido pago)
    select pr.comprador_id, 'presente_comprado', pe.pago_em, 1
      from public.presentes pr join public.pedidos pe on pe.id = pr.pedido_id
     where pe.status = 'pago' and pe.pago_em is not null
    union all
    -- O presente foi aberto por outra pessoa
    select pr.comprador_id, 'presente_aberto', pr.resgatado_em, 1
      from public.presentes pr
     where pr.resgatado_em is not null and pr.destinatario_id is distinct from pr.comprador_id
    union all
    -- Indicação que entrou: pela lista de Contatos do dia (status "entrou")...
    select cv.indicado_por, 'indicacao_entrou', cv.atualizado_em, 1
      from public.contatos_vendas cv
     where cv.tipo = 'indicado' and cv.status = 'entrou' and cv.indicado_por is not null
    union all
    -- ... ou pelo cadastro (indicado_por) de quem virou membro, sem contar duas vezes
    select c2.indicado_por, 'indicacao_entrou', min(a.inicio), 1
      from public.clientes c2
      join public.assinaturas a on a.cliente_id = c2.id and a.status = 'ativa'
     where c2.indicado_por is not null
       and not exists (
         select 1 from public.contatos_vendas cv
          where cv.indicado_por = c2.indicado_por and cv.tipo = 'indicado' and cv.status = 'entrou'
            and ((cv.email <> '' and lower(cv.email) = lower(c2.email))
                 or (coalesce(c2.whatsapp, '') <> ''
                     and right(regexp_replace(cv.whatsapp, '\D', '', 'g'), 9) = right(regexp_replace(c2.whatsapp, '\D', '', 'g'), 9))))
     group by c2.id, c2.indicado_por
  ),
  contadas as (
    select a.cliente_id, public.pontos_mes(a.quando) as mes, a.acao, a.qtd, a.quando,
           row_number() over (partition by a.cliente_id, public.pontos_mes(a.quando), a.acao order by a.quando) as n
      from ativ a
     where a.cliente_id in (select p.cliente_id from pessoas p)
       and a.quando is not null
       and a.quando >= public.pontos_fim_mes((public.pontos_mes_inicial() - interval '1 month')::date)
       and a.quando <= now()
  ),
  somadas as (
    select ct.cliente_id, ct.mes, ct.acao, sum(ct.qtd) as vezes, sum(ct.qtd) * r.pontos as pontos, max(ct.quando) as ultimo_em
      from contadas ct
      join public.pontos_regras r on r.acao = ct.acao
      join meses m on m.cliente_id = ct.cliente_id and m.mes = ct.mes
     where r.limite_mes is null or ct.n <= r.limite_mes
     group by ct.cliente_id, ct.mes, ct.acao, r.pontos
  ),
  sint as (
    -- O Sintonia que estava valendo no fim de cada mês (no mês atual: agora)
    select m.cliente_id, m.mes, 'sintonia'::text as acao, 1::numeric as vezes,
           round(s.pontos * 100.0 / nullif(s.total, 0)) * public.pontos_valor('sintonia') as pontos,
           s.criado_em as ultimo_em
      from meses m
      join public.clientes c on c.id = m.cliente_id
      cross join lateral (
        select sa.pontos, sa.total, sa.criado_em
          from public.sintonia_avaliacoes sa
         where lower(sa.email) = lower(c.email)
           and sa.criado_em <= least(public.pontos_fim_mes(m.mes), now())
           and sa.criado_em > least(public.pontos_fim_mes(m.mes), now())
                              - make_interval(days => coalesce(public.pontos_valor('_sintonia_dias'), 90)::int)
         order by sa.criado_em desc
         limit 1) s
  )
  select m.cliente_id, m.mes, '_mes', 0::numeric, 0::numeric, null::timestamptz from meses m
  union all select * from somadas
  union all select * from sint;
$$;

-- Resumo por pessoa: pontos do mês atual, média que vale agora e quando chegou nela
create or replace function public.pontos_resumo(p_cliente uuid default null)
returns table (cliente_id uuid, mes_atual numeric, media numeric, meses_na_media integer,
               alcancou_em timestamptz, sintonia numeric)
language sql stable security definer set search_path = public as $$
  with mm as (
    select d.cliente_id, d.mes, sum(d.pontos) as pontos, max(d.ultimo_em) as alc,
           sum(d.pontos) filter (where d.acao = 'sintonia') as sint
      from public.pontos_detalhe(p_cliente) d
     group by d.cliente_id, d.mes
  ),
  atual as (select * from mm where mes = public.pontos_mes(now())),
  fech as (
    select mm.*, row_number() over (partition by mm.cliente_id order by mm.mes desc) as k
      from mm where mm.mes < public.pontos_mes(now())
  ),
  janela as (
    select f.cliente_id, avg(f.pontos) as media, count(*)::integer as qtd, max(f.alc) as alc
      from fech f where f.k <= 3 group by f.cliente_id
  )
  select a.cliente_id, a.pontos,
         round(coalesce(j.media, a.pontos)),
         coalesce(j.qtd, 0),
         coalesce(j.alc, a.alc),
         coalesce(a.sint, 0)
    from atual a left join janela j on j.cliente_id = a.cliente_id;
$$;

-- Ranking de agora (só participantes). Empate: fica na frente quem chegou
-- primeiro àquela pontuação (a última ação que contou veio antes).
create or replace function public.pontos_ranking()
returns table (posicao integer, cliente_id uuid, mes_atual numeric, media numeric, alcancou_em timestamptz, sintonia numeric)
language sql stable security definer set search_path = public as $$
  select (row_number() over (order by r.media desc, r.alcancou_em asc nulls last, r.cliente_id))::integer,
         r.cliente_id, r.mes_atual, r.media, r.alcancou_em, r.sintonia
    from public.pontos_resumo(null) r;
$$;

-- Ganhadores de cada mês fechado (desde dezembro de 2026). Quem ganhou nos
-- 3 meses anteriores passa a vez, e o prêmio vai para o próximo da lista.
create or replace function public.pontos_ganhadores()
returns table (mes date, posicao integer, cliente_id uuid, media numeric)
language plpgsql stable security definer set search_path = public as $$
declare
  v_mes     date;
  v_atual   date := public.pontos_mes(now());
  v_quantos integer := coalesce(public.pontos_valor('_premio_quantos'), 3)::integer;
  v_pausa   integer := coalesce(public.pontos_valor('_premio_pausa_meses'), 3)::integer;
  v_meses   date[] := '{}';
  v_ids     uuid[] := '{}';
  v_pos     integer;
  r         record;
begin
  v_mes := public.pontos_mes_inicial();
  while v_mes < v_atual loop
    v_pos := 0;
    for r in
      with mm as (
        select d.cliente_id, d.mes, sum(d.pontos) as pontos, max(d.ultimo_em) as alc
          from public.pontos_detalhe(null) d
         where d.mes <= v_mes and d.mes > (v_mes - interval '3 months')::date
         group by d.cliente_id, d.mes
      )
      select mm.cliente_id, round(avg(mm.pontos)) as media, max(mm.alc) as alc
        from mm group by mm.cliente_id
      having avg(mm.pontos) > 0
       order by 2 desc, 3 asc nulls last, 1
    loop
      if exists (select 1 from unnest(v_meses, v_ids) as u(m, id)
                  where u.id = r.cliente_id and u.m < v_mes
                    and u.m >= (v_mes - make_interval(months => v_pausa))::date) then
        continue;
      end if;
      v_pos := v_pos + 1;
      v_meses := v_meses || v_mes;
      v_ids := v_ids || r.cliente_id;
      mes := v_mes; posicao := v_pos; cliente_id := r.cliente_id; media := r.media;
      return next;
      exit when v_pos >= v_quantos;
    end loop;
    v_mes := (v_mes + interval '1 month')::date;
  end loop;
end $$;

revoke execute on function public.pontos_valor(text)           from public, anon, authenticated;
revoke execute on function public.pontos_participantes()       from public, anon, authenticated;
revoke execute on function public.pontos_detalhe(uuid)         from public, anon, authenticated;
revoke execute on function public.pontos_resumo(uuid)          from public, anon, authenticated;
revoke execute on function public.pontos_ranking()             from public, anon, authenticated;
revoke execute on function public.pontos_ganhadores()          from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Para a Minha área
-- ---------------------------------------------------------------------
create or replace function public.meus_pontos()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_eu       uuid := public.meu_cliente_id();
  v_email    text;
  v_participa boolean;
  v_equipe   boolean;
  v_mes_atual numeric;
  v_media    numeric;
  v_qtd      integer;
  v_pos      integer;
  v_total    integer;
  v_sint_em  timestamptz;
  v_sint_ind numeric;
  v_meses    jsonb;
  v_regras   jsonb;
  v_usos     jsonb;
begin
  if v_eu is null then raise exception 'Entre na sua conta para ver os seus pontos.'; end if;
  select email, (papel::text in ('admin', 'astrologa') or coalesce(parceiro, false) or tipo_parceiro is not null)
    into v_email, v_equipe from public.clientes where id = v_eu;
  v_participa := exists (select 1 from public.pontos_participantes() p where p.cliente_id = v_eu);

  select r.mes_atual, r.media, r.meses_na_media into v_mes_atual, v_media, v_qtd
    from public.pontos_resumo(v_eu) r limit 1;

  -- Posição entre os participantes (só para quem participa)
  if v_participa then
    select r.posicao into v_pos from public.pontos_ranking() r where r.cliente_id = v_eu;
    select count(*) into v_total from public.pontos_participantes();
  end if;

  -- O Sintonia mais recente (valendo ou não)
  select sa.criado_em, round(sa.pontos * 100.0 / nullif(sa.total, 0))
    into v_sint_em, v_sint_ind
    from public.sintonia_avaliacoes sa
   where lower(sa.email) = lower(v_email)
   order by sa.criado_em desc limit 1;

  -- Os meses (até 3 fechados + o atual), com o detalhe por ação
  select coalesce(jsonb_agg(t.x order by t.mes), '[]'::jsonb) into v_meses
    from (
      select d.mes,
             jsonb_build_object(
               'mes', d.mes,
               'parcial', d.mes = public.pontos_mes(now()),
               'pontos', sum(d.pontos),
               'detalhe', coalesce(jsonb_agg(jsonb_build_object(
                             'acao', d.acao, 'descricao', r.descricao, 'vezes', d.vezes, 'pontos', d.pontos)
                           order by r.ordem) filter (where d.acao <> '_mes' and d.pontos > 0), '[]'::jsonb)
             ) as x
        from public.pontos_detalhe(v_eu) d
        left join public.pontos_regras r on r.acao = d.acao
       where d.mes > (public.pontos_mes(now()) - interval '4 months')::date
       group by d.mes
    ) t(mes, x);

  -- Quantas vezes já usou, neste mês, as ações com limite
  select coalesce(jsonb_object_agg(d.acao, d.vezes), '{}'::jsonb) into v_usos
    from public.pontos_detalhe(v_eu) d
   where d.mes = public.pontos_mes(now()) and d.acao <> '_mes';

  select jsonb_object_agg(r.acao, jsonb_build_object('pontos', r.pontos, 'limite_mes', r.limite_mes, 'descricao', r.descricao))
    into v_regras from public.pontos_regras r;

  return jsonb_build_object(
    'participa', v_participa,
    'equipe', coalesce(v_equipe, false),
    'ideal', public.pontos_valor('_ideal'),
    'perto_percentual', public.pontos_valor('_perto_percentual'),
    'acima_percentual', public.pontos_valor('_acima_percentual'),
    'mes_atual', coalesce(v_mes_atual, 0),
    'media', coalesce(v_media, 0),
    'meses_na_media', coalesce(v_qtd, 0),
    'falta', greatest(public.pontos_valor('_ideal') - coalesce(v_media, 0), 0),
    'posicao', v_pos,
    'participantes', v_total,
    'sintonia', case when v_sint_em is null then null else jsonb_build_object(
                  'indice', v_sint_ind,
                  'feita_em', v_sint_em,
                  'valida', v_sint_em > now() - make_interval(days => coalesce(public.pontos_valor('_sintonia_dias'), 90)::int),
                  'vale_ate', v_sint_em + make_interval(days => coalesce(public.pontos_valor('_sintonia_dias'), 90)::int)) end,
    'meses', v_meses,
    'usos_do_mes', v_usos,
    'regras', v_regras
  );
end $$;
revoke execute on function public.meus_pontos() from public, anon;
grant  execute on function public.meus_pontos() to authenticated;

-- Os 3 primeiros agora: só o primeiro nome e a média (para os membros)
create or replace function public.top3_pontos()
returns table (posicao integer, nome text, media numeric)
language sql stable security definer set search_path = public as $$
  select r.posicao,
         initcap(lower(split_part(trim(coalesce(nullif(trim(c.nome), ''), split_part(c.email, '@', 1))), ' ', 1))),
         r.media
    from public.pontos_ranking() r
    join public.clientes c on c.id = r.cliente_id
   where (public.sou_membro() or public.sou_admin()) and r.media > 0
   order by r.posicao
   limit 3;
$$;
revoke execute on function public.top3_pontos() from public, anon;
grant  execute on function public.top3_pontos() to authenticated;

-- Presença na live: a pessoa digita a palavra-chave dita durante a live.
-- Só vale no dia da live (horário de Brasília) e uma vez por pessoa.
-- Também inscreve a pessoa, se ela ainda não estava inscrita.
create or replace function public.registrar_presenca_live(p_palavra text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_eu     uuid := public.meu_cliente_id();
  v_ev_id  uuid;
  v_titulo text;
  v_antes  timestamptz;
begin
  if v_eu is null then raise exception 'Entre na sua conta para registrar a sua presença.'; end if;
  if length(public.pontos_normaliza(p_palavra)) < 2 then raise exception 'Digite a palavra-chave dita na live.'; end if;

  select e.id, e.titulo into v_ev_id, v_titulo
    from public.eventos e
   where e.ativo
     and e.palavra_chave is not null
     and public.pontos_normaliza(e.palavra_chave) = public.pontos_normaliza(p_palavra)
     and (e.inicio at time zone 'America/Sao_Paulo')::date = (now() at time zone 'America/Sao_Paulo')::date
   order by e.inicio desc
   limit 1;
  if v_ev_id is null then
    raise exception 'Não encontramos essa palavra-chave nas lives de hoje. Confira como foi dita na live e tente de novo.';
  end if;

  select presente_em into v_antes from public.inscricoes_eventos where cliente_id = v_eu and evento_id = v_ev_id;
  if v_antes is not null then
    return jsonb_build_object('ok', true, 'ja_registrada', true, 'titulo', v_titulo);
  end if;

  insert into public.inscricoes_eventos (cliente_id, evento_id, presente_em)
  values (v_eu, v_ev_id, now())
  on conflict (cliente_id, evento_id) do update set presente_em = coalesce(public.inscricoes_eventos.presente_em, now());

  return jsonb_build_object('ok', true, 'ja_registrada', false, 'titulo', v_titulo,
                            'pontos', public.pontos_valor('live_presenca'));
end $$;
revoke execute on function public.registrar_presenca_live(text) from public, anon;
grant  execute on function public.registrar_presenca_live(text) to authenticated;

-- ---------------------------------------------------------------------
-- 5. Para a administração (Painel e Contatos do dia)
-- ---------------------------------------------------------------------
create or replace function public.adm_ranking_pontos()
returns table (posicao integer, cliente_id uuid, nome text, email text, whatsapp text,
               mes_atual numeric, media numeric, falta numeric, sintonia_indice numeric,
               sintonia_em timestamptz, sintonia_valida boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  return query
  select r.posicao, r.cliente_id, p.nome, p.email, p.whatsapp, r.mes_atual, r.media,
         greatest(public.pontos_valor('_ideal') - r.media, 0),
         s.indice, s.criado_em,
         coalesce(s.criado_em > now() - make_interval(days => coalesce(public.pontos_valor('_sintonia_dias'), 90)::int), false)
    from public.pontos_ranking() r
    join public.pontos_participantes() p on p.cliente_id = r.cliente_id
    left join lateral (
      select round(sa.pontos * 100.0 / nullif(sa.total, 0)) as indice, sa.criado_em
        from public.sintonia_avaliacoes sa
       where lower(sa.email) = lower(p.email)
       order by sa.criado_em desc limit 1) s on true
   order by r.posicao;
end $$;
revoke execute on function public.adm_ranking_pontos() from public, anon;
grant  execute on function public.adm_ranking_pontos() to authenticated;

create or replace function public.adm_ganhadores_pontos()
returns table (mes date, posicao integer, cliente_id uuid, nome text, email text, whatsapp text, media numeric)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  return query
  select g.mes, g.posicao, g.cliente_id,
         coalesce(nullif(trim(c.nome), ''), split_part(c.email, '@', 1)), c.email, c.whatsapp, g.media
    from public.pontos_ganhadores() g
    join public.clientes c on c.id = g.cliente_id
   order by g.mes desc, g.posicao;
end $$;
revoke execute on function public.adm_ganhadores_pontos() from public, anon;
grant  execute on function public.adm_ganhadores_pontos() to authenticated;

-- Quem está abaixo do ideal (inclui quem não fez o Sintonia nos últimos 90 dias)
create or replace function public.adm_abaixo_do_ideal()
returns table (cliente_id uuid, nome text, email text, whatsapp text, media numeric, falta numeric,
               mes_atual numeric, sintonia_indice numeric, sintonia_valida boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  return query
  select r.cliente_id, r.nome, r.email, r.whatsapp, r.media, r.falta, r.mes_atual, r.sintonia_indice, r.sintonia_valida
    from public.adm_ranking_pontos() r
   where r.media < public.pontos_valor('_ideal') or not r.sintonia_valida
   order by r.sintonia_valida, r.media;
end $$;
revoke execute on function public.adm_abaixo_do_ideal() from public, anon;
grant  execute on function public.adm_abaixo_do_ideal() to authenticated;

-- ---------------------------------------------------------------------
-- 6. Página do prêmio: "Leitura de Runas com a Mara"
--    Não aparece no catálogo (tipo ferramenta, pago, sem preço) e não entra
--    no pacote dos Fundadores: é só o prêmio do mês. A página fica em
--    produto.html?p=leitura-de-runas-com-a-mara
--    O texto abaixo é provisório: troque pelo texto da Mara (coluna pagina).
-- ---------------------------------------------------------------------
insert into public.produtos (slug, nome, descricao, slogan, preco_centavos, permite_presente, status, nivel, tipo,
                             fora_dos_planos, ativo, ordem, icone, pagina)
values ('leitura-de-runas-com-a-mara', 'Leitura de Runas com a Mara',
  'O prêmio do mês dos pontos da comunidade: um encontro com a Mara para uma leitura de runas, só para você.',
  'Um momento só seu, com a Mara.', null, false, 'disponivel', 'pago', 'ferramenta', true, true, 900, 'estrela',
$md$## O que é

Todo mês, quando os pontos da comunidade fecham, as 3 pessoas com a maior média da jornada ganham uma Leitura de Runas com a Mara.

## Como ganhar

- Os pontos mostram se você está se mantendo em movimento no seu autoconhecimento
- O que vale é a média dos últimos 3 meses
- Quem ganhou passa a vez nos 3 meses seguintes, para o prêmio circular

## Onde acompanhar

Os seus pontos, a sua posição e o que você ainda pode explorar ficam na sua Minha área, no cartão ⭐ Seus pontos.$md$)
on conflict (slug) do nothing;

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------
-- Conferência (rode depois e veja os números)
-- ---------------------------------------------------------------------
-- Valores:
select acao, pontos, limite_mes, descricao from public.pontos_regras order by ordem;
-- Ranking de agora (sem nomes):
select r.posicao, r.mes_atual, r.media, r.sintonia from public.pontos_ranking() r order by r.posicao limit 20;
-- Pontos de dezembro por ação, somando todos os participantes:
select d.acao, count(distinct d.cliente_id) as pessoas, sum(d.vezes) as vezes, sum(d.pontos) as pontos
  from public.pontos_detalhe(null) d
 where d.mes = date '2026-12-01' and d.acao <> '_mes'
 group by d.acao order by pontos desc;
