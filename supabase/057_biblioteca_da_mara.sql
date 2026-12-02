-- =====================================================================
-- 057 — Biblioteca da Mara (página biblioteca.html)
-- Guarda textos, links e arquivos por nome, tipo, tema, data e situação.
-- • Só entra quem está na lista biblioteca_acessos (Felipe e Mara).
--   Ser admin ou parceira NÃO dá acesso. A lista só muda aqui no SQL Editor.
-- • Arquivos ficam numa pasta privada (bucket "biblioteca").
-- • Não dá para apagar itens pela página, só arquivar.
-- Se não achar exatamente um Felipe e uma Mara, os dois já com login, para sem
-- criar nada. Rode no SQL Editor. Pode rodar de novo: não apaga nada.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Quem tem acesso (pelo login, não pelo cadastro)
-- ---------------------------------------------------------------------
create table if not exists public.biblioteca_acessos (
  user_id   uuid primary key references auth.users (id) on delete cascade,
  nome      text not null default '',
  criado_em timestamptz not null default now()
);
alter table public.biblioteca_acessos enable row level security;
revoke all on public.biblioteca_acessos from public, anon, authenticated;

create or replace function public.tenho_biblioteca()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.biblioteca_acessos a where a.user_id = auth.uid());
$$;
revoke execute on function public.tenho_biblioteca() from public, anon;
grant  execute on function public.tenho_biblioteca() to authenticated;

do $acesso$
declare
  n_felipe int; u_felipe uuid; nome_felipe text;
  n_mara   int; u_mara   uuid; nome_mara   text;
begin
  select count(*), (array_agg(user_id))[1], max(nome) into n_felipe, u_felipe, nome_felipe
    from public.clientes where papel::text = 'admin' and nome ilike 'felipe%';
  select count(*), (array_agg(user_id))[1], max(nome) into n_mara, u_mara, nome_mara
    from public.clientes where (papel::text = 'admin' or parceiro) and nome ilike 'mara%';
  if n_felipe <> 1 or u_felipe is null then
    raise exception 'Felipe: achei % cadastro(s) de admin, ou falta o login. Nada foi criado.', n_felipe;
  end if;
  if n_mara <> 1 or u_mara is null then
    raise exception 'Mara: achei % cadastro(s) na equipe, ou falta o primeiro login dela no site. Nada foi criado.', n_mara;
  end if;
  insert into public.biblioteca_acessos (user_id, nome)
  values (u_felipe, nome_felipe), (u_mara, nome_mara)
  on conflict (user_id) do nothing;
end $acesso$;

-- ---------------------------------------------------------------------
-- Itens
-- ---------------------------------------------------------------------
create table if not exists public.biblioteca_itens (
  id              uuid primary key default gen_random_uuid(),
  nome            text not null check (char_length(trim(nome)) between 1 and 200),
  tipo            text not null check (tipo in ('vivencia', 'analise', 'cartao', 'publicacao', 'aula', 'livro', 'exercicio', 'outro')),
  tema            text not null default '' check (char_length(tema) <= 120),
  autoria         text not null default 'Mara Muniz' check (char_length(autoria) <= 120),
  data            date,
  situacao        text not null default 'guardado' check (situacao in ('guardado', 'revisar', 'pronto', 'usado', 'arquivado')),
  link            text not null default '' check (link = '' or (char_length(link) <= 1000 and link ~* '^https?://')),
  texto           text not null default '' check (char_length(texto) <= 200000),
  observacao      text not null default '' check (char_length(observacao) <= 5000),
  arquivo_caminho text check (arquivo_caminho is null or arquivo_caminho ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\.[a-z0-9]{2,5}$'),
  arquivo_nome    text not null default '' check (char_length(arquivo_nome) <= 255),
  criado_por      uuid default auth.uid() references auth.users (id) on delete set null,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now()
);
create index if not exists biblioteca_itens_por_criacao on public.biblioteca_itens (criado_em desc, id);

create or replace function public.biblioteca_tocar()
returns trigger language plpgsql set search_path = public as $$
begin
  new.criado_por := old.criado_por;
  new.criado_em := old.criado_em;
  new.atualizado_em := clock_timestamp();
  return new;
end $$;
drop trigger if exists biblioteca_tocar on public.biblioteca_itens;
create trigger biblioteca_tocar before update on public.biblioteca_itens
  for each row execute function public.biblioteca_tocar();

alter table public.biblioteca_itens enable row level security;
revoke all on public.biblioteca_itens from public, anon, authenticated;
grant select, insert, update on public.biblioteca_itens to authenticated; -- sem delete

drop policy if exists biblioteca_ler on public.biblioteca_itens;
create policy biblioteca_ler on public.biblioteca_itens for select to authenticated
  using (public.tenho_biblioteca());
drop policy if exists biblioteca_criar on public.biblioteca_itens;
create policy biblioteca_criar on public.biblioteca_itens for insert to authenticated
  with check (public.tenho_biblioteca() and criado_por = auth.uid());
drop policy if exists biblioteca_editar on public.biblioteca_itens;
create policy biblioteca_editar on public.biblioteca_itens for update to authenticated
  using (public.tenho_biblioteca()) with check (public.tenho_biblioteca());

-- ---------------------------------------------------------------------
-- Arquivos (pasta privada, até 25 MB cada)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('biblioteca', 'biblioteca', false, 26214400, array[
  'application/pdf', 'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'text/plain', 'image/jpeg', 'image/png', 'image/webp', 'audio/mpeg', 'audio/mp4', 'audio/ogg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists biblioteca_arquivos_ler on storage.objects;
create policy biblioteca_arquivos_ler on storage.objects for select to authenticated
  using (bucket_id = 'biblioteca' and public.tenho_biblioteca());
drop policy if exists biblioteca_arquivos_enviar on storage.objects;
create policy biblioteca_arquivos_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'biblioteca' and public.tenho_biblioteca());
-- Só para tirar o arquivo antigo depois de trocar por um novo
drop policy if exists biblioteca_arquivos_apagar on storage.objects;
create policy biblioteca_arquivos_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'biblioteca' and public.tenho_biblioteca());

notify pgrst, 'reload schema';

-- Conferência: 2 linhas (Felipe e Mara), e as três colunas finais precisam dar "false"
select a.nome as quem_tem_acesso,
       has_table_privilege('anon', 'public.biblioteca_itens', 'select')            as publico_le_itens,
       has_table_privilege('authenticated', 'public.biblioteca_acessos', 'insert') as logado_muda_a_lista,
       (select b.public from storage.buckets b where b.id = 'biblioteca')          as arquivos_publicos
  from public.biblioteca_acessos a
 order by a.nome;
