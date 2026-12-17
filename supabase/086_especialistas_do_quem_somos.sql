-- =====================================================================
-- 086 · Especialistas a partir do Quem somos + check no Editar cadastro
-- • Copia do Quem somos (index.html) a foto, a bio e a frase de cada pessoa
--   para a tabela perfis_quem_somos, e cria o cadastro de especialista de
--   quem já tem cadastro no site, com "atende" DESLIGADO.
-- • No Painel, em Editar cadastro, o check "Especialista" liga e desliga
--   (função adm_marcar_especialista). Se a pessoa ainda não tiver o cadastro
--   de especialista, ele é criado na hora com a foto, a bio e a frase do
--   Quem somos (procurando pelo nome).
-- • Se mudar a bio no Quem somos, atualize aqui também (ou no Painel).
-- Rode no SQL Editor depois do 085. Pode rodar de novo.
-- =====================================================================

-- Bios do Quem somos são maiores que 600 letras; frase separada
alter table public.especialistas drop constraint if exists especialistas_sobre_check;
alter table public.especialistas add constraint especialistas_sobre_check check (sobre is null or length(sobre) <= 3000);
alter table public.especialistas add column if not exists frase text check (frase is null or length(frase) <= 400);

-- Nome sem acento e em minúsculas, para comparar nomes
create or replace function public.nome_simples(t text)
returns text language sql immutable as $$
  select lower(translate(coalesce(t, ''), 'ÁÀÂÃÄáàâãäÉÈÊËéèêëÍÌÎÏíìîïÓÒÔÕÖóòôõöÚÙÛÜúùûüÇçÑñ',
                                          'AAAAAaaaaaEEEEeeeeIIIIiiiiOOOOOoooooUUUUuuuuCcNn'));
$$;

create table if not exists public.perfis_quem_somos (
  nome      text primary key,
  foto_url  text,
  sobre     text,
  frase     text,
  ordem     integer not null default 100
);
alter table public.perfis_quem_somos enable row level security;
drop policy if exists perfis_admin on public.perfis_quem_somos;
create policy perfis_admin on public.perfis_quem_somos for all to authenticated
  using (public.sou_admin()) with check (public.sou_admin());
grant select, insert, update, delete on public.perfis_quem_somos to authenticated;

insert into public.perfis_quem_somos (nome, foto_url, sobre, frase, ordem) values
  ($t$Felipe Gonçalves$t$, $t$https://entreestrelas.com/fonts/Participante-Felipe.jpeg$t$, $t$Cientista da Computação desde 2006, com pós-graduação em Marketing e Finanças. Atuou em grandes empresas de tecnologia, como IBM e Microsoft, e ajudou organizações como Globo, Petrobras e a Bolsa de Valores a se transformarem digitalmente.

Já fez diversos treinamentos voltados para o autoconhecimento, como PNL Master e Psicologia Analítica. Atuou como coach de autoconhecimento e faz atendimentos desde o início dos estudos em astrologia, dado a facilidade com o tema, teve seus primeiros clientes ainda durante a formação. De lá pra cá, já somam mais de 500 atendimentos.

Criou o Entre Estrelas para unir o céu e a tecnologia em uma comunidade acessível e acolhedora.$t$, $t$Assim como os reis magos se guiaram pelas estrelas até Jesus, que essas mesmas estrelas possam iluminar o seu caminho.$t$, 10),
  ($t$Leonardo A. de Melo$t$, $t$https://entreestrelas.com/images/participants/leonardo-fundador.jpg$t$, $t$Engenheiro de Computação formado pela UNICAMP, com mestrado em Ciência da Computação na mesma universidade. Desenvolvedor iOS Sênior, já publicou aplicativos para grandes empresas brasileiras e internacionais.

É ele quem acompanha as decisões técnicas do projeto desde o início, com generosidade e incentivo constantes.$t$, $t$Léo, muito obrigado por ter acreditado em mim e ter me ajudado desde o início! Como diria Sêneca, a gratidão é um componente da amizade. A sua generosidade desde quando eu ainda nem sabia o que queria criar é a prova disso.$t$, 20),
  ($t$Mara Muniz$t$, $t$https://entreestrelas.com/fonts/Participante-Mara.jpeg$t$, $t$Educadora e astróloga com 39 anos de atuação, trabalha na linha da Astrologia Humanista com atendimentos individuais, empresariais e para políticos. Formada em Pedagogia, aprofundou-se em Astrologia, Psicologia Junguiana, Filosofia e Mitologia, tendo entre suas referências Dane Rudhyar, Liz Greene, Stephen Arroyo e Howard Sasportas. É autora dos livros “O Universo e Eu” e “Astrologia e o poder de comer sem culpa: alinhe seus sentimentos e não os coma” e proprietária do software “Astrovida”.

Ministra cursos voltados ao autoconhecimento e à profissionalização, com linguagem acessível e foco na compreensão do ser humano. Sua própria história com a Astrologia começou em um momento de reconstrução emocional, quando encontrou no mapa astral um guia para se autoconhecer e ressignificar sua trajetória. Dessa vivência nasceu o curso “Alfabetização Emocional”, no qual ensina a “ler a vida” e a caminhar passo a passo rumo ao desenvolvimento pessoal e ao autoaperfeiçoamento.$t$, $t$Astrologia é um caminho de amor e transformação.$t$, 30),
  ($t$Ana Lia Vandoni$t$, $t$https://entreestrelas.com/fonts/Participante-Ana%20Lia.jpeg$t$, $t$Com uma trajetória construída em multinacionais, Ana Lia é especialista em desenvolvimento humano, educação e comunicação. Sua experiência em liderança e treinamento consolidou uma de suas maiores habilidades: traduzir conceitos complexos em uma linguagem simples, envolvente e acessível, sem perder sua profundidade. Estudiosa de Astrologia desde 2016, acredita no autoconhecimento como ferramenta de transformação e protagonismo. Compreender a si mesmo é ampliar a consciência sobre as próprias escolhas, reconhecer potencialidades e assumir um papel mais ativo na construção da própria história.

No Entre Estrelas, une sua paixão pela Astrologia à experiência em comunicação e desenvolvimento humano para aproximar o conhecimento astrológico da vida cotidiana, tornando-o acessível, interessante e relevante para todos.$t$, $t$O autoconhecimento é um caminho sem volta. Depois que você se conhece, não dá para se 'autodesconhecer'. E quanto mais você se conhece, mais protagonista se torna da sua própria vida.$t$, 40),
  ($t$Flávia Moreira$t$, $t$https://entreestrelas.com/fonts/Participante-Flavia.jpeg$t$, $t$Iniciou seus estudos em Astrologia Humanista com Mara Muniz em 1996, a quem acompanha desde então. Dedica-se ao estudo do Tarô Egípcio e da Cabala desde 1998, com base na Teoria da Abrangência, desenvolvida por Sofia Mountian no Instituto Solaris. Formada como Terapeuta Reikiana em fevereiro de 2022, une essas ferramentas em sua prática.$t$, $t$O seu pior inimigo é você mesmo quando não vê que pode mudar a qualquer momento.$t$, 50),
  ($t$Jussara Macedo$t$, $t$https://entreestrelas.com/fonts/Participante-Jussara.jpeg$t$, $t$Socióloga, pós-graduada em Sociopsicologia e Psicanalista. Acredita que "a astrologia nos ajuda a compreender nossos ciclos, reconhecer nossos potenciais e ampliar o olhar sobre nós mesmos". Por isso, dedica-se a processos reflexivos que buscam traduzir as relações construídas, sobretudo aquelas que revelam a plenitude e a amplitude do ser humano em sua singularidade. Professora há alguns anos, utiliza sua didática para indicar o caminho em cada uma de suas análises.

Especialista em Mapa Infantil, Mapa do Ano e Mapa da Vida.$t$, $t$Entre tantas ferramentas de autoconhecimento, a astrologia é uma ferramenta muito potente!$t$, 60),
  ($t$Gabriela Soares Muniz$t$, $t$https://entreestrelas.com/fonts/Participante-Gabriela.png$t$, $t$Formada em Práticas Integrativas e Complementares em Saúde, com pós-graduação na área, é psicanalista, astróloga com abordagem junguiana, astróloga infantil e Mestre em Reiki. Em seu trabalho, utiliza florais de Saint Germain e exercícios bioenergéticos. Sua missão é ajudar cada pessoa a perceber que corpo, mente e alma estão conectados, unindo conhecimento técnico, dedicação e um olhar atento às necessidades de cada um.

Ao longo de sua trajetória, desenvolveu uma forma de trabalhar baseada na aplicação de técnicas e no acolhimento emocional. Acredita que cada projeto ou atendimento é único e merece cuidado em cada detalhe.

Seja muito bem-vindo(a). Explore o site para conhecer mais sobre seu trabalho e entre em contato para conversarem.$t$, $t$Problemas são para serem resolvidos e não cultivados.$t$, 70)
on conflict (nome) do update set foto_url = excluded.foto_url, sobre = excluded.sobre, frase = excluded.frase, ordem = excluded.ordem;

-- Quem da equipe (admin, astróloga ou parceira) tem o nome de um perfil:
-- primeiro e último nome do perfil aparecem no nome do cadastro
create or replace function public.cliente_do_perfil(p_nome text)
returns uuid language sql stable security definer set search_path = public as $$
  with partes as (
    select split_part(public.nome_simples(p_nome), ' ', 1) as primeiro,
           regexp_replace(public.nome_simples(p_nome), '^.* ', '') as ultimo
  ), achados as (
    select c.id from public.clientes c, partes p
     where (c.papel in ('admin', 'astrologa') or coalesce(c.parceiro, false))
       and public.nome_simples(c.nome) like p.primeiro || '%'
       and public.nome_simples(c.nome) like '%' || p.ultimo || '%'
  )
  select case when (select count(*) from achados) = 1 then (select id from achados) end;
$$;
revoke execute on function public.cliente_do_perfil(text) from public, anon, authenticated;

-- O perfil do Quem somos de um cadastro, pelo nome (usado quando você liga o check:
-- aí vale para qualquer cadastro, mesmo quem ainda não está marcado como equipe)
create or replace function public.perfil_do_cliente(p_cliente uuid)
returns public.perfis_quem_somos language sql stable security definer set search_path = public as $$
  select p.* from public.perfis_quem_somos p, public.clientes c
   where c.id = p_cliente
     and public.nome_simples(c.nome) like split_part(public.nome_simples(p.nome), ' ', 1) || '%'
     and public.nome_simples(c.nome) like '%' || regexp_replace(public.nome_simples(p.nome), '^.* ', '') || '%'
   order by length(p.nome) desc
   limit 1;
$$;
revoke execute on function public.perfil_do_cliente(uuid) from public, anon, authenticated;

-- Cria o cadastro de especialista de cada pessoa do Quem somos (desligado)
insert into public.especialistas (cliente_id, atende, nome_apresentacao, sobre, frase, foto_url, ordem)
select public.cliente_do_perfil(p.nome), false, p.nome, p.sobre, p.frase, p.foto_url, p.ordem
  from public.perfis_quem_somos p
 where public.cliente_do_perfil(p.nome) is not null
on conflict (cliente_id) do update set
  sobre = coalesce(public.especialistas.sobre, excluded.sobre),
  frase = coalesce(public.especialistas.frase, excluded.frase),
  foto_url = coalesce(public.especialistas.foto_url, excluded.foto_url);

-- Painel → Editar cadastro → check "Especialista"
create or replace function public.adm_marcar_especialista(p_cliente uuid, p_atende boolean)
returns void language plpgsql security definer set search_path = public as $$
declare v_perfil public.perfis_quem_somos; v_nome text;
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  if exists (select 1 from public.especialistas where cliente_id = p_cliente) then
    update public.especialistas set atende = p_atende, atualizado_em = now() where cliente_id = p_cliente;
    return;
  end if;
  if not p_atende then return; end if;
  v_perfil := public.perfil_do_cliente(p_cliente);
  select coalesce(nullif(trim(nome), ''), split_part(email, '@', 1)) into v_nome from public.clientes where id = p_cliente;
  if v_nome is null then raise exception 'Cadastro não encontrado.'; end if;
  insert into public.especialistas (cliente_id, atende, nome_apresentacao, sobre, frase, foto_url, ordem)
  values (p_cliente, true, coalesce(v_perfil.nome, v_nome), v_perfil.sobre, v_perfil.frase, v_perfil.foto_url, coalesce(v_perfil.ordem, 100));
end $$;
revoke execute on function public.adm_marcar_especialista(uuid, boolean) from public, anon;
grant execute on function public.adm_marcar_especialista(uuid, boolean) to authenticated;

-- Listas com a frase (muda o formato: precisa apagar e criar de novo)
drop function if exists public.especialistas_para_agendar();
create function public.especialistas_para_agendar()
returns table (id uuid, nome text, sobre text, frase text, foto_url text)
language sql stable security definer set search_path = public as $$
  select cliente_id, nome_apresentacao, sobre, frase, foto_url
    from public.especialistas
   where atende
   order by ordem, nome_apresentacao;
$$;
grant execute on function public.especialistas_para_agendar() to authenticated;

drop function if exists public.adm_especialistas();
create function public.adm_especialistas()
returns table (cliente_id uuid, email text, nome_cadastro text, atende boolean, nome_apresentacao text, sobre text, frase text,
               foto_url text, link_sala text, ordem integer, horarios_futuros bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  return query
  select s.cliente_id, c.email, c.nome, s.atende, s.nome_apresentacao, s.sobre, s.frase, s.foto_url, s.link_sala, s.ordem,
         (select count(*) from public.horarios_livres h
           where h.especialista_id = s.cliente_id and h.inicio + make_interval(mins => h.duracao_min) > now())
    from public.especialistas s join public.clientes c on c.id = s.cliente_id
   order by s.atende desc, s.ordem, s.nome_apresentacao;
end $$;
revoke execute on function public.adm_especialistas() from public, anon;
grant execute on function public.adm_especialistas() to authenticated;

-- Ajustar foto, texto e frase pelo Painel (agora com a frase)
drop function if exists public.adm_salvar_especialista(text, text, text, text, boolean, integer);
create or replace function public.adm_salvar_especialista(p_email text, p_nome text, p_sobre text, p_frase text,
                                                          p_foto_url text, p_atende boolean, p_ordem integer default 100)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_cliente uuid;
begin
  if not public.sou_admin() then raise exception 'Só a administração.'; end if;
  select id into v_cliente from public.clientes where email = lower(trim(p_email));
  if v_cliente is null then raise exception 'Não há cadastro com este e-mail.'; end if;
  insert into public.especialistas (cliente_id, nome_apresentacao, sobre, frase, foto_url, atende, ordem)
  values (v_cliente, trim(p_nome), nullif(trim(coalesce(p_sobre, '')), ''), nullif(trim(coalesce(p_frase, '')), ''),
          nullif(trim(coalesce(p_foto_url, '')), ''), coalesce(p_atende, true), coalesce(p_ordem, 100))
  on conflict (cliente_id) do update set
    nome_apresentacao = excluded.nome_apresentacao, sobre = excluded.sobre, frase = excluded.frase, foto_url = excluded.foto_url,
    atende = excluded.atende, ordem = excluded.ordem, atualizado_em = now();
  return v_cliente;
end $$;
revoke execute on function public.adm_salvar_especialista(text, text, text, text, text, boolean, integer) from public, anon;
grant execute on function public.adm_salvar_especialista(text, text, text, text, text, boolean, integer) to authenticated;

-- Conferir: quem do Quem somos virou especialista (e quem não foi achado pelo nome)
select p.nome as quem_somos, c.nome as cadastro, c.email, s.atende
  from public.perfis_quem_somos p
  left join public.clientes c on c.id = public.cliente_do_perfil(p.nome)
  left join public.especialistas s on s.cliente_id = c.id
 order by p.ordem;
