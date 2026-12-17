-- =====================================================================
-- 092 · Vídeos do Hoje e do Inspira·Ação nos pontos, e a foto à mostra
-- • Comentários embaixo de cada vídeo das páginas Hoje e Inspira·Ação
--   (a mesma tabela "comentarios" das gravações das lives; a chave do vídeo é
--   "hoje-<coluna>-<dia>" ou "video-<id>"). Os comentários mostram a foto de
--   quem autorizou mostrar a foto no site.
-- • Assistir dentro da página: quando a pessoa assiste a maior parte do vídeo
--   ali mesmo, o site registra (tabela videos_assistidos). Vale 1 ponto por dia.
-- • Foto à mostra no site (autorização marcada na Minha área): pontos em
--   todo mês, enquanto a foto continuar à mostra.
-- • Na tabela pontos_regras, "mara_curtiu" e "mara_comentou" (do 091) viram
--   "video_assistido" e "video_comentado", valendo para os vídeos da Mara e do
--   Felipe. Entra também "foto_publica".
-- Precisa do 091. Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Valores (mudam na tabela pontos_regras, como no 091)
-- ---------------------------------------------------------------------
delete from public.pontos_regras where acao in ('mara_curtiu', 'mara_comentou');
insert into public.pontos_regras (acao, pontos, limite_mes, descricao, ordem) values
  ('video_assistido', 1,  null, 'Assistiu a um vídeo no Hoje ou no Inspira·Ação, dentro da página (1 por dia)', 40),
  ('video_comentado', 3,  10,   'Comentou um vídeo no Hoje ou no Inspira·Ação', 41),
  ('foto_publica',    10, null, 'Foto à mostra no site (Quem somos e comentários), por mês', 45)
on conflict (acao) do nothing;
update public.pontos_regras set descricao = 'Comentou a gravação de uma live ou respondeu a pesquisa do Mapa da Vida'
 where acao = 'comentario';

-- ---------------------------------------------------------------------
-- 2. Vídeos assistidos dentro da página
-- ---------------------------------------------------------------------
create table if not exists public.videos_assistidos (
  cliente_id    uuid not null references public.clientes (id) on delete cascade,
  video         text not null check (video ~ '^(hoje|video)-[a-z0-9-]{2,60}$'),
  dia           date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  assistido_em  timestamptz not null default now(),
  primary key (cliente_id, video)
);
alter table public.videos_assistidos enable row level security;
revoke all on public.videos_assistidos from anon, authenticated;   -- só pela função abaixo

-- Registra que a pessoa assistiu (uma vez por vídeo). Devolve se ganhou o ponto do dia.
create or replace function public.registrar_video_assistido(p_video text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_eu   uuid := public.meu_cliente_id();
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
  v_tinha boolean;
begin
  if v_eu is null then return jsonb_build_object('ok', false); end if;
  if coalesce(p_video, '') !~ '^(hoje|video)-[a-z0-9-]{2,60}$' then raise exception 'Vídeo inválido.'; end if;
  v_tinha := exists (select 1 from public.videos_assistidos where cliente_id = v_eu and dia = v_hoje);
  insert into public.videos_assistidos (cliente_id, video, dia) values (v_eu, p_video, v_hoje)
  on conflict (cliente_id, video) do nothing;
  return jsonb_build_object('ok', true, 'ponto_do_dia', found and not v_tinha,
                            'pontos', public.pontos_valor('video_assistido'));
end $$;
revoke execute on function public.registrar_video_assistido(text) from public, anon;
grant  execute on function public.registrar_video_assistido(text) to authenticated;

-- ---------------------------------------------------------------------
-- 3. Comentários com foto (Hoje, Inspira·Ação e gravações das lives)
--    Mostra a foto só de quem autorizou mostrar a foto no site.
-- ---------------------------------------------------------------------
create or replace function public.comentarios_com_foto(p_chave text)
returns table (id uuid, autor text, foto_url text, texto text, criado_em timestamptz, meu boolean, posso_apagar boolean)
language sql stable security definer set search_path = public as $$
  with partes as (
    select co.id, co.texto, co.criado_em, co.cliente_id,
           case when c.foto_publica then c.foto_url end as foto,
           regexp_split_to_array(trim(regexp_replace(coalesce(nullif(trim(c.nome), ''), split_part(c.email, '@', 1)), '\s+', ' ', 'g')), ' ') as p
      from public.comentarios co
      join public.clientes c on c.id = co.cliente_id
     where co.gravacao = p_chave and not co.apagado
  )
  select partes.id,
         initcap(lower(case when array_length(p, 1) > 1 then p[1] || ' ' || p[array_length(p, 1)] else p[1] end)),
         partes.foto, partes.texto, partes.criado_em,
         partes.cliente_id = public.meu_cliente_id(),
         partes.cliente_id = public.meu_cliente_id() or public.sou_admin()
    from partes
   order by partes.criado_em
   limit 500;
$$;
revoke execute on function public.comentarios_com_foto(text) from public;
grant  execute on function public.comentarios_com_foto(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 4. Desde quando a foto está à mostra (para contar os meses)
-- ---------------------------------------------------------------------
alter table public.clientes add column if not exists foto_publica_desde timestamptz;

create or replace function public.marcar_foto_publica_desde()
returns trigger language plpgsql as $$
begin
  if new.foto_publica and new.foto_url is not null then
    if tg_op = 'INSERT' or not coalesce(old.foto_publica, false) or old.foto_url is null then
      new.foto_publica_desde := now();
    end if;
  else
    new.foto_publica_desde := null;
  end if;
  return new;
end $$;
drop trigger if exists clientes_foto_publica_desde on public.clientes;
create trigger clientes_foto_publica_desde before insert or update of foto_publica, foto_url on public.clientes
  for each row execute function public.marcar_foto_publica_desde();

-- Quem já tem a foto à mostra começa a contar agora
update public.clientes set foto_publica_desde = now()
 where foto_publica and foto_url is not null and foto_publica_desde is null;

-- ---------------------------------------------------------------------
-- 5. Inspira·Ação: a lista de vídeos passa a trazer o id (para a chave do vídeo)
-- ---------------------------------------------------------------------
drop function if exists public.videos_publicados(integer);
create function public.videos_publicados(p_limite integer default 300)
returns table (serie_id uuid, serie text, modelo text, titulo text, dia date, youtube text, instagram text, tiktok text, texto text, id uuid)
language sql stable security definer set search_path = public as $$
  select s.id, s.nome, s.modelo, v.titulo, coalesce(v.dia, v.prazo, v.atualizado_em::date),
         v.youtube, v.instagram, v.tiktok, v.texto, v.id
    from public.videos_pedidos v
    join public.videos_series s on s.id = v.serie_id
   where v.status = 'publicado' and v.tipo = 'video'
     and (v.youtube <> '' or v.instagram <> '' or v.tiktok <> '')
   order by coalesce(v.dia, v.prazo, v.atualizado_em::date) desc
   limit least(coalesce(p_limite, 300), 500);
$$;
revoke execute on function public.videos_publicados(integer) from public;
grant  execute on function public.videos_publicados(integer) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 6. A conta dos pontos (a mesma do 091, com os vídeos e a foto)
-- ---------------------------------------------------------------------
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
    select co.cliente_id, 'comentario', co.criado_em, 1 from public.comentarios co
     where not co.apagado and co.gravacao !~ '^(hoje|video)-'
    union all
    -- Comentou um vídeo no Hoje ou no Inspira·Ação
    select co.cliente_id, 'video_comentado', co.criado_em, 1 from public.comentarios co
     where not co.apagado and co.gravacao ~ '^(hoje|video)-'
    union all
    -- Assistiu a um vídeo no Hoje ou no Inspira·Ação (vale 1 por dia)
    select va.cliente_id, 'video_assistido', min(va.assistido_em), 1 from public.videos_assistidos va
     group by va.cliente_id, va.dia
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
  ),
  foto as (
    -- Foto à mostra no site: conta em cada mês desde que a pessoa autorizou (enquanto continuar à mostra)
    select m.cliente_id, m.mes, 'foto_publica'::text as acao, 1::numeric as vezes,
           public.pontos_valor('foto_publica') as pontos, greatest(c.foto_publica_desde, public.pontos_fim_mes((m.mes - interval '1 month')::date)) as ultimo_em
      from meses m
      join public.clientes c on c.id = m.cliente_id
     where c.foto_publica and c.foto_url is not null and c.foto_publica_desde is not null
       and c.foto_publica_desde < least(public.pontos_fim_mes(m.mes), now())
       and public.pontos_valor('foto_publica') is not null
  )
  select m.cliente_id, m.mes, '_mes', 0::numeric, 0::numeric, null::timestamptz from meses m
  union all select * from somadas
  union all select * from sint
  union all select * from foto;
$$;

revoke execute on function public.pontos_detalhe(uuid) from public, anon, authenticated;

notify pgrst, 'reload schema';

-- Conferência: os valores novos e os pontos de dezembro por ação
select acao, pontos, limite_mes, descricao from public.pontos_regras order by ordem;
select d.acao, count(distinct d.cliente_id) as pessoas, sum(d.vezes) as vezes, sum(d.pontos) as pontos
  from public.pontos_detalhe(null) d
 where d.mes = date '2026-12-01' and d.acao <> '_mes'
 group by d.acao order by pontos desc;
