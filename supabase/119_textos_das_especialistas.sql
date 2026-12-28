-- =====================================================================
-- 119 · Textos das especialistas ("Meus textos")
-- • A especialista escreve, publica, corrige e apaga os próprios textos em
--   Minha página. A administração faz o mesmo na página de outra pessoa.
-- • O público lê na página dela (ex.: entreestrelas.com/mara). Rascunho só
--   aparece para ela e para a administração.
-- • Não muda nenhuma função que já existe.
-- Rode no SQL Editor (precisa do 104). Pode rodar de novo.
-- =====================================================================

begin;

create table if not exists public.textos_especialistas (
  id             uuid primary key default gen_random_uuid(),
  cliente_id     uuid not null references public.paginas_especialistas (cliente_id) on delete cascade,
  titulo         text not null check (length(trim(titulo)) between 1 and 160),
  texto          text not null check (length(trim(texto)) between 1 and 20000),
  publicado_em   timestamptz,              -- vazio = rascunho
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
create index if not exists textos_especialistas_ordem on public.textos_especialistas (cliente_id, publicado_em desc);

-- Ninguém usa a tabela direto: só as funções abaixo
alter table public.textos_especialistas enable row level security;
revoke all on public.textos_especialistas from anon, authenticated;

-- De quem é a página que esta pessoa pode mexer (uso interno)
create or replace function public.dona_dos_textos(p_cliente uuid)
returns uuid language plpgsql stable security definer set search_path = public as $$
declare v_id uuid := coalesce(p_cliente, public.meu_cliente_id());
begin
  if v_id is null or (v_id is distinct from public.meu_cliente_id() and not public.sou_admin()) then
    raise exception 'Você só pode mexer nos seus textos.';
  end if;
  if not exists (select 1 from public.paginas_especialistas
                  where cliente_id = v_id and (situacao <> 'desligada' or public.sou_admin())) then
    raise exception 'Esta página não está ligada. Fale com a administração.';
  end if;
  return v_id;
end $$;
revoke execute on function public.dona_dos_textos(uuid) from public, anon, authenticated;

-- Público: os textos publicados de uma página, do mais novo para o mais antigo
create or replace function public.textos_da_especialista(p_endereco text)
returns table (id uuid, titulo text, texto text, publicado_em timestamptz)
language sql stable security definer set search_path = public as $$
  select t.id, t.titulo, t.texto, t.publicado_em
    from public.textos_especialistas t
    join public.paginas_especialistas e on e.cliente_id = t.cliente_id
   where e.endereco = lower(trim(p_endereco))
     and t.publicado_em is not null
     and (e.situacao = 'no_ar' or public.sou_admin()
          or (e.situacao = 'preparacao' and e.cliente_id = public.meu_cliente_id()))
   order by t.publicado_em desc
   limit 200;
$$;
revoke execute on function public.textos_da_especialista(text) from public;
grant execute on function public.textos_da_especialista(text) to anon, authenticated;

-- Minha página: todos os meus, rascunhos primeiro
create or replace function public.meus_textos(p_cliente uuid default null)
returns table (id uuid, titulo text, texto text, publicado_em timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare v_id uuid := public.dona_dos_textos(p_cliente);
begin
  return query select t.id, t.titulo, t.texto, t.publicado_em
    from public.textos_especialistas t where t.cliente_id = v_id
   order by t.publicado_em desc nulls first, t.criado_em desc;
end $$;
revoke execute on function public.meus_textos(uuid) from public, anon;
grant execute on function public.meus_textos(uuid) to authenticated;

-- Sem p_id: texto novo. Corrigir um texto publicado não muda a data dele.
create or replace function public.salvar_meu_texto(p_id uuid, p_titulo text, p_texto text, p_publicar boolean, p_cliente uuid default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_dona   uuid := public.dona_dos_textos(p_cliente);
  v_titulo text := trim(coalesce(p_titulo, ''));
  v_texto  text := trim(coalesce(p_texto, ''));
  v_id     uuid;
begin
  if v_titulo = '' then raise exception 'Dê um título ao texto.'; end if;
  if v_texto = '' then raise exception 'Escreva o texto antes de salvar.'; end if;
  if length(v_titulo) > 160 then raise exception 'O título pode ter até 160 letras.'; end if;
  if length(v_texto) > 20000 then raise exception 'O texto pode ter até 20.000 letras.'; end if;
  if p_id is null then
    insert into public.textos_especialistas (cliente_id, titulo, texto, publicado_em)
    values (v_dona, v_titulo, v_texto, case when p_publicar then now() end) returning id into v_id;
  else
    update public.textos_especialistas t
       set titulo = v_titulo, texto = v_texto, atualizado_em = now(),
           publicado_em = case when p_publicar then coalesce(t.publicado_em, now()) end
     where t.id = p_id and t.cliente_id = v_dona returning t.id into v_id;
    if v_id is null then raise exception 'Texto não encontrado.'; end if;
  end if;
  return v_id;
end $$;
revoke execute on function public.salvar_meu_texto(uuid, text, text, boolean, uuid) from public, anon;
grant execute on function public.salvar_meu_texto(uuid, text, text, boolean, uuid) to authenticated;

create or replace function public.apagar_meu_texto(p_id uuid, p_cliente uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_dona uuid := public.dona_dos_textos(p_cliente);
begin
  delete from public.textos_especialistas t where t.id = p_id and t.cliente_id = v_dona;
  if not found then raise exception 'Texto não encontrado.'; end if;
end $$;
revoke execute on function public.apagar_meu_texto(uuid, uuid) from public, anon;
grant execute on function public.apagar_meu_texto(uuid, uuid) to authenticated;

commit;

notify pgrst, 'reload schema';

-- Conferência: deve aparecer "true"
select to_regclass('public.textos_especialistas') is not null as textos_prontos;
