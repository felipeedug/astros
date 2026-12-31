-- =====================================================================
-- 142 — Biblioteca da Mara: fotos e filtros por planeta, signo, casa e aspecto
-- Só acrescenta colunas na tabela do 057. Quem tem acesso continua igual
-- (Felipe e Mara). Rode no SQL Editor ANTES de publicar a página nova.
-- Pode rodar de novo: não apaga nada.
-- =====================================================================
alter table public.biblioteca_itens
  add column if not exists planetas text[] not null default '{}',
  add column if not exists signos   text[] not null default '{}',
  add column if not exists casas    text[] not null default '{}',
  add column if not exists aspectos text[] not null default '{}',
  add column if not exists fotos    text[] not null default '{}',
  -- De onde veio (ex.: coletanea-4114): impede que o mesmo texto entre duas vezes
  add column if not exists origem   text;

create unique index if not exists biblioteca_itens_origem on public.biblioteca_itens (origem) where origem is not null;

alter table public.biblioteca_itens drop constraint if exists biblioteca_itens_limites_142;
alter table public.biblioteca_itens add constraint biblioteca_itens_limites_142 check (
  cardinality(planetas) <= 20 and cardinality(signos) <= 12 and cardinality(casas) <= 12
  and cardinality(aspectos) <= 10 and cardinality(fotos) <= 40
  and (origem is null or char_length(origem) between 1 and 80));

notify pgrst, 'reload schema';

-- Conferência: precisa dar 6 e false
select (select count(*) from information_schema.columns
         where table_schema = 'public' and table_name = 'biblioteca_itens'
           and column_name in ('planetas', 'signos', 'casas', 'aspectos', 'fotos', 'origem')) as colunas_novas,
       has_table_privilege('anon', 'public.biblioteca_itens', 'select') as publico_le_itens;
