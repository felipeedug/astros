-- =====================================================================
-- 104 · Páginas das especialistas (etapa 1: perfil e página modelo)
-- • paginas_especialistas: quem tem página própria, em que endereço
--   (especialista.html?e=mara) e o texto que só aparece lá. Só a
--   administração liga e desliga, no Painel → Editar cadastro.
--   Não depende do papel, de ser parceira nem de atender acompanhamento.
-- • Nome, cargo, foto, frase e redes continuam em perfis_publicos (087):
--   são os mesmos do Quem somos. A especialista pode trocar a foto e as
--   redes dela; nome, cargo e selo só a administração muda.
-- • Mara, Jussara, Gabriela e Ana Lia já entram "em preparação": elas e a
--   administração veem a página, o público ainda não.
-- Rode no SQL Editor (precisa do 085 ao 090). Pode rodar de novo.
-- =====================================================================

create table if not exists public.paginas_especialistas (
  cliente_id     uuid primary key references public.perfis_publicos (cliente_id) on delete cascade,
  endereco       text not null unique check (endereco ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(endereco) between 2 and 40),
  situacao       text not null default 'preparacao' check (situacao in ('desligada', 'preparacao', 'no_ar')),
  chamada        text check (chamada is null or length(chamada) <= 200),   -- frase curta no alto da página
  sobre          text check (sobre is null or length(sobre) <= 6000),      -- vazio = usa a bio do Quem somos
  oferece        text check (oferece is null or length(oferece) <= 6000),  -- o que ela oferece
  criado_em      timestamptz not null default now(),
  atualizado_em  timestamptz not null default now()
);
alter table public.paginas_especialistas enable row level security;
-- A especialista e o público usam só as funções abaixo; a tabela direto é da administração
drop policy if exists paginas_especialistas_admin on public.paginas_especialistas;
create policy paginas_especialistas_admin on public.paginas_especialistas for all to authenticated
  using (public.sou_admin()) with check (public.sou_admin());
grant select, insert, update, delete on public.paginas_especialistas to authenticated;

-- As quatro primeiras, em preparação (rodar de novo não muda o que já existe)
insert into public.paginas_especialistas (cliente_id, endereco)
select p.cliente_id, v.endereco
  from (values ('Mara Muniz', 'mara'), ('Jussara Macedo', 'jussara'), ('Gabriela Soares Muniz', 'gabriela'), ('Ana Lia Vandoni', 'ana-lia')) as v(nome, endereco)
  join public.perfis_publicos p on p.nome = v.nome
on conflict do nothing;

-- ---------------------------------------------------------------------
-- Site público
-- ---------------------------------------------------------------------
-- Cartões "Nossas especialistas" do Quem somos: só quem está no ar
create or replace function public.paginas_das_especialistas()
returns table (endereco text, nome text, cargo text, foto_url text)
language sql stable security definer set search_path = public as $$
  select e.endereco, p.nome, p.cargo, p.foto_url
    from public.paginas_especialistas e
    join public.perfis_publicos p on p.cliente_id = e.cliente_id
   where e.situacao = 'no_ar'
   order by p.ordem, public.nome_simples(p.nome);
$$;
revoke execute on function public.paginas_das_especialistas() from public;
grant execute on function public.paginas_das_especialistas() to anon, authenticated;

-- Uma página. Fora do ar, só a dona e a administração veem (prévia).
-- Não devolve e-mail, telefone nem o código do cadastro.
create or replace function public.pagina_da_especialista(p_endereco text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
           'endereco', e.endereco, 'no_ar', e.situacao = 'no_ar',
           'nome', p.nome, 'cargo', p.cargo, 'selo', p.selo, 'foto_url', p.foto_url,
           'frase', p.frase, 'frase_autor', p.frase_autor, 'redes', p.redes,
           'chamada', e.chamada, 'sobre', coalesce(e.sobre, p.sobre), 'oferece', e.oferece,
           'atende_acompanhamento', exists (select 1 from public.especialistas s where s.cliente_id = e.cliente_id and s.atende))
    from public.paginas_especialistas e
    join public.perfis_publicos p on p.cliente_id = e.cliente_id
   where e.endereco = lower(trim(p_endereco))
     and (e.situacao = 'no_ar' or public.sou_admin()
          or (e.situacao = 'preparacao' and e.cliente_id = public.meu_cliente_id()));
$$;
revoke execute on function public.pagina_da_especialista(text) from public;
grant execute on function public.pagina_da_especialista(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Minha página (área da equipe)
-- ---------------------------------------------------------------------
-- Tem página ligada? (para o menu Equipe e para o envio de fotos)
create or replace function public.tenho_pagina()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.paginas_especialistas
                  where cliente_id = public.meu_cliente_id() and situacao <> 'desligada');
$$;
revoke execute on function public.tenho_pagina() from public, anon;
grant execute on function public.tenho_pagina() to authenticated;

-- Sem p_cliente: a minha. Com p_cliente: a de outra pessoa (só a administração).
-- Devolve vazio para quem não tem página.
create or replace function public.minha_pagina(p_cliente uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_id uuid := coalesce(p_cliente, public.meu_cliente_id());
begin
  if v_id is distinct from public.meu_cliente_id() and not public.sou_admin() then
    raise exception 'Você só pode abrir a sua página.';
  end if;
  return (
    select jsonb_build_object(
             'cliente_id', e.cliente_id, 'endereco', e.endereco, 'situacao', e.situacao,
             'nome', p.nome, 'cargo', p.cargo, 'foto_url', p.foto_url, 'redes', p.redes,
             'frase', p.frase, 'bio_quem_somos', p.sobre,
             'chamada', e.chamada, 'sobre', e.sobre, 'oferece', e.oferece)
      from public.paginas_especialistas e
      join public.perfis_publicos p on p.cliente_id = e.cliente_id
     where e.cliente_id = v_id and (e.situacao <> 'desligada' or public.sou_admin()));
end $$;
revoke execute on function public.minha_pagina(uuid) from public, anon;
grant execute on function public.minha_pagina(uuid) to authenticated;

-- p_dados: chamada, sobre, oferece, redes [{url, texto}], foto_url
create or replace function public.salvar_minha_pagina(p_dados jsonb, p_cliente uuid default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_id    uuid := coalesce(p_cliente, public.meu_cliente_id());
  v_redes jsonb := coalesce(p_dados -> 'redes', '[]'::jsonb);
  v_foto  text := nullif(trim(coalesce(p_dados ->> 'foto_url', '')), '');
begin
  if v_id is distinct from public.meu_cliente_id() and not public.sou_admin() then
    raise exception 'Você só pode mudar a sua página.';
  end if;
  if not exists (select 1 from public.paginas_especialistas
                  where cliente_id = v_id and (situacao <> 'desligada' or public.sou_admin())) then
    raise exception 'Esta página não está ligada. Fale com a administração.';
  end if;
  if length(coalesce(p_dados ->> 'chamada', '')) > 200 then raise exception 'A frase curta pode ter até 200 letras.'; end if;
  if length(coalesce(p_dados ->> 'sobre', '')) > 6000 or length(coalesce(p_dados ->> 'oferece', '')) > 6000 then
    raise exception 'Cada texto pode ter até 6.000 letras.';
  end if;
  if jsonb_typeof(v_redes) <> 'array' or jsonb_array_length(v_redes) > 10 then
    raise exception 'Coloque no máximo 10 redes.';
  end if;
  if exists (select 1 from jsonb_array_elements(v_redes) r
              where coalesce(r ->> 'url', '') !~ '^https://[^\s]+$' or length(r ->> 'url') > 300 or length(coalesce(r ->> 'texto', '')) > 80) then
    raise exception 'Confira as redes: cada link precisa começar com https://';
  end if;
  -- Foto: só as enviadas por aqui (pasta da própria página)
  if v_foto is not null and v_foto !~ ('^https://[a-z0-9.-]+/storage/v1/object/public/fotos/paginas/' || v_id::text || '/[A-Za-z0-9._-]+$') then
    raise exception 'Envie a foto pelo botão da página.';
  end if;

  update public.paginas_especialistas set
    chamada = nullif(trim(coalesce(p_dados ->> 'chamada', '')), ''),
    sobre   = nullif(trim(coalesce(p_dados ->> 'sobre', '')), ''),
    oferece = nullif(trim(coalesce(p_dados ->> 'oferece', '')), ''),
    atualizado_em = now()
   where cliente_id = v_id;
  update public.perfis_publicos set
    redes = v_redes, foto_url = coalesce(v_foto, foto_url), atualizado_em = now()
   where cliente_id = v_id;
  perform public.copiar_perfil_para_especialista(v_id);
end $$;
revoke execute on function public.salvar_minha_pagina(jsonb, uuid) from public, anon;
grant execute on function public.salvar_minha_pagina(jsonb, uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Painel: ligar, desligar e escolher o endereço
-- ---------------------------------------------------------------------
create or replace function public.adm_definir_pagina(p_cliente uuid, p_situacao text, p_endereco text)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_endereco text := lower(trim(coalesce(p_endereco, '')));
  v_perfil   public.perfis_publicos;
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  if p_situacao not in ('desligada', 'preparacao', 'no_ar') then raise exception 'Situação desconhecida.'; end if;
  -- Desligar guarda os textos: se ligar de novo, tudo volta
  if p_situacao = 'desligada' then
    update public.paginas_especialistas set situacao = 'desligada', atualizado_em = now() where cliente_id = p_cliente;
    return;
  end if;
  if v_endereco !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or length(v_endereco) not between 2 and 40 then
    raise exception 'O endereço da página só pode ter letras sem acento, números e hífen (ex.: ana-lia).';
  end if;
  if exists (select 1 from public.paginas_especialistas where endereco = v_endereco and cliente_id <> p_cliente) then
    raise exception 'O endereço "%" já é de outra página.', v_endereco;
  end if;
  select * into v_perfil from public.perfis_publicos where cliente_id = p_cliente;
  if v_perfil.cliente_id is null then raise exception 'Preencha antes o perfil público da pessoa.'; end if;
  if p_situacao = 'no_ar' and (v_perfil.foto_url is null or v_perfil.sobre is null) then
    raise exception 'Para ir ao ar, o perfil público precisa de foto e bio.';
  end if;
  insert into public.paginas_especialistas (cliente_id, endereco, situacao)
  values (p_cliente, v_endereco, p_situacao)
  on conflict (cliente_id) do update set endereco = excluded.endereco, situacao = excluded.situacao, atualizado_em = now();
end $$;
revoke execute on function public.adm_definir_pagina(uuid, text, text) from public, anon;
grant execute on function public.adm_definir_pagina(uuid, text, text) to authenticated;

-- ---------------------------------------------------------------------
-- Fotos das páginas: fotos/paginas/<cadastro>/...
-- ---------------------------------------------------------------------
drop policy if exists fotos_paginas_ver on storage.objects;
create policy fotos_paginas_ver on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'paginas'
         and (public.sou_admin() or ((storage.foldername(name))[2] = public.meu_cliente_id()::text and public.tenho_pagina())));
drop policy if exists fotos_paginas_enviar on storage.objects;
create policy fotos_paginas_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'paginas'
         and (public.sou_admin() or ((storage.foldername(name))[2] = public.meu_cliente_id()::text and public.tenho_pagina())));

-- Conferir: devem aparecer 4 linhas, todas "preparacao"
select p.nome, e.endereco, e.situacao from public.paginas_especialistas e join public.perfis_publicos p using (cliente_id) order by p.nome;
