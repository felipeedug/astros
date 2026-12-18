-- =====================================================================
-- 105 · Página da Mara: identidade própria e "Receba uma mensagem minha"
-- • tema ........... a identidade da página (cores, letra, moldura da foto).
--                    O desenho fica no especialista.html; aqui, só o nome dele.
-- • apresentacao ... a linha acima do nome (vazio = o cargo do Quem somos)
-- • foto_capa ...... a foto grande da página (vazio = a foto do Quem somos)
-- • mensagens ...... links de vídeos do YouTube; a página sorteia um.
--                    A especialista ou a equipe incluem em Minha página.
-- • vitrine ........ livros e cursos vendidos fora daqui (Amazon, Hotmart)
-- • próxima palestra: vem sozinha da Agenda do Painel. Vale o próximo evento
--   com inscrições abertas em que o campo "Com quem" tem o nome da pessoa.
--   Quando ele passa, entra o seguinte. O link da live nunca sai por aqui.
-- Nada vai ao ar por aqui: a página continua "em preparação".
-- Rode no SQL Editor depois do 104. Pode rodar de novo.
-- =====================================================================

alter table public.paginas_especialistas add column if not exists tema text check (tema is null or tema ~ '^[a-z-]{2,30}$');
alter table public.paginas_especialistas add column if not exists apresentacao text check (apresentacao is null or length(apresentacao) <= 120);
alter table public.paginas_especialistas add column if not exists foto_capa text check (foto_capa is null or foto_capa ~ '^(https://|images/)');
alter table public.paginas_especialistas add column if not exists mensagens text[] not null default '{}';
alter table public.paginas_especialistas add column if not exists vitrine jsonb not null default '[]'::jsonb;   -- [{"titulo", "link", "texto"}]

-- Mara (rodar de novo não apaga o que já foi mudado)
update public.paginas_especialistas set
  tema = coalesce(tema, 'lenco'),
  apresentacao = coalesce(apresentacao, 'Educadora e astróloga há 39 anos'),
  foto_capa = coalesce(foto_capa, 'images/especialistas/mara.jpg'),
  mensagens = case when mensagens = '{}' then array['https://youtu.be/-XxBC4Un5FU'] else mensagens end,
  vitrine = case when vitrine = '[]'::jsonb then $j$[
    {"titulo": "Astrologia e o poder de comer sem culpa", "texto": "Alinhe seus sentimentos e não os coma.", "link": "https://www.amazon.com.br/Astrologia-Poder-Comer-sem-Culpa/dp/6525495490"},
    {"titulo": "Alfabetização Emocional 1", "texto": "As bases da Astrologia Humanista para ler o seu mapa e o de pessoas importantes para você.", "link": "https://hotmart.com/pt-br/marketplace/produtos/curso-de-astrologia-alfabetizacao-emocional-1/J93813464D"},
    {"titulo": "Alfabetização Emocional 2", "texto": "Para quem quer se profissionalizar em astrologia: videoaulas, tabelas e um bolsão de 9 horas comigo.", "link": "https://hotmart.com/pt-br/marketplace/produtos/curso-de-astrologia-alfabetizacao-emocional-2/O93283428O"}
  ]$j$::jsonb else vitrine end
 where endereco = 'mara';

-- "Com quem" na Agenda: a Reflexão de Natal e as Noites Santas são com a Mara
update public.eventos e set apresentadora = 'Mara Muniz'
  from public.produtos p
 where p.id = e.produto_id and p.slug in ('reflexao-de-natal', 'noites-santas')
   and coalesce(trim(e.apresentadora), '') = '';

-- Página pública (igual ao 104, com os campos novos)
create or replace function public.pagina_da_especialista(p_endereco text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
           'endereco', e.endereco, 'no_ar', e.situacao = 'no_ar', 'tema', e.tema,
           'nome', p.nome, 'cargo', coalesce(e.apresentacao, p.cargo), 'selo', p.selo, 'foto_url', coalesce(e.foto_capa, p.foto_url),
           'frase', p.frase, 'frase_autor', p.frase_autor, 'redes', p.redes,
           'chamada', e.chamada, 'sobre', coalesce(e.sobre, p.sobre), 'oferece', e.oferece, 'mensagens', to_jsonb(e.mensagens), 'vitrine', e.vitrine,
           'proximo', (select jsonb_build_object('titulo', v.titulo, 'inicio', v.inicio, 'slogan', pr.slogan,
                                                 'descricao', coalesce(pr.descricao, v.descricao), 'produto', pr.slug, 'preco_centavos', pr.preco_centavos)
                         from public.eventos v
                         left join public.produtos pr on pr.id = v.produto_id
                        where v.ativo and v.inscricoes_abertas and v.inicio > now()
                          and (v.produto_id is null or pr.ativo)
                          and position(public.nome_simples(p.nome) in public.nome_simples(v.apresentadora)) > 0
                        order by v.inicio limit 1),
           'atende_acompanhamento', exists (select 1 from public.especialistas s where s.cliente_id = e.cliente_id and s.atende))
    from public.paginas_especialistas e
    join public.perfis_publicos p on p.cliente_id = e.cliente_id
   where e.endereco = lower(trim(p_endereco))
     and (e.situacao = 'no_ar' or public.sou_admin()
          or (e.situacao = 'preparacao' and e.cliente_id = public.meu_cliente_id()));
$$;
revoke execute on function public.pagina_da_especialista(text) from public;
grant execute on function public.pagina_da_especialista(text) to anon, authenticated;

-- Minha página: vídeos de mensagem, livros e cursos
create or replace function public.meus_extras(p_cliente uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_id uuid := coalesce(p_cliente, public.meu_cliente_id());
begin
  if v_id is distinct from public.meu_cliente_id() and not public.sou_admin() then
    raise exception 'Você só pode abrir a sua página.';
  end if;
  return (select jsonb_build_object('mensagens', to_jsonb(mensagens), 'vitrine', vitrine)
            from public.paginas_especialistas where cliente_id = v_id and (situacao <> 'desligada' or public.sou_admin()));
end $$;
revoke execute on function public.meus_extras(uuid) from public, anon;
grant execute on function public.meus_extras(uuid) to authenticated;

create or replace function public.salvar_meus_extras(p_mensagens text[], p_vitrine jsonb, p_cliente uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_id       uuid := coalesce(p_cliente, public.meu_cliente_id());
  v_links    text[] := coalesce(p_mensagens, '{}');
  v_vitrine  jsonb := coalesce(p_vitrine, '[]'::jsonb);
begin
  if v_id is distinct from public.meu_cliente_id() and not public.sou_admin() then
    raise exception 'Você só pode mudar a sua página.';
  end if;
  if cardinality(v_links) > 200 then raise exception 'Coloque no máximo 200 vídeos.'; end if;
  if exists (select 1 from unnest(v_links) l where l is null or l !~ '^https://youtu\.be/[A-Za-z0-9_-]{11}$') then
    raise exception 'Confira os vídeos: cada linha precisa ser um link do YouTube.';
  end if;
  if jsonb_typeof(v_vitrine) <> 'array' then raise exception 'Confira os livros e cursos.'; end if;
  if jsonb_array_length(v_vitrine) > 20 then raise exception 'Coloque no máximo 20 livros e cursos.'; end if;
  if exists (select 1 from jsonb_array_elements(v_vitrine) o
              where length(trim(coalesce(o ->> 'titulo', ''))) not between 1 and 150
                 or coalesce(o ->> 'link', '') !~ '^https://[^\s]+$' or length(o ->> 'link') > 500
                 or length(coalesce(o ->> 'texto', '')) > 300) then
    raise exception 'Confira os livros e cursos: cada um precisa de título e de um link começando com https://';
  end if;
  update public.paginas_especialistas set mensagens = v_links, vitrine = v_vitrine, atualizado_em = now()
   where cliente_id = v_id and (situacao <> 'desligada' or public.sou_admin());
  if not found then raise exception 'Esta página não está ligada. Fale com a administração.'; end if;
end $$;
revoke execute on function public.salvar_meus_extras(text[], jsonb, uuid) from public, anon;
grant execute on function public.salvar_meus_extras(text[], jsonb, uuid) to authenticated;

notify pgrst, 'reload schema';

-- Conferir: 1 linha, com tema "lenco", 1 vídeo, 3 livros e cursos e a Reflexão de Natal como próxima palestra
select e.endereco, e.situacao, e.tema, cardinality(e.mensagens) as videos, jsonb_array_length(e.vitrine) as livros_e_cursos,
       (select v.titulo || ' · ' || to_char(v.inicio at time zone 'America/Sao_Paulo', 'DD/MM HH24:MI')
          from public.eventos v where v.ativo and v.inscricoes_abertas and v.inicio > now() and v.apresentadora = 'Mara Muniz'
         order by v.inicio limit 1) as proxima_palestra
  from public.paginas_especialistas e where e.endereco = 'mara';
