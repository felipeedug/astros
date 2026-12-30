-- 137 · Versão "Para todos" sempre no ar, com prazo para aprovar, e aprovação por um link (Felipe, 29/12/2026).
-- • Na página marcada (por enquanto, só a da Mara, que pediu: "eu confio em você"), a versão "Para todos" entra no ar
--   assim que a administração publica. A dona tem 7 dias para aprovar:
--   aprovou = continua. Pediu mudança = sai até ser ajustada. Não respondeu = sai sozinha depois do prazo (e volta se ela aprovar).
--   Nas páginas sem a marca, continua a regra do 121: só entra depois de aprovada.
-- • Um link próprio, sem login (aprovar.html?c=...), com um texto por vez e um botão "Aprovo".
--   Ele só serve para ler, aprovar ou comentar os textos "Para todos" da página dela.
-- • Os 34 artigos da Mara de novembro e dezembro entram no ar agora, com esse prazo.
-- Rode no SQL Editor (precisa do 133). Pode rodar de novo: o link e os prazos continuam os mesmos.

begin;

-- 1) Sempre no ar, com prazo ---------------------------------------------------------------
alter table public.paginas_especialistas add column if not exists todos_direto boolean not null default false;
alter table public.textos_especialistas  add column if not exists dia_prazo timestamptz; -- no ar até aqui, mesmo sem aprovação
update public.paginas_especialistas set todos_direto = true where endereco = 'mara';

-- Foi para aprovação: o prazo é de 7 dias (aparece no e-mail e na tela Aprovar). A administração pode mudar a data depois
create or replace function public.prazo_da_versao_para_todos()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and old.status = 'aprovar_roteiro' and old.roteiro is not distinct from new.roteiro then return new; end if;
  if exists (select 1 from public.textos_especialistas t join public.paginas_especialistas e on e.cliente_id = t.cliente_id
              where t.id = new.texto_pagina_id and e.todos_direto) then
    new.prazo_roteiro := (now() at time zone 'America/Sao_Paulo')::date + 7;
    new.observacao := 'É a versão sem termos técnicos do seu texto. Ela já está na sua página. Sem o seu ok até '
                      || to_char(new.prazo_roteiro, 'DD/MM') || ', sai do ar.';
  end if;
  return new;
end $$;
revoke execute on function public.prazo_da_versao_para_todos() from public, anon, authenticated;
drop trigger if exists prazo_da_versao_para_todos on public.videos_pedidos;
create trigger prazo_da_versao_para_todos before insert or update on public.videos_pedidos
  for each row when (new.texto_pagina_id is not null and new.status = 'aprovar_roteiro') execute function public.prazo_da_versao_para_todos();

-- A do 121, agora levando também o prazo para o artigo
create or replace function public.levar_aprovacao_para_o_texto()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'publicado' and trim(coalesce(new.roteiro, '')) = '' then raise exception 'O texto está vazio.'; end if;
  update public.textos_especialistas t
     set texto_dia = coalesce(nullif(trim(new.roteiro), ''), t.texto_dia),
         dia_aprovado = (new.status = 'publicado'), atualizado_em = now(),
         dia_prazo = (select (new.prazo_roteiro + 1)::timestamp at time zone 'America/Sao_Paulo'
                        from public.paginas_especialistas e
                       where e.cliente_id = t.cliente_id and e.todos_direto and new.status = 'aprovar_roteiro')
   where t.id = new.texto_pagina_id;
  return new;
end $$;
revoke execute on function public.levar_aprovacao_para_o_texto() from public, anon, authenticated;

-- O público vê a versão aprovada ou a que está dentro do prazo; Minha página mostra o prazo
do $prazo$
declare
  v_sql text := pg_get_functiondef('public.textos_da_pagina(text)'::regprocedure);
begin
  if v_sql not like '%dia_prazo%' then
    v_sql := replace(v_sql, 'case when t.dia_aprovado then', 'case when (t.dia_aprovado or t.dia_prazo > now()) then');
    if v_sql not like '%dia_prazo%' then raise exception 'A função textos_da_pagina está diferente do esperado: nada foi mudado.'; end if;
    execute v_sql;
  end if;
  v_sql := pg_get_functiondef('public.meus_textos_completos(uuid)'::regprocedure);
  if v_sql not like '%dia_prazo%' then
    execute replace(v_sql, $a$'dia_situacao', case$a$, $a$'dia_prazo', t.dia_prazo, 'dia_situacao', case$a$);
  end if;
end $prazo$;

-- 2) Aprovação por um link, sem login --------------------------------------------------------

create table if not exists public.links_de_aprovacao (
  codigo      uuid primary key default gen_random_uuid(),
  cliente_id  uuid not null unique references public.clientes (id) on delete cascade,
  vale_ate    timestamptz not null,
  criado_em   timestamptz not null default now()
);
alter table public.links_de_aprovacao enable row level security;
revoke all on public.links_de_aprovacao from anon, authenticated;

-- O que falta aprovar, do mais antigo para o mais novo. Link errado ou vencido devolve vazio (null).
create or replace function public.textos_do_link(p_codigo uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'nome', split_part(coalesce(c.nome, ''), ' ', 1),
    'textos', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'data', t.publicado_em, 'titulo', t.titulo_dia, 'texto', p.roteiro,
                        'titulo_original', t.titulo, 'original', t.texto) order by t.publicado_em, t.criado_em), '[]'::jsonb)
                 from public.videos_pedidos p join public.textos_especialistas t on t.id = p.texto_pagina_id
                where p.aprovador_roteiro_id = l.cliente_id and t.cliente_id = l.cliente_id
                  and p.status = 'aprovar_roteiro' and t.publicado_em is not null))
    from public.links_de_aprovacao l join public.clientes c on c.id = l.cliente_id
   where l.codigo = p_codigo and l.vale_ate > now();
$$;
revoke execute on function public.textos_do_link(uuid) from public;
grant execute on function public.textos_do_link(uuid) to anon, authenticated;

-- p_acao: 'aprovar' | 'mudar' (com comentário) | 'desfazer'
create or replace function public.responder_pelo_link(p_codigo uuid, p_id uuid, p_acao text, p_comentario text default null)
returns text language plpgsql security definer set search_path = public as $$
declare
  v_link public.links_de_aprovacao;
  v      public.videos_pedidos;
  v_novo text;
begin
  select * into v_link from public.links_de_aprovacao where codigo = p_codigo and vale_ate > now();
  if not found then raise exception 'Este link não vale mais. Peça outro ao Felipe.'; end if;
  select p.* into v from public.videos_pedidos p join public.textos_especialistas t on t.id = p.texto_pagina_id
   where p.id = p_id and p.aprovador_roteiro_id = v_link.cliente_id and t.cliente_id = v_link.cliente_id
     for update of p;
  if not found then raise exception 'Texto não encontrado.'; end if;
  v_novo := case p_acao when 'aprovar' then 'publicado' when 'mudar' then 'roteiro' when 'desfazer' then 'aprovar_roteiro' end;
  if v_novo is null then raise exception 'Ação inválida.'; end if;
  if p_acao = 'mudar' and trim(coalesce(p_comentario, '')) = '' then raise exception 'Escreva o que você quer mudar.'; end if;
  if p_acao <> 'desfazer' and v.status <> 'aprovar_roteiro' then return v.status; end if;            -- já respondido
  if p_acao = 'desfazer' and v.atualizado_em < now() - interval '1 day' then raise exception 'Para mudar este texto, fale com o Felipe.'; end if;

  -- O gatilho do 121 leva a resposta para o artigo: fica no ar o aprovado e o que está no prazo
  update public.videos_pedidos
     set status = v_novo, atualizado_em = now(),
         comentario_revisao = case when p_acao = 'mudar' then left(trim(p_comentario), 1000) else '' end
   where id = v.id;
  return v_novo;
end $$;
revoke execute on function public.responder_pelo_link(uuid, uuid, text, text) from public;
grant execute on function public.responder_pelo_link(uuid, uuid, text, text) to anon, authenticated;

-- 3) A Mara: o link dela e os 34 artigos ----------------------------------------------------
insert into public.links_de_aprovacao (cliente_id, vale_ate)
select cliente_id, timestamptz '2027-03-01 00:00-03' from public.paginas_especialistas where endereco = 'mara'
on conflict (cliente_id) do nothing;

-- Os que já estavam esperando entram no ar com 7 dias a partir de hoje
update public.videos_pedidos p
   set prazo_roteiro = (now() at time zone 'America/Sao_Paulo')::date + 7,
       observacao = 'É a versão sem termos técnicos do seu texto. Ela já está na sua página. Sem o seu ok até '
                    || to_char((now() at time zone 'America/Sao_Paulo')::date + 7, 'DD/MM') || ', sai do ar.'
  from public.textos_especialistas t join public.paginas_especialistas e on e.cliente_id = t.cliente_id
 where p.texto_pagina_id = t.id and e.endereco = 'mara' and p.status = 'aprovar_roteiro' and t.dia_prazo is null;

commit;

notify pgrst, 'reload schema';

-- Conferência: deve aparecer 34, a data do prazo e o link da Mara para copiar
select count(t.id) as para_todos_no_prazo, to_char(min(t.dia_prazo) at time zone 'America/Sao_Paulo' - interval '1 day', 'DD/MM/YYYY') as aprovar_ate,
       'https://entreestrelas.com/aprovar.html?c=' || l.codigo as link_da_mara
  from public.links_de_aprovacao l
  join public.paginas_especialistas e on e.cliente_id = l.cliente_id and e.endereco = 'mara'
  left join public.textos_especialistas t on t.cliente_id = l.cliente_id and t.dia_prazo > now()
 group by l.codigo;
