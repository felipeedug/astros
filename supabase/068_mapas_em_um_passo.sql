-- =====================================================================
-- 068 · Mapa da Vida e Mapa do Ano em um passo para o cliente
--
--   1. "Não sei a hora": marca nos dados de nascimento (a hora fica 12:00
--      só para o cálculo; a leitura sai na versão enxuta, sem casas).
--   2. Mapa do Ano: cidade onde a pessoa passou cada aniversário.
--   3. Botão "Acessar" da Minha área leva ao caminho do cliente.
-- Pode rodar mais de uma vez sem problema.
-- =====================================================================

-- 1. Hora de nascimento desconhecida
alter table public.mapas_nascimento
  add column if not exists hora_desconhecida boolean not null default false;

-- 2. Cidade do aniversário (uma por pessoa e por ano)
create table if not exists public.locais_de_aniversario (
  id             uuid primary key default gen_random_uuid(),
  cliente_id     uuid not null references public.clientes (id) on delete cascade,
  ano            integer not null check (ano between 1900 and 2200),
  pais           text not null,
  regiao         text,
  cidade         text not null,
  latitude       double precision,
  longitude      double precision,
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now(),
  unique (cliente_id, ano)
);

drop trigger if exists locais_de_aniversario_atualizado_em on public.locais_de_aniversario;
create trigger locais_de_aniversario_atualizado_em
  before update on public.locais_de_aniversario
  for each row execute function public.tocar_atualizado_em();

alter table public.locais_de_aniversario enable row level security;

-- A pessoa lê, cadastra e troca a própria cidade; o admin vê e corrige todas.
drop policy if exists locais_aniversario_ler on public.locais_de_aniversario;
create policy locais_aniversario_ler on public.locais_de_aniversario for select to authenticated
  using (cliente_id = public.meu_cliente_id() or public.sou_admin());
drop policy if exists locais_aniversario_inserir on public.locais_de_aniversario;
create policy locais_aniversario_inserir on public.locais_de_aniversario for insert to authenticated
  with check (cliente_id = public.meu_cliente_id() or public.sou_admin());
drop policy if exists locais_aniversario_editar on public.locais_de_aniversario;
create policy locais_aniversario_editar on public.locais_de_aniversario for update to authenticated
  using (cliente_id = public.meu_cliente_id() or public.sou_admin())
  with check (cliente_id = public.meu_cliente_id() or public.sou_admin());

grant select, insert, update on public.locais_de_aniversario to authenticated;
grant all on public.locais_de_aniversario to service_role;

-- 3. "Acessar" da Minha área
update public.produtos set link_acesso = 'index.html?meu-mapa=1#mapa'
 where slug = 'mapa-da-vida';
-- Mapa do Ano: quem já tem acesso vê "Tudo pronto" e confirma a cidade do aniversário;
-- a leitura entra quando os textos do ano estiverem prontos.
update public.produtos set link_acesso = 'index.html?meu-mapa=1&modo=ano#mapa'
 where slug = 'mapa-do-ano';

-- Conferência
select slug, nome, status, ativo, link_acesso
  from public.produtos
 where slug in ('mapa-da-vida', 'mapa-do-ano', 'quem-voce-e', 'como-voce-ama', 'mapa-da-vida-resumido')
 order by slug;
