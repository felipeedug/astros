-- =====================================================================
-- 125 · Curtir (com emojis) e comentar os artigos das especialistas
-- • Curtir: qualquer pessoa, com um toque. Uma reação por pessoa em cada
--   artigo; dá para trocar ou tirar.
-- • Comentar: só quem entrou no site (como nos vídeos). A dona da página e a
--   administração podem apagar comentários dos artigos dela.
-- • Pontos (só para quem é membro): curtir 5, até 3 por mês; comentar 5, até
--   5 por mês. Para mudar: Table Editor, tabela pontos_regras.
-- Precisa do 092, do 111 e do 121. Pode rodar de novo.
-- =====================================================================
begin;

create table if not exists public.artigo_reacoes (
  id         uuid primary key default gen_random_uuid(),
  texto_id   uuid not null references public.textos_especialistas (id) on delete cascade,
  cliente_id uuid references public.clientes (id) on delete cascade,
  visitante  uuid,          -- quem não entrou no site: um código sorteado pelo navegador, sem dado pessoal
  emoji      text not null check (emoji in ('amei', 'parabens', 'pensei', 'gratidao')),
  criado_em  timestamptz not null default now(),
  check ((cliente_id is null) <> (visitante is null))
);
create unique index if not exists artigo_reacoes_cliente on public.artigo_reacoes (texto_id, cliente_id) where cliente_id is not null;
create unique index if not exists artigo_reacoes_visitante on public.artigo_reacoes (texto_id, visitante) where visitante is not null;
alter table public.artigo_reacoes enable row level security;
revoke all on public.artigo_reacoes from anon, authenticated;   -- só pelas funções abaixo

-- O artigo está publicado numa página que a pessoa pode ver?
create or replace function public.artigo_visivel(p_texto uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.textos_especialistas t
                   join public.paginas_especialistas e on e.cliente_id = t.cliente_id
                  where t.id = p_texto and t.publicado_em is not null
                    and (e.situacao = 'no_ar' or public.sou_admin()
                         or (e.situacao = 'preparacao' and e.cliente_id = public.meu_cliente_id())));
$$;
revoke execute on function public.artigo_visivel(uuid) from public, anon, authenticated;

-- Quantas curtidas de cada tipo, a minha, e quantos comentários, de cada artigo da página
create or replace function public.reacoes_dos_artigos(p_endereco text, p_visitante uuid default null)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', t.id,
           'total', (select coalesce(jsonb_object_agg(x.emoji, x.n), '{}'::jsonb)
                       from (select r.emoji, count(*) as n from public.artigo_reacoes r where r.texto_id = t.id group by r.emoji) x),
           'minha', (select r.emoji from public.artigo_reacoes r
                      where r.texto_id = t.id
                        and case when public.meu_cliente_id() is not null then r.cliente_id = public.meu_cliente_id()
                                 else r.visitante = p_visitante end),
           'comentarios', (select count(*) from public.comentarios c where c.gravacao = 'artigo-' || t.id and not c.apagado))), '[]'::jsonb)
    from public.textos_especialistas t
    join public.paginas_especialistas e on e.cliente_id = t.cliente_id
   where e.endereco = lower(trim(p_endereco)) and public.artigo_visivel(t.id);
$$;
revoke execute on function public.reacoes_dos_artigos(text, uuid) from public;
grant  execute on function public.reacoes_dos_artigos(text, uuid) to anon, authenticated;

-- Curtir, trocar ou tirar (p_emoji vazio)
create or replace function public.reagir_ao_artigo(p_texto uuid, p_emoji text, p_visitante uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_eu uuid := public.meu_cliente_id();
begin
  if not public.artigo_visivel(p_texto) then raise exception 'Artigo não encontrado.'; end if;
  if v_eu is null and p_visitante is null then raise exception 'Não foi possível curtir agora.'; end if;
  -- Curtiu antes de entrar no site: a curtida passa a ser a da conta, sem contar duas vezes
  if v_eu is not null and p_visitante is not null then
    delete from public.artigo_reacoes where texto_id = p_texto and visitante = p_visitante;
  end if;
  if p_emoji is null then
    delete from public.artigo_reacoes where texto_id = p_texto
       and case when v_eu is not null then cliente_id = v_eu else visitante = p_visitante end;
    return;
  end if;
  if p_emoji not in ('amei', 'parabens', 'pensei', 'gratidao') then raise exception 'Escolha um dos emojis.'; end if;
  if v_eu is not null then
    insert into public.artigo_reacoes (texto_id, cliente_id, emoji) values (p_texto, v_eu, p_emoji)
    on conflict (texto_id, cliente_id) where cliente_id is not null do update set emoji = excluded.emoji;
  else
    -- Freio contra abuso: até 200 curtidas de visitantes por hora em cada artigo
    if (select count(*) from public.artigo_reacoes where texto_id = p_texto and visitante is not null
           and visitante <> p_visitante and criado_em > now() - interval '1 hour') >= 200 then
      raise exception 'Muita gente curtindo agora. Tente de novo daqui a pouco.';
    end if;
    insert into public.artigo_reacoes (texto_id, visitante, emoji) values (p_texto, p_visitante, p_emoji)
    on conflict (texto_id, visitante) where visitante is not null do update set emoji = excluded.emoji;
  end if;
end $$;
revoke execute on function public.reagir_ao_artigo(uuid, text, uuid) from public;
grant  execute on function public.reagir_ao_artigo(uuid, text, uuid) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Comentários: os mesmos dos vídeos (tabela comentarios), com a chave artigo-<id>
-- ---------------------------------------------------------------------
create or replace function public.minha_pagina_tem_o_artigo(p_chave text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.textos_especialistas t
                  where 'artigo-' || t.id = p_chave and t.cliente_id = public.meu_cliente_id());
$$;
revoke execute on function public.minha_pagina_tem_o_artigo(text) from public, anon, authenticated;

create or replace function public.comentarios_com_foto(p_chave text)
returns table (id uuid, autor text, foto_url text, texto text, criado_em timestamptz, meu boolean, posso_apagar boolean)
language sql stable security definer set search_path = public as $$
  with partes as (
    select co.id, co.texto, co.criado_em, co.cliente_id,
           case when c.foto_publica then c.foto_url end as foto,
           regexp_split_to_array(trim(regexp_replace(coalesce(nullif(trim(c.nome), ''), split_part(c.email, '@', 1)), '\s+', ' ', 'g')), ' ') as p
      from public.comentarios co
      join public.clientes c on c.id = co.cliente_id
     where co.gravacao = p_chave and not co.apagado
  )
  select partes.id,
         initcap(lower(case when array_length(p, 1) > 1 then p[1] || ' ' || p[array_length(p, 1)] else p[1] end)),
         partes.foto, partes.texto, partes.criado_em,
         partes.cliente_id = public.meu_cliente_id(),
         partes.cliente_id = public.meu_cliente_id() or public.sou_admin() or public.minha_pagina_tem_o_artigo(p_chave)
    from partes
   order by partes.criado_em
   limit 500;
$$;

create or replace function public.apagar_comentario(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.comentarios set apagado = true
   where id = p_id and (cliente_id = public.meu_cliente_id() or public.sou_admin() or public.minha_pagina_tem_o_artigo(gravacao));
  if not found then raise exception 'Você não pode apagar este comentário.'; end if;
end $$;

-- Só dá para comentar artigo que existe e está publicado
create or replace function public.conferir_comentario_de_artigo()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.gravacao !~ '^artigo-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' or not public.artigo_visivel(substr(new.gravacao, 8)::uuid) then
    raise exception 'Artigo não encontrado.';
  end if;
  return new;
end $$;
revoke execute on function public.conferir_comentario_de_artigo() from public, anon, authenticated;
drop trigger if exists comentario_de_artigo on public.comentarios;
create trigger comentario_de_artigo before insert on public.comentarios
  for each row when (new.gravacao like 'artigo-%') execute function public.conferir_comentario_de_artigo();

-- ---------------------------------------------------------------------
-- Pontos
-- ---------------------------------------------------------------------
insert into public.pontos_regras (acao, pontos, limite_mes, descricao, ordem) values
  ('artigo_curtido',   5, 3, 'Curtiu um artigo na página de uma especialista', 42),
  ('artigo_comentado', 5, 5, 'Comentou um artigo na página de uma especialista', 43)
on conflict (acao) do nothing;

do $p$
declare
  v_sql  text := pg_get_functiondef('public.pontos_detalhe(uuid)'::regprocedure);
  v_novo text;
begin
  if position('artigo_curtido' in v_sql) > 0 then return; end if;
  v_novo := replace(v_sql, $a$co.gravacao !~ '^(hoje|video)-'$a$, $a$co.gravacao !~ '^(hoje|video|artigo)-'$a$);
  v_novo := replace(v_novo, $a$    select f.cliente_id, 'comentario', f.criado_em, 1 from public.feedback_mapa f$a$,
$a$    select ar.cliente_id, 'artigo_curtido', ar.criado_em, 1 from public.artigo_reacoes ar where ar.cliente_id is not null
    union all
    select co.cliente_id, 'artigo_comentado', min(co.criado_em), 1 from public.comentarios co
     where not co.apagado and co.gravacao like 'artigo-%' group by co.cliente_id, co.gravacao
    union all
    select f.cliente_id, 'comentario', f.criado_em, 1 from public.feedback_mapa f$a$);
  if position('artigo_curtido' in v_novo) = 0 or position('video|artigo' in v_novo) = 0 then raise exception 'A conta dos pontos está diferente do esperado (111). Fale com o Claude.'; end if;
  execute v_novo;
end $p$;

commit;

notify pgrst, 'reload schema';

-- Conferência: deve aparecer "true"
select pg_get_functiondef('public.pontos_detalhe(uuid)'::regprocedure) like '%artigo_curtido%'
       and to_regprocedure('public.reagir_ao_artigo(uuid, text, uuid)') is not null as curtir_pronto;
