-- =====================================================================
-- 087 · Perfil público de cada pessoa: alimenta o Quem somos e a agenda
-- • perfis_publicos: um perfil por cadastro (nome, cargo, selo, foto, bio,
--   frase, redes). É a fonte única: o Quem somos (index.html) e a lista de
--   especialistas das Horas de Acompanhamento leem daqui.
-- • No Painel, em Editar cadastro, quem é Parceira (tipo parceira) ou
--   Especialista precisa ter foto, bio e frase. "Aparece no Quem somos"
--   decide se a pessoa entra no Quem somos (Felipe e Leonardo ficam por aqui).
-- • Copia os 7 perfis que hoje estão escritos no index.html (só na primeira
--   vez: rodar de novo não apaga o que foi mudado pelo Painel).
-- • Bio: parágrafos separados por linha em branco; *itálico* e [texto](https://link).
-- Rode no SQL Editor depois do 086. Pode rodar de novo.
-- =====================================================================

create table if not exists public.perfis_publicos (
  cliente_id     uuid primary key references public.clientes (id) on delete cascade,
  nome           text not null check (length(trim(nome)) between 2 and 80),
  cargo          text check (cargo is null or length(cargo) <= 120),   -- linha embaixo do nome (ex.: Socióloga, Psicanalista e Professora)
  selo           text check (selo is null or length(selo) <= 120),     -- ex.: Parceira e Fundadora do Entre Estrelas (no topo do Quem somos)
  foto_url       text,
  sobre          text check (sobre is null or length(sobre) <= 3000),
  frase          text check (frase is null or length(frase) <= 500),
  frase_autor    text check (frase_autor is null or length(frase_autor) <= 80),
  redes          jsonb not null default '[]'::jsonb,                    -- [{"url": "https://...", "texto": "@perfil"}]
  no_quem_somos  boolean not null default true,
  ordem          integer not null default 100,
  atualizado_em  timestamptz not null default now()
);
alter table public.perfis_publicos enable row level security;
drop policy if exists perfis_publicos_admin on public.perfis_publicos;
create policy perfis_publicos_admin on public.perfis_publicos for all to authenticated
  using (public.sou_admin()) with check (public.sou_admin());
grant select, insert, update, delete on public.perfis_publicos to authenticated;

-- Os perfis que estavam escritos no Quem somos, ligados ao cadastro pelo nome (veja o 086)
insert into public.perfis_publicos (cliente_id, nome, cargo, selo, foto_url, sobre, frase, frase_autor, redes, ordem)
select public.cliente_do_perfil(v.nome), v.nome, v.cargo, v.selo, v.foto, v.sobre, v.frase, v.autor, v.redes, v.ordem
  from (values
  ($t$Felipe Gonçalves$t$, $t$Fundador do Entre Estrelas$t$, null, $t$https://entreestrelas.com/fonts/Participante-Felipe.jpeg$t$, $t$Cientista da Computação desde 2006, com pós-graduação em Marketing e Finanças. Atuou em grandes empresas de tecnologia, como IBM e Microsoft, e ajudou organizações como Globo, Petrobras e a Bolsa de Valores a se transformarem digitalmente.

Já fez diversos treinamentos voltados para o autoconhecimento, como PNL Master e Psicologia Analítica. Atuou como coach de autoconhecimento e faz atendimentos desde o início dos estudos em astrologia, dado a facilidade com o tema, teve seus primeiros clientes ainda durante a formação. De lá pra cá, já somam mais de 500 atendimentos.

Criou o Entre Estrelas para unir o céu e a tecnologia em uma comunidade acessível e acolhedora.$t$, $t$Assim como os reis magos se guiaram pelas estrelas até Jesus, que essas mesmas estrelas possam iluminar o seu caminho.$t$, null, $t$[{"url": "https://www.instagram.com/felipedoentreestrelas/", "texto": "@felipedoentreestrelas"}, {"url": "https://www.linkedin.com/in/felipeeg/", "texto": "felipeeg"}, {"url": "https://www.tiktok.com/@felipe.eduardo985", "texto": "@felipe.eduardo985"}]$t$::jsonb, 10),
  ($t$Leonardo A. de Melo$t$, $t$Mentor técnico do Entre Estrelas$t$, null, $t$https://entreestrelas.com/images/participants/leonardo-fundador.jpg$t$, $t$Engenheiro de Computação formado pela UNICAMP, com mestrado em Ciência da Computação na mesma universidade. Desenvolvedor iOS Sênior, já publicou aplicativos para grandes empresas brasileiras e internacionais.

É ele quem acompanha as decisões técnicas do projeto desde o início, com generosidade e incentivo constantes.$t$, $t$Léo, muito obrigado por ter acreditado em mim e ter me ajudado desde o início! Como diria Sêneca, a gratidão é um componente da amizade. A sua generosidade desde quando eu ainda nem sabia o que queria criar é a prova disso.$t$, $t$Felipe Gonçalves$t$, $t$[{"url": "https://github.com/leo-alves-melo", "texto": "GitHub: leo-alves-melo"}, {"url": "https://gitlab.com/leo-alves-melo", "texto": "GitLab: leo-alves-melo"}, {"url": "https://www.linkedin.com/in/leonardo-alves-de-melo-b85a55104/", "texto": "LinkedIn: Leonardo Alves de Melo"}]$t$::jsonb, 20),
  ($t$Mara Muniz$t$, $t$Inspiração e Cofundadora do Entre Estrelas$t$, null, $t$https://entreestrelas.com/fonts/Participante-Mara.jpeg$t$, $t$Educadora e astróloga com 39 anos de atuação, trabalha na linha da Astrologia Humanista com atendimentos individuais, empresariais e para políticos. Formada em Pedagogia, aprofundou-se em Astrologia, Psicologia Junguiana, Filosofia e Mitologia, tendo entre suas referências Dane Rudhyar, Liz Greene, Stephen Arroyo e Howard Sasportas. É autora dos livros “O Universo e Eu” e “[Astrologia e o poder de comer sem culpa: alinhe seus sentimentos e não os coma](https://www.amazon.com.br/Astrologia-Poder-Comer-sem-Culpa/dp/6525495490)” e proprietária do software “Astrovida”.

Ministra cursos voltados ao autoconhecimento e à profissionalização, com linguagem acessível e foco na compreensão do ser humano. Sua própria história com a Astrologia começou em um momento de reconstrução emocional, quando encontrou no mapa astral um guia para se autoconhecer e ressignificar sua trajetória. Dessa vivência nasceu o curso “Alfabetização Emocional”, no qual ensina a “ler a vida” e a caminhar passo a passo rumo ao desenvolvimento pessoal e ao autoaperfeiçoamento.$t$, $t$Astrologia é um caminho de amor e transformação.$t$, $t$Mara Muniz$t$, $t$[{"url": "https://www.instagram.com/oficialmaramuniz/", "texto": "@oficialmaramuniz"}]$t$::jsonb, 30),
  ($t$Ana Lia Vandoni$t$, $t$Conteúdo e Comunicação$t$, $t$Parceira e Fundadora do Entre Estrelas$t$, $t$https://entreestrelas.com/fonts/Participante-Ana%20Lia.jpeg$t$, $t$Com uma trajetória construída em multinacionais, Ana Lia é especialista em desenvolvimento humano, educação e comunicação. Sua experiência em liderança e treinamento consolidou uma de suas maiores habilidades: traduzir conceitos complexos em uma linguagem simples, envolvente e acessível, sem perder sua profundidade. Estudiosa de Astrologia desde 2016, acredita no autoconhecimento como ferramenta de transformação e protagonismo. Compreender a si mesmo é ampliar a consciência sobre as próprias escolhas, reconhecer potencialidades e assumir um papel mais ativo na construção da própria história.

No Entre Estrelas, une sua paixão pela Astrologia à experiência em comunicação e desenvolvimento humano para aproximar o conhecimento astrológico da vida cotidiana, tornando-o acessível, interessante e relevante para todos.$t$, $t$O autoconhecimento é um caminho sem volta. Depois que você se conhece, não dá para se 'autodesconhecer'. E quanto mais você se conhece, mais protagonista se torna da sua própria vida.$t$, null, $t$[{"url": "https://www.instagram.com/analiavandoni/", "texto": "@analiavandoni"}]$t$::jsonb, 40),
  ($t$Flávia Moreira$t$, $t$Astróloga e Taróloga$t$, $t$Parceira e Fundadora do Entre Estrelas$t$, $t$https://entreestrelas.com/fonts/Participante-Flavia.jpeg$t$, $t$Iniciou seus estudos em Astrologia Humanista com Mara Muniz em 1996, a quem acompanha desde então. Dedica-se ao estudo do Tarô Egípcio e da Cabala desde 1998, com base na Teoria da Abrangência, desenvolvida por Sofia Mountian no Instituto Solaris. Formada como Terapeuta Reikiana em fevereiro de 2022, une essas ferramentas em sua prática.$t$, $t$O seu pior inimigo é você mesmo quando não vê que pode mudar a qualquer momento.$t$, null, $t$[{"url": "https://www.instagram.com/flaviamoreira_tarologa/", "texto": "@flaviamoreira_tarologa"}]$t$::jsonb, 50),
  ($t$Jussara Macedo$t$, $t$Socióloga, Psicanalista e Professora$t$, $t$Parceira e Fundadora do Entre Estrelas$t$, $t$https://entreestrelas.com/fonts/Participante-Jussara.jpeg$t$, $t$Socióloga, pós-graduada em Sociopsicologia e Psicanalista. Acredita que *"a astrologia nos ajuda a compreender nossos ciclos, reconhecer nossos potenciais e ampliar o olhar sobre nós mesmos"*. Por isso, dedica-se a processos reflexivos que buscam traduzir as relações construídas, sobretudo aquelas que revelam a plenitude e a amplitude do ser humano em sua singularidade. Professora há alguns anos, utiliza sua didática para indicar o caminho em cada uma de suas análises.

Especialista em Mapa Infantil, Mapa do Ano e Mapa da Vida.$t$, $t$Entre tantas ferramentas de autoconhecimento, a astrologia é uma ferramenta muito potente!$t$, null, $t$[{"url": "https://www.instagram.com/usandoastrologia/", "texto": "@usandoastrologia"}]$t$::jsonb, 60),
  ($t$Gabriela Soares Muniz$t$, $t$Terapeuta Integrativa, Psicanalista e Astróloga$t$, $t$Parceira do Entre Estrelas$t$, $t$https://entreestrelas.com/fonts/Participante-Gabriela.png$t$, $t$Formada em Práticas Integrativas e Complementares em Saúde, com pós-graduação na área, é psicanalista, astróloga com abordagem junguiana, astróloga infantil e Mestre em Reiki. Em seu trabalho, utiliza florais de Saint Germain e exercícios bioenergéticos. Sua missão é ajudar cada pessoa a perceber que corpo, mente e alma estão conectados, unindo conhecimento técnico, dedicação e um olhar atento às necessidades de cada um.

Ao longo de sua trajetória, desenvolveu uma forma de trabalhar baseada na aplicação de técnicas e no acolhimento emocional. Acredita que cada projeto ou atendimento é único e merece cuidado em cada detalhe.

Seja muito bem-vindo(a). Explore o site para conhecer mais sobre seu trabalho e entre em contato para conversarem.$t$, $t$Problemas são para serem resolvidos e não cultivados.$t$, null, $t$[]$t$::jsonb, 70)
  ) as v(nome, cargo, selo, foto, sobre, frase, autor, redes, ordem)
 where public.cliente_do_perfil(v.nome) is not null
on conflict (cliente_id) do nothing;

-- O cadastro de especialista copia o perfil (nome, foto, bio e frase), para a agenda
create or replace function public.copiar_perfil_para_especialista(p_cliente uuid)
returns void language sql security definer set search_path = public as $$
  update public.especialistas s
     set nome_apresentacao = p.nome, sobre = p.sobre, frase = p.frase, foto_url = p.foto_url, atualizado_em = now()
    from public.perfis_publicos p
   where p.cliente_id = p_cliente and s.cliente_id = p_cliente;
$$;
revoke execute on function public.copiar_perfil_para_especialista(uuid) from public, anon, authenticated;
select public.copiar_perfil_para_especialista(cliente_id) from public.perfis_publicos;

-- Quem somos (site público, sem login): só o que já é público, sem e-mail nem contato
create or replace function public.perfis_do_quem_somos()
returns table (nome text, cargo text, selo text, foto_url text, sobre text, frase text, frase_autor text, redes jsonb)
language sql stable security definer set search_path = public as $$
  select nome, cargo, selo, foto_url, sobre, frase, frase_autor, redes
    from public.perfis_publicos
   where no_quem_somos and foto_url is not null and sobre is not null
   order by ordem, nome;
$$;
grant execute on function public.perfis_do_quem_somos() to anon, authenticated;

-- Painel: o perfil de um cadastro (para o Editar cadastro)
create or replace function public.adm_perfil(p_cliente uuid)
returns setof public.perfis_publicos language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  return query select * from public.perfis_publicos where cliente_id = p_cliente;
end $$;
revoke execute on function public.adm_perfil(uuid) from public, anon;
grant execute on function public.adm_perfil(uuid) to authenticated;

-- Painel: salvar o perfil (e atualizar a agenda, se a pessoa for especialista)
create or replace function public.adm_salvar_perfil(p_cliente uuid, p_dados jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  limpa text[] := array['nome', 'cargo', 'selo', 'foto_url', 'sobre', 'frase', 'frase_autor'];
  v jsonb := coalesce(p_dados, '{}'::jsonb);
  k text;
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  foreach k in array limpa loop
    v := v || jsonb_build_object(k, nullif(trim(coalesce(v ->> k, '')), ''));
  end loop;
  if v ->> 'nome' is null then raise exception 'Preencha o nome do perfil.'; end if;
  if v ->> 'foto_url' is not null and v ->> 'foto_url' !~ '^https://' then raise exception 'A foto precisa ser um link https://'; end if;
  insert into public.perfis_publicos (cliente_id, nome, cargo, selo, foto_url, sobre, frase, frase_autor, redes, no_quem_somos, ordem)
  values (p_cliente, v ->> 'nome', v ->> 'cargo', v ->> 'selo', v ->> 'foto_url', v ->> 'sobre', v ->> 'frase', v ->> 'frase_autor',
          coalesce(v -> 'redes', '[]'::jsonb), coalesce((v ->> 'no_quem_somos')::boolean, true), coalesce((v ->> 'ordem')::integer, 100))
  on conflict (cliente_id) do update set
    nome = excluded.nome, cargo = excluded.cargo, selo = excluded.selo, foto_url = excluded.foto_url, sobre = excluded.sobre,
    frase = excluded.frase, frase_autor = excluded.frase_autor, redes = excluded.redes, no_quem_somos = excluded.no_quem_somos,
    ordem = excluded.ordem, atualizado_em = now();
  perform public.copiar_perfil_para_especialista(p_cliente);
end $$;
revoke execute on function public.adm_salvar_perfil(uuid, jsonb) from public, anon;
grant execute on function public.adm_salvar_perfil(uuid, jsonb) to authenticated;

-- Check "Especialista": agora usa o perfil público (e exige foto, bio e frase para ligar)
create or replace function public.adm_marcar_especialista(p_cliente uuid, p_atende boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_perfil public.perfis_publicos;
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  select * into v_perfil from public.perfis_publicos where cliente_id = p_cliente;
  if p_atende and (v_perfil.cliente_id is null or v_perfil.foto_url is null or v_perfil.sobre is null or v_perfil.frase is null) then
    raise exception 'Para ser especialista, a pessoa precisa ter foto, bio e frase no perfil.';
  end if;
  if exists (select 1 from public.especialistas where cliente_id = p_cliente) then
    update public.especialistas set atende = p_atende, atualizado_em = now() where cliente_id = p_cliente;
  elsif p_atende then
    insert into public.especialistas (cliente_id, atende, nome_apresentacao, sobre, frase, foto_url, ordem)
    values (p_cliente, true, v_perfil.nome, v_perfil.sobre, v_perfil.frase, v_perfil.foto_url, v_perfil.ordem);
  end if;
end $$;

-- Fotos dos perfis: a administração envia para fotos/perfis/...
drop policy if exists fotos_perfis_admin_ver on storage.objects;
create policy fotos_perfis_admin_ver on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'perfis' and public.sou_admin());
drop policy if exists fotos_perfis_admin_enviar on storage.objects;
create policy fotos_perfis_admin_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'perfis' and public.sou_admin());
drop policy if exists fotos_perfis_admin_trocar on storage.objects;
create policy fotos_perfis_admin_trocar on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'perfis' and public.sou_admin());
drop policy if exists fotos_perfis_admin_apagar on storage.objects;
create policy fotos_perfis_admin_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = 'perfis' and public.sou_admin());

-- Conferir: os perfis do Quem somos, na ordem em que aparecem
select nome, cargo, selo, no_quem_somos, length(sobre) as bio, jsonb_array_length(redes) as redes from public.perfis_publicos order by ordem;
