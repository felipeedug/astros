-- =====================================================================
-- 085 · Agenda das Horas de Acompanhamento
-- • especialistas ........ quem atende (marcação "atende acompanhamento"), com
--                          foto, nome de apresentação e um texto curto.
--                          Só a administração liga e desliga, no Painel.
-- • horarios_livres ...... as janelas que cada especialista abre na agenda
--                          (dia, hora de início, duração). Cada janela vira
--                          horários de 1 hora para a pessoa escolher.
-- • encontros ............ cada encontro marcado. Marcar reserva 1 hora do
--                          saldo; "aconteceu" ou "não veio" fecham o encontro;
--                          desmarcar com 24 horas ou mais devolve a hora.
-- • acompanhamento_grupos  estrutura para um dia abrir grupos com data e vagas
--   grupo_participantes    (por enquanto o grupo continua manual, sem tela).
--
-- Saldo: soma das compras pagas de produtos com horas_credito, menos as horas
-- dos encontros que consomem (marcado, aconteceu, não veio, ou desmarcado
-- sem devolução). Cada encontro guarda de qual compra (pacote) a hora saiu:
-- sempre o pacote que vence primeiro.
--
-- Horários: tudo é guardado com fuso (timestamptz); as telas mostram no
-- horário de Brasília.
-- Rode no SQL Editor. Pode rodar de novo.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Quantas horas cada produto dá e por quanto tempo vale
-- ---------------------------------------------------------------------
alter table public.produtos add column if not exists horas_credito numeric(5,2);   -- vazio = não dá horas
alter table public.produtos add column if not exists validade_meses integer;       -- vazio = sem prazo

update public.produtos set horas_credito = 1, validade_meses = null where slug = 'horas-de-acompanhamento';
update public.produtos set horas_credito = 4, validade_meses = 3    where slug = 'horas-de-acompanhamento-4h';
update public.produtos set horas_credito = 8, validade_meses = 6    where slug = 'horas-de-acompanhamento-8h';

-- Página do produto: agora a própria pessoa marca o horário
update public.produtos
   set pagina = replace(pagina, 'Depois do pagamento, a equipe entra em contato para combinar o dia e o horário',
                        'Depois do pagamento, você mesma(o) escolhe a especialista, o dia e o horário na sua Minha área')
 where slug in ('horas-de-acompanhamento', 'horas-de-acompanhamento-4h', 'horas-de-acompanhamento-8h');

-- ---------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------
create table if not exists public.especialistas (
  cliente_id        uuid primary key references public.clientes (id) on delete cascade,
  atende            boolean not null default true,     -- a marcação "atende acompanhamento"
  nome_apresentacao text not null check (length(trim(nome_apresentacao)) between 2 and 80),
  sobre             text check (sobre is null or length(sobre) <= 600),
  foto_url          text,
  link_sala         text check (link_sala is null or link_sala ~ '^https://'),  -- link fixo da chamada (opcional)
  ordem             integer not null default 100,
  criado_em         timestamptz not null default now(),
  atualizado_em     timestamptz not null default now()
);

create table if not exists public.horarios_livres (
  id               uuid primary key default gen_random_uuid(),
  especialista_id  uuid not null references public.especialistas (cliente_id) on delete cascade,
  inicio           timestamptz not null,
  duracao_min      integer not null check (duracao_min between 60 and 720 and duracao_min % 30 = 0),
  criado_em        timestamptz not null default now()
);
create index if not exists horarios_livres_especialista on public.horarios_livres (especialista_id, inicio);

-- Estrutura dos grupos (para o futuro; hoje o grupo é combinado pela equipe)
create table if not exists public.acompanhamento_grupos (
  id               uuid primary key default gen_random_uuid(),
  especialista_id  uuid references public.especialistas (cliente_id) on delete set null,
  tema             text not null,
  inicio           timestamptz,
  duracao_min      integer not null default 90,
  vagas_min        integer not null default 4,
  vagas_max        integer not null default 6,
  link_chamada     text,
  situacao         text not null default 'aberto' check (situacao in ('aberto', 'confirmado', 'aconteceu', 'cancelado')),
  criado_em        timestamptz not null default now()
);
create table if not exists public.grupo_participantes (
  grupo_id    uuid not null references public.acompanhamento_grupos (id) on delete cascade,
  cliente_id  uuid not null references public.clientes (id) on delete cascade,
  compra_id   uuid references public.compras (id) on delete set null,   -- a compra do "Acompanhamento em Grupo"
  criado_em   timestamptz not null default now(),
  primary key (grupo_id, cliente_id)
);

create table if not exists public.encontros (
  id                   uuid primary key default gen_random_uuid(),
  cliente_id           uuid not null references public.clientes (id) on delete cascade,
  especialista_id      uuid not null references public.especialistas (cliente_id),
  compra_id            uuid references public.compras (id) on delete set null,   -- de qual pacote a hora saiu
  grupo_id             uuid references public.acompanhamento_grupos (id) on delete set null,
  inicio               timestamptz not null,
  duracao_min          integer not null default 60,
  horas                numeric(5,2) not null default 1,
  situacao             text not null default 'marcado' check (situacao in ('marcado', 'aconteceu', 'faltou', 'desmarcado')),
  hora_devolvida       boolean not null default false,
  desmarcado_por       text check (desmarcado_por in ('pessoa', 'especialista', 'equipe')),
  desmarcado_em        timestamptz,
  motivo               text,
  link_chamada         text check (link_chamada is null or link_chamada ~ '^https://'),
  registrado_em        timestamptz,              -- quando marcaram "aconteceu" ou "não veio"
  aviso_marcado_em     timestamptz,              -- e-mails (nunca mandar duas vezes)
  aviso_desmarcado_em  timestamptz,
  criado_em            timestamptz not null default now()
);
create index if not exists encontros_cliente on public.encontros (cliente_id, inicio);
create index if not exists encontros_especialista on public.encontros (especialista_id, inicio);
-- Segurança extra contra dois encontros no mesmo horário com a mesma especialista
create unique index if not exists encontros_sem_choque on public.encontros (especialista_id, inicio)
  where situacao <> 'desmarcado';

-- ---------------------------------------------------------------------
-- Funções de apoio
-- ---------------------------------------------------------------------
create or replace function public.sou_especialista()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.especialistas where cliente_id = public.meu_cliente_id() and atende);
$$;
grant execute on function public.sou_especialista() to authenticated;

-- Um encontro consome hora, a não ser que tenha sido desmarcado com devolução
create or replace function public.encontro_consome(e public.encontros)
returns boolean language sql immutable as $$
  select not (e.situacao = 'desmarcado' and e.hora_devolvida);
$$;

-- Pacotes de uma pessoa, com o que já foi usado (uso interno)
create or replace function public.pacotes_de_horas(p_cliente uuid)
returns table (compra_id uuid, produto text, horas numeric, comprado_em timestamptz,
               valido_ate timestamptz, usadas numeric, restantes numeric, vencido boolean)
language sql stable security definer set search_path = public as $$
  select c.id, p.nome, p.horas_credito, c.pago_em,
         v.valido_ate,
         coalesce(u.usadas, 0),
         greatest(p.horas_credito - coalesce(u.usadas, 0), 0),
         coalesce(v.valido_ate < now(), false)
    from public.compras c
    join public.produtos p on p.id = c.produto_id
    cross join lateral (select case when p.validade_meses is null then null::timestamptz
                                    else c.pago_em + make_interval(months => p.validade_meses) end as valido_ate) v
    left join lateral (select sum(e.horas) as usadas from public.encontros e
                        where e.compra_id = c.id and public.encontro_consome(e)) u on true
   where c.cliente_id = p_cliente and c.status = 'pago' and p.horas_credito is not null
   order by c.pago_em;
$$;
revoke execute on function public.pacotes_de_horas(uuid) from public, anon, authenticated;

-- Minha área: os meus pacotes
create or replace function public.minhas_horas()
returns table (compra_id uuid, produto text, horas numeric, comprado_em timestamptz,
               valido_ate timestamptz, usadas numeric, restantes numeric, vencido boolean)
language sql stable security definer set search_path = public as $$
  select * from public.pacotes_de_horas(public.meu_cliente_id());
$$;
grant execute on function public.minhas_horas() to authenticated;

-- Especialistas com a agenda aberta (sem e-mail nem dados pessoais)
create or replace function public.especialistas_para_agendar()
returns table (id uuid, nome text, sobre text, foto_url text)
language sql stable security definer set search_path = public as $$
  select cliente_id, nome_apresentacao, sobre, foto_url
    from public.especialistas
   where atende
   order by ordem, nome_apresentacao;
$$;
grant execute on function public.especialistas_para_agendar() to authenticated;

-- Horários livres de 1 hora de uma especialista, de amanhã até p_dias à frente
-- (só a partir de 12 horas de agora, para dar tempo de ela se preparar)
create or replace function public.horarios_disponiveis(p_especialista uuid, p_dias integer default 45)
returns table (inicio timestamptz)
language sql stable security definer set search_path = public as $$
  select distinct s
    from public.horarios_livres h
    cross join lateral generate_series(h.inicio, h.inicio + make_interval(mins => h.duracao_min - 60), interval '60 minutes') s
   where h.especialista_id = p_especialista
     and exists (select 1 from public.especialistas x where x.cliente_id = p_especialista and x.atende)
     and s >= now() + interval '12 hours'
     and s <= now() + make_interval(days => least(greatest(p_dias, 1), 120))
     and not exists (select 1 from public.encontros e
                      where e.especialista_id = p_especialista and e.situacao <> 'desmarcado'
                        and tstzrange(e.inicio, e.inicio + make_interval(mins => e.duracao_min))
                            && tstzrange(s, s + interval '60 minutes'))
   order by s;
$$;
grant execute on function public.horarios_disponiveis(uuid, integer) to authenticated;

-- ---------------------------------------------------------------------
-- Marcar, desmarcar e fechar encontros
-- ---------------------------------------------------------------------
create or replace function public.marcar_encontro(p_especialista uuid, p_inicio timestamptz)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_eu     uuid := public.meu_cliente_id();
  v_fim    timestamptz := p_inicio + interval '60 minutes';
  v_compra uuid;
  v_link   text;
  v_id     uuid;
begin
  if v_eu is null then raise exception 'Entre na sua conta para marcar o encontro.'; end if;
  if v_eu = p_especialista then raise exception 'Você não pode marcar um encontro com você mesma(o).'; end if;
  if not exists (select 1 from public.especialistas where cliente_id = p_especialista and atende) then
    raise exception 'Esta especialista não está com a agenda aberta agora.';
  end if;
  if p_inicio < now() + interval '12 hours' then
    raise exception 'Escolha um horário com pelo menos 12 horas de antecedência.';
  end if;

  -- Uma marcação de cada vez para a mesma especialista e para a mesma pessoa
  perform pg_advisory_xact_lock(hashtext('agenda:' || p_especialista::text));
  perform pg_advisory_xact_lock(hashtext('saldo:' || v_eu::text));

  if not exists (select 1 from public.horarios_livres h
                  where h.especialista_id = p_especialista
                    and h.inicio <= p_inicio
                    and h.inicio + make_interval(mins => h.duracao_min) >= v_fim) then
    raise exception 'Este horário não está mais livre. Escolha outro, por favor.';
  end if;
  if exists (select 1 from public.encontros e
              where e.especialista_id = p_especialista and e.situacao <> 'desmarcado'
                and tstzrange(e.inicio, e.inicio + make_interval(mins => e.duracao_min)) && tstzrange(p_inicio, v_fim)) then
    raise exception 'Este horário acabou de ser reservado. Escolha outro, por favor.';
  end if;
  if exists (select 1 from public.encontros e
              where e.cliente_id = v_eu and e.situacao = 'marcado'
                and tstzrange(e.inicio, e.inicio + make_interval(mins => e.duracao_min)) && tstzrange(p_inicio, v_fim)) then
    raise exception 'Você já tem um encontro marcado neste horário.';
  end if;

  -- A hora sai do pacote que vence primeiro (e que ainda vale na data do encontro)
  select p.compra_id into v_compra
    from public.pacotes_de_horas(v_eu) p
   where p.restantes >= 1 and (p.valido_ate is null or p.valido_ate >= v_fim)
   order by p.valido_ate nulls last, p.comprado_em
   limit 1;
  if v_compra is null then
    raise exception 'Você não tem horas disponíveis para esta data. Confira a validade dos seus pacotes ou adquira mais horas.';
  end if;

  select link_sala into v_link from public.especialistas where cliente_id = p_especialista;
  insert into public.encontros (cliente_id, especialista_id, compra_id, inicio, duracao_min, horas, link_chamada)
  values (v_eu, p_especialista, v_compra, p_inicio, 60, 1, v_link)
  returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.marcar_encontro(uuid, timestamptz) from public, anon;
grant execute on function public.marcar_encontro(uuid, timestamptz) to authenticated;

-- Desmarcar: a pessoa, com 24 horas ou mais, recebe a hora de volta.
-- Se quem desmarca é a especialista ou a equipe, a hora sempre volta.
create or replace function public.desmarcar_encontro(p_id uuid, p_motivo text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_eu  uuid := public.meu_cliente_id();
  v_e   public.encontros;
  v_por text;
  v_devolve boolean;
begin
  select * into v_e from public.encontros where id = p_id for update;
  if not found then raise exception 'Encontro não encontrado.'; end if;
  if v_e.situacao <> 'marcado' then raise exception 'Este encontro não está mais marcado.'; end if;

  if public.sou_admin() and v_e.cliente_id is distinct from v_eu and v_e.especialista_id is distinct from v_eu then
    v_por := 'equipe'; v_devolve := true;
  elsif v_e.especialista_id = v_eu then
    v_por := 'especialista'; v_devolve := true;
  elsif v_e.cliente_id = v_eu then
    if v_e.inicio <= now() then raise exception 'Este encontro já começou. Fale com a equipe, por favor.'; end if;
    v_por := 'pessoa'; v_devolve := v_e.inicio - now() >= interval '24 hours';
  else
    raise exception 'Você não pode desmarcar este encontro.';
  end if;

  update public.encontros
     set situacao = 'desmarcado', hora_devolvida = v_devolve, desmarcado_por = v_por,
         desmarcado_em = now(), motivo = nullif(trim(coalesce(p_motivo, '')), '')
   where id = p_id;
  return jsonb_build_object('hora_devolvida', v_devolve, 'desmarcado_por', v_por);
end $$;
revoke execute on function public.desmarcar_encontro(uuid, text) from public, anon;
grant execute on function public.desmarcar_encontro(uuid, text) to authenticated;

-- Depois do encontro: a especialista (ou a equipe) marca "aconteceu" ou "faltou" (não veio)
create or replace function public.registrar_encontro(p_id uuid, p_situacao text)
returns void language plpgsql security definer set search_path = public as $$
declare v_e public.encontros;
begin
  if p_situacao not in ('aconteceu', 'faltou') then raise exception 'Situação inválida.'; end if;
  select * into v_e from public.encontros where id = p_id for update;
  if not found then raise exception 'Encontro não encontrado.'; end if;
  if v_e.especialista_id is distinct from public.meu_cliente_id() and not public.sou_admin() then
    raise exception 'Só a especialista do encontro ou a equipe podem registrar.';
  end if;
  if v_e.situacao = 'desmarcado' then raise exception 'Este encontro foi desmarcado.'; end if;
  if v_e.inicio > now() then raise exception 'Dá para registrar só depois do horário do encontro.'; end if;
  update public.encontros set situacao = p_situacao, registrado_em = now() where id = p_id;
end $$;
revoke execute on function public.registrar_encontro(uuid, text) from public, anon;
grant execute on function public.registrar_encontro(uuid, text) to authenticated;

-- Link da chamada (ex.: Google Meet) de um encontro
create or replace function public.salvar_link_encontro(p_id uuid, p_link text)
returns void language plpgsql security definer set search_path = public as $$
declare v_link text := nullif(trim(coalesce(p_link, '')), '');
begin
  if v_link is not null and v_link !~ '^https://' then raise exception 'O link precisa começar com https://'; end if;
  update public.encontros set link_chamada = v_link
   where id = p_id and (especialista_id = public.meu_cliente_id() or public.sou_admin());
  if not found then raise exception 'Encontro não encontrado.'; end if;
end $$;
revoke execute on function public.salvar_link_encontro(uuid, text) from public, anon;
grant execute on function public.salvar_link_encontro(uuid, text) to authenticated;

-- Link fixo da especialista: vale para os próximos encontros que ainda não têm link
create or replace function public.salvar_minha_sala(p_link text)
returns void language plpgsql security definer set search_path = public as $$
declare v_link text := nullif(trim(coalesce(p_link, '')), ''); v_eu uuid := public.meu_cliente_id();
begin
  if v_link is not null and v_link !~ '^https://' then raise exception 'O link precisa começar com https://'; end if;
  update public.especialistas set link_sala = v_link, atualizado_em = now() where cliente_id = v_eu;
  if not found then raise exception 'Você não está na lista de especialistas.'; end if;
  if v_link is not null then
    update public.encontros set link_chamada = v_link
     where especialista_id = v_eu and situacao = 'marcado' and inicio > now() and link_chamada is null;
  end if;
end $$;
revoke execute on function public.salvar_minha_sala(text) from public, anon;
grant execute on function public.salvar_minha_sala(text) to authenticated;

-- ---------------------------------------------------------------------
-- Listas
-- ---------------------------------------------------------------------
-- Minha área: os meus encontros (com o nome de apresentação da especialista)
create or replace function public.meus_encontros()
returns table (id uuid, inicio timestamptz, duracao_min integer, horas numeric, situacao text, hora_devolvida boolean,
               desmarcado_por text, link_chamada text, especialista text, especialista_foto text)
language sql stable security definer set search_path = public as $$
  select e.id, e.inicio, e.duracao_min, e.horas, e.situacao, e.hora_devolvida, e.desmarcado_por, e.link_chamada,
         s.nome_apresentacao, s.foto_url
    from public.encontros e
    join public.especialistas s on s.cliente_id = e.especialista_id
   where e.cliente_id = public.meu_cliente_id()
   order by e.inicio desc;
$$;
grant execute on function public.meus_encontros() to authenticated;

-- Página da especialista: os encontros dela, com o contato de quem vai atender
create or replace function public.agenda_da_especialista(p_desde timestamptz default now() - interval '60 days')
returns table (id uuid, inicio timestamptz, duracao_min integer, situacao text, hora_devolvida boolean, desmarcado_por text,
               motivo text, link_chamada text, pessoa text, email text, whatsapp text)
language sql stable security definer set search_path = public as $$
  select e.id, e.inicio, e.duracao_min, e.situacao, e.hora_devolvida, e.desmarcado_por, e.motivo, e.link_chamada,
         c.nome, c.email, c.whatsapp
    from public.encontros e
    join public.clientes c on c.id = e.cliente_id
   where e.especialista_id = public.meu_cliente_id()
     and exists (select 1 from public.especialistas s where s.cliente_id = public.meu_cliente_id())
     and e.inicio >= p_desde
   order by e.inicio;
$$;
grant execute on function public.agenda_da_especialista(timestamptz) to authenticated;

-- Painel: especialistas (com o e-mail do cadastro)
create or replace function public.adm_especialistas()
returns table (cliente_id uuid, email text, nome_cadastro text, atende boolean, nome_apresentacao text, sobre text,
               foto_url text, link_sala text, ordem integer, horarios_futuros bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  return query
  select s.cliente_id, c.email, c.nome, s.atende, s.nome_apresentacao, s.sobre, s.foto_url, s.link_sala, s.ordem,
         (select count(*) from public.horarios_livres h
           where h.especialista_id = s.cliente_id and h.inicio + make_interval(mins => h.duracao_min) > now())
    from public.especialistas s join public.clientes c on c.id = s.cliente_id
   order by s.ordem, s.nome_apresentacao;
end $$;
revoke execute on function public.adm_especialistas() from public, anon;
grant execute on function public.adm_especialistas() to authenticated;

-- Painel: cadastrar ou mudar uma especialista pelo e-mail do cadastro
create or replace function public.adm_salvar_especialista(p_email text, p_nome text, p_sobre text,
                                                          p_foto_url text, p_atende boolean, p_ordem integer default 100)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_cliente uuid;
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  select id into v_cliente from public.clientes where email = lower(trim(p_email));
  if v_cliente is null then
    raise exception 'Não há cadastro com este e-mail. Cadastre a pessoa primeiro (Cadastrar cliente).';
  end if;
  insert into public.especialistas (cliente_id, nome_apresentacao, sobre, foto_url, atende, ordem)
  values (v_cliente, trim(p_nome), nullif(trim(coalesce(p_sobre, '')), ''), nullif(trim(coalesce(p_foto_url, '')), ''),
          coalesce(p_atende, true), coalesce(p_ordem, 100))
  on conflict (cliente_id) do update set
    nome_apresentacao = excluded.nome_apresentacao, sobre = excluded.sobre, foto_url = excluded.foto_url,
    atende = excluded.atende, ordem = excluded.ordem, atualizado_em = now();
  return v_cliente;
end $$;
revoke execute on function public.adm_salvar_especialista(text, text, text, text, boolean, integer) from public, anon;
grant execute on function public.adm_salvar_especialista(text, text, text, text, boolean, integer) to authenticated;

-- Painel: todos os encontros de um período
create or replace function public.adm_encontros(p_de timestamptz, p_ate timestamptz)
returns table (id uuid, inicio timestamptz, duracao_min integer, horas numeric, situacao text, hora_devolvida boolean,
               desmarcado_por text, motivo text, link_chamada text, pessoa text, email text,
               especialista_id uuid, especialista text, pacote text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  return query
  select e.id, e.inicio, e.duracao_min, e.horas, e.situacao, e.hora_devolvida, e.desmarcado_por, e.motivo, e.link_chamada,
         c.nome, c.email, e.especialista_id, s.nome_apresentacao, p.nome
    from public.encontros e
    join public.clientes c on c.id = e.cliente_id
    join public.especialistas s on s.cliente_id = e.especialista_id
    left join public.compras co on co.id = e.compra_id
    left join public.produtos p on p.id = co.produto_id
   where e.inicio >= p_de and e.inicio < p_ate
   order by e.inicio;
end $$;
revoke execute on function public.adm_encontros(timestamptz, timestamptz) from public, anon;
grant execute on function public.adm_encontros(timestamptz, timestamptz) to authenticated;

-- Painel: horas por especialista no mês (base do repasse), no horário de Brasília
create or replace function public.adm_horas_do_mes(p_mes date)
returns table (especialista_id uuid, especialista text, horas_atendidas numeric, horas_faltou numeric,
               horas_desmarcadas_sem_devolucao numeric, encontros_marcados bigint)
language plpgsql stable security definer set search_path = public as $$
declare
  v_de  timestamptz := (date_trunc('month', p_mes)::timestamp) at time zone 'America/Sao_Paulo';
  v_ate timestamptz := ((date_trunc('month', p_mes) + interval '1 month')::timestamp) at time zone 'America/Sao_Paulo';
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  return query
  select s.cliente_id, s.nome_apresentacao,
         coalesce(sum(e.horas) filter (where e.situacao = 'aconteceu'), 0),
         coalesce(sum(e.horas) filter (where e.situacao = 'faltou'), 0),
         coalesce(sum(e.horas) filter (where e.situacao = 'desmarcado' and not e.hora_devolvida), 0),
         count(e.id) filter (where e.situacao = 'marcado')
    from public.especialistas s
    left join public.encontros e on e.especialista_id = s.cliente_id and e.inicio >= v_de and e.inicio < v_ate
   group by s.cliente_id, s.nome_apresentacao, s.ordem
  having bool_or(s.atende) or count(e.id) > 0
   order by s.ordem, s.nome_apresentacao;
end $$;
revoke execute on function public.adm_horas_do_mes(date) from public, anon;
grant execute on function public.adm_horas_do_mes(date) to authenticated;

-- ---------------------------------------------------------------------
-- Segurança (RLS): a pessoa vê só os dela; a especialista, só os dela;
-- a administração vê tudo. Encontros só mudam pelas funções acima.
-- ---------------------------------------------------------------------
alter table public.especialistas         enable row level security;
alter table public.horarios_livres       enable row level security;
alter table public.encontros             enable row level security;
alter table public.acompanhamento_grupos enable row level security;
alter table public.grupo_participantes   enable row level security;

drop policy if exists especialistas_ler on public.especialistas;
create policy especialistas_ler on public.especialistas for select to authenticated
  using (cliente_id = public.meu_cliente_id() or public.sou_admin());
drop policy if exists especialistas_admin on public.especialistas;
create policy especialistas_admin on public.especialistas for all to authenticated
  using (public.sou_admin()) with check (public.sou_admin());

drop policy if exists horarios_ler on public.horarios_livres;
create policy horarios_ler on public.horarios_livres for select to authenticated
  using (especialista_id = public.meu_cliente_id() or public.sou_admin());
drop policy if exists horarios_abrir on public.horarios_livres;
create policy horarios_abrir on public.horarios_livres for insert to authenticated
  with check ((especialista_id = public.meu_cliente_id() and public.sou_especialista()) or public.sou_admin());
drop policy if exists horarios_tirar on public.horarios_livres;
create policy horarios_tirar on public.horarios_livres for delete to authenticated
  using (especialista_id = public.meu_cliente_id() or public.sou_admin());

drop policy if exists encontros_ler on public.encontros;
create policy encontros_ler on public.encontros for select to authenticated
  using (cliente_id = public.meu_cliente_id() or especialista_id = public.meu_cliente_id() or public.sou_admin());

drop policy if exists grupos_ler on public.acompanhamento_grupos;
create policy grupos_ler on public.acompanhamento_grupos for select to authenticated
  using (public.sou_admin() or especialista_id = public.meu_cliente_id()
         or exists (select 1 from public.grupo_participantes g where g.grupo_id = acompanhamento_grupos.id and g.cliente_id = public.meu_cliente_id()));
drop policy if exists grupos_admin on public.acompanhamento_grupos;
create policy grupos_admin on public.acompanhamento_grupos for all to authenticated
  using (public.sou_admin()) with check (public.sou_admin());

drop policy if exists participantes_ler on public.grupo_participantes;
create policy participantes_ler on public.grupo_participantes for select to authenticated
  using (cliente_id = public.meu_cliente_id() or public.sou_admin());
drop policy if exists participantes_admin on public.grupo_participantes;
create policy participantes_admin on public.grupo_participantes for all to authenticated
  using (public.sou_admin()) with check (public.sou_admin());

grant select, insert, update, delete on public.especialistas to authenticated;
grant select, insert, delete on public.horarios_livres to authenticated;
grant select on public.encontros to authenticated;
grant select, insert, update, delete on public.acompanhamento_grupos, public.grupo_participantes to authenticated;

-- Fotos das especialistas: a administração envia para fotos/especialistas/...
drop policy if exists fotos_especialistas_admin_ver on storage.objects;
create policy fotos_especialistas_admin_ver on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'especialistas' and public.sou_admin());
drop policy if exists fotos_especialistas_admin_enviar on storage.objects;
create policy fotos_especialistas_admin_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'especialistas' and public.sou_admin());
drop policy if exists fotos_especialistas_admin_trocar on storage.objects;
create policy fotos_especialistas_admin_trocar on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'especialistas' and public.sou_admin());
drop policy if exists fotos_especialistas_admin_apagar on storage.objects;
create policy fotos_especialistas_admin_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'especialistas' and public.sou_admin());

-- Conferir
select slug, horas_credito, validade_meses from public.produtos where horas_credito is not null order by ordem;
