-- =====================================================================
-- 111 — Pontos da comunidade: novos valores (mínimo de 5 para quem busca)
-- • Vídeo no Hoje ou Inspira·Ação: 5 por vídeo, até 10 por mês (antes 1 por dia)
-- • Comentar um vídeo: 5, até 5 por mês (antes 3, até 10)
-- • Comentar a gravação de uma live ou responder a pesquisa: 5, até 5 por mês (antes 3)
-- • Inscrição numa live ou encontro: 5 (antes 2)
-- • Voto: 5, até 2 por mês (antes 2, até 5)
-- • NOVO: indicação enviada vale 5, sem limite. Quando a pessoa entra, mais 20 (como já era)
-- • Alerta interno: mais de 10 indicações no mês, ou 5 tentativas repetidas
-- Não muda: Sintonia, live, grupo, horas, presentes, foto, análises, lançamento,
-- ideal (250), "Voltando para a rota" (50% = 125) e a média de 3 meses.
-- Os pontos são calculados na hora: dezembro de 2026 inteiro passa a valer assim.
-- Precisa do 110. Se rodar de novo, os valores abaixo voltam a ser estes.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. Valores
-- ---------------------------------------------------------------------
insert into public.pontos_regras (acao, pontos, limite_mes, descricao, ordem) values
  ('video_assistido',   5, 10,   'Assistiu a um vídeo no Hoje ou no Inspira·Ação, dentro da página (cada vídeo conta uma vez)', 40),
  ('video_comentado',   5, 5,    'Comentou um vídeo no Hoje ou no Inspira·Ação', 41),
  ('indicacao_enviada', 5, null, 'Indicou alguém (convite enviado, sem repetir pessoa)', 49),
  ('inscricao_evento',  5, null, 'Se inscreveu numa live ou encontro', 80),
  ('voto',              5, 2,    'Votou no que quer que a gente lance', 90),
  ('comentario',        5, 5,    'Comentou a gravação de uma live ou respondeu a pesquisa do Mapa da Vida', 91)
on conflict (acao) do update
  set pontos = excluded.pontos, limite_mes = excluded.limite_mes, descricao = excluded.descricao;

-- ---------------------------------------------------------------------
-- 2. A conta dos pontos (a mesma do 092; mudam os vídeos e entra a indicação enviada)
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
    -- Assistiu a um vídeo no Hoje ou no Inspira·Ação (cada vídeo conta uma vez; o teto do mês fica em pontos_regras)
    select va.cliente_id, 'video_assistido', va.assistido_em, 1 from public.videos_assistidos va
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
    -- Indicação enviada (a lista não aceita repetidos nem quem já é membro)
    select cv.indicado_por, 'indicacao_enviada', cv.criado_em, 1
      from public.contatos_vendas cv
     where cv.tipo = 'indicado' and cv.indicado_por is not null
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

-- ---------------------------------------------------------------------
-- 3. Vídeo assistido: avisa na tela se este vídeo somou pontos (dentro do teto do mês)
-- ---------------------------------------------------------------------
create or replace function public.registrar_video_assistido(p_video text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_eu     uuid := public.meu_cliente_id();
  v_novo   boolean;
  v_teto   integer;
  v_no_mes integer;
begin
  if v_eu is null then return jsonb_build_object('ok', false); end if;
  if coalesce(p_video, '') !~ '^(hoje|video)-[a-z0-9-]{2,60}$' then raise exception 'Vídeo inválido.'; end if;
  insert into public.videos_assistidos (cliente_id, video, dia)
  values (v_eu, p_video, (now() at time zone 'America/Sao_Paulo')::date)
  on conflict (cliente_id, video) do nothing;
  v_novo := found;
  select limite_mes into v_teto from public.pontos_regras where acao = 'video_assistido';
  select count(*) into v_no_mes from public.videos_assistidos
   where cliente_id = v_eu and public.pontos_mes(assistido_em) = public.pontos_mes(now());
  -- "ponto_do_dia" é o nome antigo, que a página já usa: quer dizer "este vídeo somou pontos"
  return jsonb_build_object('ok', true, 'ponto_do_dia', v_novo and (v_teto is null or v_no_mes <= v_teto),
                            'pontos', public.pontos_valor('video_assistido'));
end $$;
revoke execute on function public.registrar_video_assistido(text) from public, anon;
grant  execute on function public.registrar_video_assistido(text) to authenticated;

-- ---------------------------------------------------------------------
-- 4. Indicar alguém: não aceita quem já é membro e guarda as tentativas repetidas
-- ---------------------------------------------------------------------
create table if not exists public.indicacoes_repetidas (
  id         bigint generated always as identity primary key,
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  criado_em  timestamptz not null default now()
);
alter table public.indicacoes_repetidas enable row level security;
revoke all on public.indicacoes_repetidas from anon, authenticated;   -- só pelas funções

create or replace function public.indicar_contato(p_nome text, p_whatsapp text, p_email text default '', p_identificar boolean default false)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_eu     uuid := public.meu_cliente_id();
  v_numero text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
  v_email  text := left(lower(trim(coalesce(p_email, ''))), 120);
begin
  if v_eu is null then raise exception 'Entre na sua conta para indicar.'; end if;
  if length(trim(coalesce(p_nome, ''))) < 2 then raise exception 'Coloque o nome de quem você quer indicar.'; end if;
  if v_email <> '' and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Confira o e-mail, parece incompleto.'; end if;
  if v_numero = '' and v_email = '' then raise exception 'Coloque o WhatsApp ou o e-mail da pessoa.'; end if;
  if v_numero <> '' then
    if length(v_numero) in (10, 11) then v_numero := '55' || v_numero; end if;
    if length(v_numero) < 12 or length(v_numero) > 13 then raise exception 'Confira o WhatsApp: coloque o DDD e o número.'; end if;
  end if;
  -- Limite para evitar abuso: até 20 indicações por pessoa por dia
  if (select count(*) from public.contatos_vendas
      where indicado_por = v_eu and criado_em > now() - interval '1 day') >= 20 then
    raise exception 'Você já indicou bastante gente hoje. Obrigado! Amanhã dá para indicar mais.';
  end if;
  if (v_numero <> '' and exists (select 1 from public.contatos_vendas
             where regexp_replace(whatsapp, '\D', '', 'g') in (v_numero, substr(v_numero, 3))))
     or (v_email <> '' and (exists (select 1 from public.contatos_vendas where lower(email) = v_email)
                            or public.email_e_membro(v_email))) then
    insert into public.indicacoes_repetidas (cliente_id) values (v_eu);
    return 'ja_existe';
  end if;
  insert into public.contatos_vendas (tipo, nome, whatsapp, email, indicado_por, identificar)
  values ('indicado', left(trim(p_nome), 80), v_numero, v_email, v_eu, coalesce(p_identificar, false));
  return 'ok';
end $$;
revoke execute on function public.indicar_contato(text, text, text, boolean) from public, anon;
grant  execute on function public.indicar_contato(text, text, text, boolean) to authenticated;

-- ---------------------------------------------------------------------
-- 5. Alerta interno (só a administração vê): este mês e o anterior
--    Não bloqueia nada nem tira pontos: é só para a equipe olhar.
-- ---------------------------------------------------------------------
create or replace function public.adm_alertas_indicacoes()
returns table (cliente_id uuid, nome text, mes date, enviadas integer, repetidas integer)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  return query
  select t.quem, coalesce(nullif(trim(c.nome), ''), split_part(c.email, '@', 1)), t.no_mes,
         sum(t.env)::integer, sum(t.rep)::integer
    from (select cv.indicado_por as quem, public.pontos_mes(cv.criado_em) as no_mes, 1 as env, 0 as rep
            from public.contatos_vendas cv where cv.tipo = 'indicado' and cv.indicado_por is not null
          union all
          select ir.cliente_id, public.pontos_mes(ir.criado_em), 0, 1 from public.indicacoes_repetidas ir) t
    join public.clientes c on c.id = t.quem
   where t.no_mes >= (public.pontos_mes(now()) - interval '1 month')::date
   group by t.quem, c.nome, c.email, t.no_mes
  having sum(t.env) > 10 or sum(t.rep) >= 5
   order by t.no_mes desc, 4 desc;
end $$;
revoke execute on function public.adm_alertas_indicacoes() from public, anon;
grant  execute on function public.adm_alertas_indicacoes() to authenticated;

commit;
notify pgrst, 'reload schema';

-- Conferência: quem tem pontos agora e o nível de cada pessoa
select r.posicao, p.nome, r.media as pontos, floor(r.media * 100 / public.pontos_valor('_ideal')) as pct,
       case when r.media >= public.pontos_valor('_ideal') then 'Na rota'
            when r.media * 100 >= public.pontos_valor('_ideal') * public.pontos_valor('_perto_percentual') then 'Voltando para a rota'
            else 'Fora da rota' end as nivel,
       (select string_agg(d.acao || ': ' || trim_scale(d.pontos), ', ' order by d.pontos desc)
          from public.pontos_detalhe(r.cliente_id) d
         where d.mes = public.pontos_mes(now()) and d.pontos > 0) as de_onde_veio
  from public.pontos_ranking() r
  join public.pontos_participantes() p on p.cliente_id = r.cliente_id
 where r.media > 0
 order by r.posicao;
