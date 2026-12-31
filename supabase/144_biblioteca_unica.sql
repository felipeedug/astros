-- =====================================================================
-- 144 · Biblioteca única: os textos guardados e os artigos publicados
-- (Felipe, 31/12/2026)
-- • Todo artigo publicado, na página de qualquer especialista, entra sozinho
--   na Biblioteca, como "Publicado". Rascunho de página não entra.
-- • Publicar pela Biblioteca põe o texto na página escolhida, com as mesmas
--   regras de Minha página (quem pode, aprovação, versão para todos).
-- • Um texto só: corrigir o título ou o texto na Biblioteca corrige o artigo,
--   e corrigir o artigo corrige a Biblioteca.
-- • Artigo apagado: o texto continua guardado na Biblioteca.
-- Nenhum artigo é mudado ao rodar. Quem tem acesso continua igual (Felipe e
-- Mara). Rode no SQL Editor, depois do 142, ANTES de publicar a página nova.
-- Pode rodar de novo.
-- =====================================================================

begin;

alter table public.biblioteca_itens add column if not exists texto_id uuid references public.textos_especialistas (id) on delete set null;
create unique index if not exists biblioteca_itens_texto on public.biblioteca_itens (texto_id) where texto_id is not null;

-- Nomes citados no texto (com inicial maiúscula): "Sol", "Áries", "Quadratura"…
create or replace function public.biblioteca_achar(p_texto text, p_nomes text[], p_maiusculas boolean default true)
returns text[] language sql immutable set search_path = public as $$
  with t as (select translate(p_texto, 'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç', 'AAAAEEIOOOUCaaaaeeiooouc') as x)
  select coalesce(array_agg(n order by o), '{}')
    from t, unnest(p_nomes) with ordinality u(n, o),
         lateral (select '\m' || translate(n, 'ÁÀÂÃÉÊÍÓÔÕÚÇáàâãéêíóôõúç', 'AAAAEEIOOOUCaaaaeeiooouc') || '\M' as r) b
   where case when p_maiusculas then t.x ~ b.r else t.x ~* b.r end;
$$;

-- O tema da Biblioteca a partir do título e do tema do artigo (dá para trocar em Editar)
create or replace function public.biblioteca_tema(p_titulo text, p_tema text)
returns text language sql immutable set search_path = public as $$
  select case
    when p_titulo ~ '^(Lua|Superlua)\M' or p_titulo ~ 'Lua (Nova|Cheia|Crescente|Minguante)' then 'Lua'
    when p_titulo ~ '^(Sol|Mercúrio|Vênus|Marte|Júpiter|Saturno|Urano|Netuno|Plutão)( direto| retrógrado)? em (Áries|Touro|Gêmeos|Câncer|Leão|Virgem|Libra|Escorpião|Sagitário|Capricórnio|Aquário|Peixes)' then 'Planetas nos signos'
    when p_titulo ~* '\mcasas? \d' then 'Casas'
    when p_titulo ~* '\msignos\M' then 'Signos'
    when p_titulo ~ '^(Mercúrio|Vênus|Marte|Júpiter|Saturno|Urano|Netuno|Plutão)\M' and p_tema is distinct from 'Relacionamentos' then 'Planetas'
    when p_tema = 'Relacionamentos' then 'Amor e família'
    when p_tema in ('Emoções', 'Metas e planos') then 'Autoconhecimento'
    when p_tema in ('História e cultura', 'Moda e festa') then 'Cultura e curiosidades'
    when p_tema = 'Ciclos do ano' then 'Datas e festas'
    when p_tema like 'Ano de 20%' then 'Previsões e técnicas'
    else coalesce(p_tema, '') end;
$$;
revoke execute on function public.biblioteca_achar(text, text[], boolean), public.biblioteca_tema(text, text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Artigo → Biblioteca
-- ---------------------------------------------------------------------
create or replace function public.biblioteca_seguir_artigo()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_item uuid := nullif(current_setting('ee.biblioteca_item', true), '')::uuid; -- publicado pela Biblioteca
  v_tudo text;
begin
  if tg_op = 'DELETE' then
    update public.biblioteca_itens set texto_id = null, situacao = case when situacao = 'usado' then 'guardado' else situacao end
     where texto_id = old.id;
    return old;
  end if;

  if tg_op = 'INSERT' and v_item is not null then
    update public.biblioteca_itens set texto_id = new.id where id = v_item and texto_id is null;
  end if;

  if new.publicado_em is not null and not exists (select 1 from public.biblioteca_itens where texto_id = new.id) then
    v_tudo := new.titulo || ' ' || new.texto;
    insert into public.biblioteca_itens (nome, tipo, tema, autoria, data, situacao, texto, origem, texto_id, criado_por, planetas, signos, casas, aspectos)
    values (new.titulo, 'publicacao', public.biblioteca_tema(new.titulo, new.tema),
      coalesce((select left(p.nome, 120) from public.perfis_publicos p where p.cliente_id = new.cliente_id), ''),
      (new.publicado_em at time zone 'America/Sao_Paulo')::date, 'usado', new.texto, 'artigo-' || new.id, new.id, null,
      public.biblioteca_achar(v_tudo, array['Sol','Lua','Mercúrio','Vênus','Marte','Júpiter','Saturno','Urano','Netuno','Plutão','Quíron','Lilith','Asteroides','Nodos Lunares','Ascendente','Roda da Fortuna']),
      public.biblioteca_achar(v_tudo, array['Áries','Touro','Gêmeos','Câncer','Leão','Virgem','Libra','Escorpião','Sagitário','Capricórnio','Aquário','Peixes']),
      (select coalesce(array_agg(n::text order by n), '{}') from generate_series(1, 12) n where v_tudo ~* ('\mcasa ' || n || '\M')),
      public.biblioteca_achar(v_tudo, array['Conjunção','Sextil','Quadratura','Trígono','Oposição','Quincúncio','Yod'], false))
    on conflict (origem) where origem is not null do update set texto_id = excluded.texto_id;
  end if;

  update public.biblioteca_itens b
     set nome = new.titulo, texto = new.texto,
         data = coalesce((new.publicado_em at time zone 'America/Sao_Paulo')::date, b.data),
         tema = case when b.tema = '' then public.biblioteca_tema(new.titulo, new.tema) else b.tema end,
         situacao = case when new.publicado_em is not null then 'usado' when b.situacao = 'usado' then 'pronto' else b.situacao end
   where b.texto_id = new.id
     and (b.nome, b.texto, b.data, b.tema, b.situacao) is distinct from
         (new.titulo, new.texto, coalesce((new.publicado_em at time zone 'America/Sao_Paulo')::date, b.data),
          case when b.tema = '' then public.biblioteca_tema(new.titulo, new.tema) else b.tema end,
          case when new.publicado_em is not null then 'usado' when b.situacao = 'usado' then 'pronto' else b.situacao end);
  return new;
end $$;
revoke execute on function public.biblioteca_seguir_artigo() from public, anon, authenticated;
drop trigger if exists biblioteca_seguir_artigo on public.textos_especialistas;
create trigger biblioteca_seguir_artigo after insert or update on public.textos_especialistas
  for each row execute function public.biblioteca_seguir_artigo();
drop trigger if exists biblioteca_soltar_artigo on public.textos_especialistas;
create trigger biblioteca_soltar_artigo before delete on public.textos_especialistas
  for each row execute function public.biblioteca_seguir_artigo();

-- ---------------------------------------------------------------------
-- Biblioteca → Artigo (só o título e o texto; quem pode é a regra de Minha página)
-- ---------------------------------------------------------------------
create or replace function public.biblioteca_corrigir_artigo()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_dona uuid;
begin
  if pg_trigger_depth() > 1 then return new; end if; -- a mudança já veio do artigo
  select cliente_id into v_dona from public.textos_especialistas where id = new.texto_id;
  perform public.dona_dos_textos(v_dona);
  if trim(new.texto) = '' then raise exception 'Este texto está no site e não pode ficar vazio.'; end if;
  if length(trim(new.nome)) > 160 then raise exception 'Este texto está no site: o título pode ter até 160 letras.'; end if;
  if length(trim(new.texto)) > 20000 then raise exception 'Este texto está no site: ele pode ter até 20.000 letras.'; end if;
  update public.textos_especialistas set titulo = trim(new.nome), texto = trim(new.texto), atualizado_em = now() where id = new.texto_id;
  return new;
end $$;
revoke execute on function public.biblioteca_corrigir_artigo() from public, anon, authenticated;
drop trigger if exists biblioteca_corrigir_artigo on public.biblioteca_itens;
create trigger biblioteca_corrigir_artigo after update on public.biblioteca_itens for each row
  when (new.texto_id is not null and old.texto_id is not distinct from new.texto_id
        and (trim(old.nome), trim(old.texto)) is distinct from (trim(new.nome), trim(new.texto)))
  execute function public.biblioteca_corrigir_artigo();

-- ---------------------------------------------------------------------
-- Publicar pela Biblioteca. p_dados: os mesmos de Minha página
-- ---------------------------------------------------------------------
create or replace function public.biblioteca_publicar(p_item uuid, p_cliente uuid, p_dados jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_item public.biblioteca_itens; v jsonb;
begin
  if not public.tenho_biblioteca() then raise exception 'Esta biblioteca é só para o Felipe e a Mara.'; end if;
  if p_cliente is null then raise exception 'Escolha a página.'; end if;
  select * into v_item from public.biblioteca_itens where id = p_item for update;
  if not found then raise exception 'Texto não encontrado.'; end if;
  if v_item.texto_id is not null then raise exception 'Este texto já está ligado a uma página. Recarregue a Biblioteca.'; end if;
  perform set_config('ee.biblioteca_item', p_item::text, true);
  v := public.guardar_texto_da_pagina(null, p_dados, true, p_cliente);
  perform set_config('ee.biblioteca_item', '', true);
  return v;
end $$;
revoke execute on function public.biblioteca_publicar(uuid, uuid, jsonb) from public, anon;
grant execute on function public.biblioteca_publicar(uuid, uuid, jsonb) to authenticated;

-- Onde a pessoa pode publicar e o que já está nas páginas
create or replace function public.biblioteca_ligacoes()
returns jsonb language sql stable security definer set search_path = public as $$
  select case when public.tenho_biblioteca() then jsonb_build_object(
    'paginas', (select coalesce(jsonb_agg(jsonb_build_object('cliente_id', e.cliente_id, 'endereco', e.endereco, 'nome', p.nome, 'no_ar', e.situacao = 'no_ar',
                         'minha', e.cliente_id is not distinct from public.meu_cliente_id(), 'direto', e.todos_direto) order by p.ordem, p.nome), '[]'::jsonb)
                  from public.paginas_especialistas e join public.perfis_publicos p on p.cliente_id = e.cliente_id
                 where e.situacao <> 'desligada' and (public.sou_admin() or e.cliente_id = public.meu_cliente_id())),
    'artigos', (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'cliente_id', t.cliente_id, 'endereco', e.endereco, 'nome', p.nome,
                         'no_ar', t.publicado_em is not null and e.situacao = 'no_ar',
                         'na_nova', t.publicado_em is not null and e.situacao = 'no_ar' and t.texto_dia is not null and (t.dia_aprovado or coalesce(t.dia_prazo > now(), false)),
                         'titulo_dia', t.titulo_dia, 'texto_dia', t.texto_dia, 'imagem_url', t.imagem_url, 'imagem_dia_url', t.imagem_dia_url)), '[]'::jsonb)
                  from public.biblioteca_itens b join public.textos_especialistas t on t.id = b.texto_id
                  join public.paginas_especialistas e on e.cliente_id = t.cliente_id
                  join public.perfis_publicos p on p.cliente_id = t.cliente_id)) end;
$$;
revoke execute on function public.biblioteca_ligacoes() from public, anon;
grant execute on function public.biblioteca_ligacoes() to authenticated;

-- ---------------------------------------------------------------------
-- Traz os artigos que já estão no ar (sem mudar nenhum deles)
-- ---------------------------------------------------------------------
update public.textos_especialistas set publicado_em = publicado_em where publicado_em is not null;

-- "Vênus em Escorpião" estava nos dois lugares: vale a do site, e a do livro fica arquivada
update public.biblioteca_itens b
   set situacao = 'arquivado', observacao = left(trim(b.observacao || E'\nEsta é a versão do livro. A que vale é a que está no site.'), 5000)
 where b.origem = 'coletanea-1344' and b.texto_id is null and b.situacao <> 'arquivado'
   and exists (select 1 from public.biblioteca_itens s join public.textos_especialistas t on t.id = s.texto_id
                where t.publicado_em is not null and t.titulo like 'Vênus em Escorpião%');

commit;

notify pgrst, 'reload schema';

-- Conferência: os dois primeiros números precisam ser iguais (39 em 31/12/2026), e o último, false
select (select count(*) from public.textos_especialistas where publicado_em is not null) as artigos_publicados,
       (select count(*) from public.biblioteca_itens where situacao = 'usado' and texto_id is not null) as publicados_na_biblioteca,
       has_function_privilege('anon', 'public.biblioteca_publicar(uuid, uuid, jsonb)', 'execute') as publico_pode_publicar;
