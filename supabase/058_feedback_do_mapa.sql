-- =====================================================================
-- 058 — Formulário de feedback do Mapa da Vida (página feedback-mapa.html)
-- • Responde quem tem acesso ao Mapa da Vida: uma resposta por pessoa, que
--   pode ser atualizada depois.
-- • A resposta fica ligada ao cadastro (para não repetir), mas ninguém lê a
--   tabela pelo site. A administração vê só totais e comentários, sem nomes.
-- Rode no SQL Editor. Pode rodar de novo: não apaga respostas.
-- =====================================================================

create table if not exists public.feedback_mapa (
  cliente_id    uuid primary key references public.clientes (id) on delete cascade,
  leitura       text not null check (leitura in ('tudo', 'parte', 'nao')),
  motivos       text[] not null default '{}' check (motivos <@ array['tempo', 'nao_achei', 'entrar', 'dados', 'longo', 'dificil', 'nao_sabia', 'interesse', 'outro']::text[]),
  identificacao smallint check (identificacao between 1 and 5),
  clareza       smallint check (clareza between 1 and 5),
  gostou        text not null default '' check (char_length(gostou) <= 1500),
  melhorar      text not null default '' check (char_length(melhorar) <= 1500),
  criado_em     timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
alter table public.feedback_mapa enable row level security;
revoke all on public.feedback_mapa from public, anon, authenticated; -- só pelas funções abaixo

-- A minha situação: tenho acesso ao Mapa? Já respondi?
create or replace function public.meu_feedback_mapa()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'pode', coalesce((select public.posso_acessar_produto(p.id) from public.produtos p where p.slug = 'mapa-da-vida'), false),
    'admin', public.sou_admin(),
    'resposta', (select to_jsonb(f) - 'cliente_id' from public.feedback_mapa f where f.cliente_id = public.meu_cliente_id())
  );
$$;
revoke execute on function public.meu_feedback_mapa() from public, anon;
grant  execute on function public.meu_feedback_mapa() to authenticated;

create or replace function public.salvar_feedback_mapa(
  p_leitura text, p_motivos text[], p_identificacao smallint, p_clareza smallint, p_gostou text, p_melhorar text)
returns void language plpgsql security definer set search_path = public as $$
declare v_eu uuid := public.meu_cliente_id();
begin
  if v_eu is null then raise exception 'Entre com o seu e-mail para responder.'; end if;
  if not coalesce((select public.posso_acessar_produto(p.id) from public.produtos p where p.slug = 'mapa-da-vida'), false) then
    raise exception 'Este formulário é para quem tem o Mapa da Vida.';
  end if;
  if coalesce(p_leitura, '') not in ('tudo', 'parte', 'nao') then raise exception 'Conte se você já leu o seu Mapa.'; end if;

  -- Quem não leu não dá nota; quem leu tudo não marca o que impediu
  insert into public.feedback_mapa as f (cliente_id, leitura, motivos, identificacao, clareza, gostou, melhorar)
  values (v_eu, p_leitura,
          case when p_leitura = 'tudo' then '{}'::text[] else coalesce((select array_agg(distinct m) from unnest(p_motivos) m), '{}'::text[]) end,
          case when p_leitura = 'nao' then null else p_identificacao end,
          case when p_leitura = 'nao' then null else p_clareza end,
          case when p_leitura = 'nao' then '' else trim(coalesce(p_gostou, '')) end,
          trim(coalesce(p_melhorar, '')))
  on conflict (cliente_id) do update
    set leitura = excluded.leitura, motivos = excluded.motivos, identificacao = excluded.identificacao,
        clareza = excluded.clareza, gostou = excluded.gostou, melhorar = excluded.melhorar, atualizado_em = now();
end $$;
revoke execute on function public.salvar_feedback_mapa(text, text[], smallint, smallint, text, text) from public, anon;
grant  execute on function public.salvar_feedback_mapa(text, text[], smallint, smallint, text, text) to authenticated;

-- Resultados: só administração, sem nomes e fora da ordem de chegada
create or replace function public.resultado_feedback_mapa()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração pode ver os resultados.'; end if;
  return (
    with fundadores as (
      select distinct a.cliente_id from public.assinaturas a
       where a.plano_id = 'fundador' and a.status = 'ativa' and (a.fim is null or a.fim > now())
    ),
    r as (select f.*, f.cliente_id in (select cliente_id from fundadores) as fundador from public.feedback_mapa f)
    select jsonb_build_object(
      'total', count(*),
      'fundadores', (select count(*) from fundadores),
      'fundadores_responderam', count(*) filter (where r.fundador),
      'tudo', count(*) filter (where r.leitura = 'tudo'),
      'parte', count(*) filter (where r.leitura = 'parte'),
      'nao', count(*) filter (where r.leitura = 'nao'),
      'identificacao', round(avg(r.identificacao), 1),
      'clareza', round(avg(r.clareza), 1),
      'motivos', (select coalesce(jsonb_object_agg(x.m, x.n), '{}'::jsonb)
                    from (select m, count(*) as n from r r2, unnest(r2.motivos) as m group by m) x),
      'gostou', (select coalesce(jsonb_agg(r3.gostou order by md5(r3.cliente_id::text || 'g')), '[]'::jsonb) from r r3 where r3.gostou <> ''),
      'melhorar', (select coalesce(jsonb_agg(r4.melhorar order by md5(r4.cliente_id::text || 'm')), '[]'::jsonb) from r r4 where r4.melhorar <> '')
    ) from r
  );
end $$;
revoke execute on function public.resultado_feedback_mapa() from public, anon;
grant  execute on function public.resultado_feedback_mapa() to authenticated;

notify pgrst, 'reload schema';

-- Conferência: 1 linha, e as duas últimas colunas precisam dar "false"
select (select count(*) from public.feedback_mapa) as respostas,
       has_table_privilege('authenticated', 'public.feedback_mapa', 'select') as logado_le_respostas,
       has_function_privilege('anon', 'public.resultado_feedback_mapa()', 'execute') as publico_ve_resultados;
