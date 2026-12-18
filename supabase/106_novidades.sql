-- =====================================================================
-- 106 · Novidades: o histórico da evolução da comunidade
--
-- • novidades: cada novidade tem público (membros ou equipe), data, título,
--   texto curto e, se fizer sentido, um link. Nasce como rascunho em
--   "Vídeos e textos" → ✨ Novidades; só aparece depois que a administração
--   clica em Publicar.
-- • Quem vê: as de membros, quem está logado; as da equipe, só a equipe, as
--   parceiras e as especialistas; os rascunhos, só quem usa "Vídeos e textos".
-- • novidades_visitas: quando cada pessoa abriu a página pela última vez
--   (para o cartão "3 novidades desde a sua última visita" da Minha área).
-- • novidades_envios: quem já recebeu a newsletter de cada mês, para nunca
--   mandar duas vezes. O envio é da função email-novidades.
--
-- Rode no SQL Editor (precisa do 085 e do 104). Pode rodar de novo.
-- Se algo falhar no meio, nada muda no banco.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. Quem é da equipe (administração, astrólogas, parceiras e especialistas)
-- ---------------------------------------------------------------------
create or replace function public.sou_da_equipe()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.clientes c
     where c.id = public.meu_cliente_id()
       and (c.papel::text in ('admin', 'astrologa')
            or coalesce(c.parceiro, false)
            or exists (select 1 from public.especialistas s where s.cliente_id = c.id and s.atende)
            or exists (select 1 from public.paginas_especialistas p where p.cliente_id = c.id and p.situacao <> 'desligada')));
$$;
revoke execute on function public.sou_da_equipe() from public, anon;
grant execute on function public.sou_da_equipe() to authenticated;

-- Quem usa "Vídeos e textos": administração e parceiras
create or replace function public.escrevo_novidades()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.clientes c
                  where c.id = public.meu_cliente_id()
                    and (c.papel::text = 'admin' or coalesce(c.parceiro, false)));
$$;
revoke execute on function public.escrevo_novidades() from public, anon;
grant execute on function public.escrevo_novidades() to authenticated;

-- ---------------------------------------------------------------------
-- 2. As novidades
-- ---------------------------------------------------------------------
create table if not exists public.novidades (
  id             uuid primary key default gen_random_uuid(),
  publico        text not null check (publico in ('membros', 'equipe')),
  dia            date not null default ((now() at time zone 'America/Sao_Paulo')::date),
  titulo         text not null check (char_length(trim(titulo)) between 1 and 120),
  texto          text not null default '' check (char_length(texto) <= 1500),
  -- página do próprio site (ex.: minha-jornada.html) ou endereço completo com https://
  link           text not null default '' check (link = '' or (char_length(link) <= 300
                   and link ~ '^(https://[^[:space:]"<>]+|[A-Za-z0-9][A-Za-z0-9_./?=&#%-]*)$')),
  link_texto     text not null default '' check (char_length(link_texto) <= 60),
  situacao       text not null default 'rascunho' check (situacao in ('rascunho', 'publicada')),
  publicada_em   timestamptz,
  criado_por     uuid references public.clientes (id) on delete set null,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
create index if not exists novidades_por_publico on public.novidades (publico, situacao, dia desc);
alter table public.novidades enable row level security;
-- O site só lê; gravar é sempre pelas funções abaixo
revoke all on public.novidades from anon, authenticated;
grant select on public.novidades to authenticated;
grant select on public.novidades to service_role;
drop policy if exists novidades_leitura on public.novidades;
create policy novidades_leitura on public.novidades for select to authenticated
  using ((situacao = 'publicada' and publico = 'membros')
      or (situacao = 'publicada' and publico = 'equipe' and public.sou_da_equipe())
      or public.escrevo_novidades());

-- Cria ou edita. Parceira mexe só em rascunho; o que já foi publicado, só a administração.
create or replace function public.salvar_novidade(
  p_id uuid, p_publico text, p_dia date, p_titulo text, p_texto text, p_link text, p_link_texto text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_situacao text;
begin
  if not public.escrevo_novidades() then raise exception 'Só a equipe pode escrever novidades.'; end if;
  if coalesce(p_publico, '') not in ('membros', 'equipe') then raise exception 'Escolha para quem é a novidade: membros ou equipe.'; end if;
  if trim(coalesce(p_titulo, '')) = '' then raise exception 'Dê um título à novidade.'; end if;
  if trim(coalesce(p_link, '')) <> ''
     and trim(p_link) !~ '^(https://[^[:space:]"<>]+|[A-Za-z0-9][A-Za-z0-9_./?=&#%-]*)$' then
    raise exception 'O link precisa ser uma página do site (ex.: minha-jornada.html) ou começar com https://';
  end if;
  if p_id is null then
    insert into public.novidades (publico, dia, titulo, texto, link, link_texto, criado_por)
    values (p_publico, coalesce(p_dia, (now() at time zone 'America/Sao_Paulo')::date), trim(p_titulo),
            trim(coalesce(p_texto, '')), trim(coalesce(p_link, '')), trim(coalesce(p_link_texto, '')), public.meu_cliente_id())
    returning id into v_id;
    return v_id;
  end if;
  select n.situacao into v_situacao from public.novidades n where n.id = p_id;
  if not found then raise exception 'Novidade não encontrada.'; end if;
  if v_situacao = 'publicada' and not public.sou_admin() then
    raise exception 'Esta novidade já foi publicada: só a administração pode mudar.';
  end if;
  update public.novidades
     set publico = p_publico, dia = coalesce(p_dia, dia), titulo = trim(p_titulo), texto = trim(coalesce(p_texto, '')),
         link = trim(coalesce(p_link, '')), link_texto = trim(coalesce(p_link_texto, '')), atualizado_em = now()
   where id = p_id;
  return p_id;
end $$;
revoke execute on function public.salvar_novidade(uuid, text, date, text, text, text, text) from public, anon;
grant execute on function public.salvar_novidade(uuid, text, date, text, text, text, text) to authenticated;

-- Publicar (p_publicar = true) ou tirar do ar e voltar para rascunho (false). Só a administração.
create or replace function public.publicar_novidade(p_id uuid, p_publicar boolean default true)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração pode publicar novidades.'; end if;
  update public.novidades
     set situacao      = case when p_publicar then 'publicada' else 'rascunho' end,
         publicada_em  = case when not p_publicar then null when situacao = 'publicada' then publicada_em else now() end,
         atualizado_em = now()
   where id = p_id;
  if not found then raise exception 'Novidade não encontrada.'; end if;
end $$;
revoke execute on function public.publicar_novidade(uuid, boolean) from public, anon;
grant execute on function public.publicar_novidade(uuid, boolean) to authenticated;

create or replace function public.apagar_novidade(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.escrevo_novidades() then raise exception 'Só a equipe pode apagar novidades.'; end if;
  delete from public.novidades where id = p_id and (situacao = 'rascunho' or public.sou_admin());
  if not found then raise exception 'Novidade não encontrada, ou já publicada (só a administração apaga).'; end if;
end $$;
revoke execute on function public.apagar_novidade(uuid) from public, anon;
grant execute on function public.apagar_novidade(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- 3. Última visita
-- ---------------------------------------------------------------------
create table if not exists public.novidades_visitas (
  cliente_id  uuid not null references public.clientes (id) on delete cascade,
  publico     text not null check (publico in ('membros', 'equipe')),
  vista_em    timestamptz not null default now(),
  primary key (cliente_id, publico)
);
alter table public.novidades_visitas enable row level security;
revoke all on public.novidades_visitas from anon, authenticated;   -- só as funções abaixo usam

-- Quantas novidades a pessoa ainda não viu. Quem nunca abriu a página conta desde que se cadastrou.
create or replace function public.minhas_novidades()
returns jsonb language sql stable security definer set search_path = public as $$
  with eu as (select c.id, c.criado_em from public.clientes c where c.id = public.meu_cliente_id()),
  contas as (
    select p.publico,
           count(n.id) as total,
           count(n.id) filter (where n.publicada_em > coalesce(v.vista_em, eu.criado_em)) as novas,
           bool_or(v.vista_em is not null) as ja_visitou
      from eu
      cross join (values ('membros'), ('equipe')) as p(publico)
      left join public.novidades_visitas v on v.cliente_id = eu.id and v.publico = p.publico
      left join public.novidades n on n.publico = p.publico and n.situacao = 'publicada'
     where p.publico = 'membros' or public.sou_da_equipe()
     group by p.publico
  )
  select coalesce(jsonb_object_agg(publico, jsonb_build_object('total', total, 'novas', novas, 'ja_visitou', ja_visitou)), '{}'::jsonb)
    from contas;
$$;
revoke execute on function public.minhas_novidades() from public, anon;
grant execute on function public.minhas_novidades() to authenticated;

-- Guarda a visita de agora e devolve a anterior (para marcar as novas na página)
create or replace function public.marcar_novidades_vistas(p_publico text)
returns timestamptz language plpgsql security definer set search_path = public as $$
declare
  v_eu uuid := public.meu_cliente_id();
  v_antes timestamptz;
begin
  if v_eu is null then return null; end if;
  if coalesce(p_publico, '') not in ('membros', 'equipe') then raise exception 'Público inválido.'; end if;
  if p_publico = 'equipe' and not public.sou_da_equipe() then raise exception 'Esta página é da equipe.'; end if;
  select coalesce((select v.vista_em from public.novidades_visitas v where v.cliente_id = v_eu and v.publico = p_publico), c.criado_em)
    into v_antes from public.clientes c where c.id = v_eu;
  insert into public.novidades_visitas as v (cliente_id, publico, vista_em) values (v_eu, p_publico, now())
  on conflict (cliente_id, publico) do update set vista_em = now();
  return v_antes;
end $$;
revoke execute on function public.marcar_novidades_vistas(text) from public, anon;
grant execute on function public.marcar_novidades_vistas(text) to authenticated;

-- ---------------------------------------------------------------------
-- 4. Newsletter do mês (usada só pela função email-novidades)
-- ---------------------------------------------------------------------
create table if not exists public.novidades_envios (
  mes         date not null check (extract(day from mes) = 1),
  cliente_id  uuid not null references public.clientes (id) on delete cascade,
  enviado_em  timestamptz not null default now(),
  primary key (mes, cliente_id)
);
alter table public.novidades_envios enable row level security;
revoke all on public.novidades_envios from anon, authenticated;
grant select, insert, update, delete on public.novidades_envios to service_role;

-- Membros com plano ativo e a escolha de cada um sobre receber e-mails:
--   aceitou ...... marcou "Quero receber novidades"
--   sem_resposta . nunca marcou nem desmarcou
--   saiu ......... desmarcou na Minha área ou clicou em "Não quero mais receber" no e-mail (não recebe)
create or replace function public.novidades_destinatarios()
returns table (cliente_id uuid, nome text, email text, escolha text)
language sql stable security definer set search_path = public as $$
  select c.id, c.nome, lower(trim(c.email)),
         case when c.aceita_novidades then 'aceitou'
              when c.aceita_novidades_em is not null then 'saiu'
              else 'sem_resposta' end
    from public.clientes c
   where coalesce(trim(c.email), '') <> ''
     and exists (select 1 from public.assinaturas a
                  where a.cliente_id = c.id and a.status = 'ativa' and a.inicio <= now() and (a.fim is null or a.fim > now()))
   order by c.id;
$$;
revoke execute on function public.novidades_destinatarios() from public, anon, authenticated;
grant execute on function public.novidades_destinatarios() to service_role;

commit;

notify pgrst, 'reload schema';

-- Conferência: as três tabelas com "true" e quantos membros receberiam a newsletter
select 'tabela ' || relname as o_que, relrowsecurity::text as resultado
  from pg_class where oid in ('public.novidades'::regclass, 'public.novidades_visitas'::regclass, 'public.novidades_envios'::regclass)
union all
select 'membros: ' || escolha, count(*)::text from public.novidades_destinatarios() group by escolha;
