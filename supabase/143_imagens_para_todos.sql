-- 143 · Artigos da Mara: a imagem da versão "Para todos" de 35 artigos (Felipe, 31/12/2026).
-- As imagens ficam no site, em images/artigos/para-todos/. Rode só depois de elas estarem no ar.
-- Não muda texto, data nem a imagem da versão para astrólogos. Pode rodar de novo: só preenche o que está vazio.

-- 1) Minha página passa a aceitar também as imagens que já estão no site (sem isto, salvar um destes artigos daria erro)
do $salvar$
declare v_sql text := pg_get_functiondef('public.guardar_texto_da_pagina(uuid, jsonb, boolean, uuid)'::regprocedure);
begin
  if v_sql not like '%images/artigos/%' then
    v_sql := replace(v_sql, $a$'/[A-Za-z0-9._-]+$')$a$, $a$'/[A-Za-z0-9._-]+$|^https://entreestrelas[.]com/images/artigos/[A-Za-z0-9._/-]+$')$a$);
    if v_sql not like '%images/artigos/%' then raise exception 'A função mudou: avise o Claude antes de continuar.'; end if;
    execute v_sql;
  end if;
end $salvar$;

-- 2) A imagem de cada artigo
update public.textos_especialistas t
   set imagem_dia_url = 'https://entreestrelas.com/images/artigos/para-todos/' || n.nome || '.jpg'
  from (values
    ('877310af-8d7b-409d-8d9b-e205f863bd3c'::uuid, 'horoscopo-funciona-a-diferenca-entre-horoscopo-e-mapa-de-nascimento'),
    ('25dbdce0-cbe6-458f-8e6f-37670bbefb54'::uuid, 'qual-e-o-seu-verbo-doze-verbos-para-se-conhecer-melhor'),
    ('ff9649d9-fff2-442b-98ea-8b7d25935ee7'::uuid, 'como-dizer-nao-sem-culpa-e-sem-brigar'),
    ('97c073a5-a658-41a1-bd69-cac1e0af46cb'::uuid, 'amor-ou-apego-como-amar-sem-controlar'),
    ('3580e710-3ef7-4840-8236-bbee88e5a74b'::uuid, 'autoestima-autoconfianca-autocuidado-qual-a-diferenca'),
    ('f8bef785-364f-4aa7-b740-f75963a6f696'::uuid, 'solidao-ou-solitude-o-que-os-limites-ensinam-sobre-amadurecer'),
    ('3ec08ff8-b5c1-4191-8cb4-1b4042483e9d'::uuid, 'lideranca-e-responsabilidade-o-desafio-de-2027'),
    ('0dd17c42-ea52-419e-9d98-adf4afd31033'::uuid, 'o-que-sao-as-noites-santas-e-a-folia-de-reis'),
    ('3148f342-253d-4feb-808d-8e41cb062513'::uuid, 'como-alcancar-objetivos-com-paciencia-sem-deixar-de-viver'),
    ('d7152dc3-cd26-4f46-8bb9-8a6d12987f33'::uuid, 'identidade-da-mulher-por-que-ela-ja-foi-definida-pelo-marido'),
    ('8a981f6e-e091-469f-abac-62d9c0d087bc'::uuid, '2027-entre-as-aguas-de-iemanja-e-a-luz-de-oxala'),
    ('a31e1003-330c-42dc-aca5-5c09d10ff6e1'::uuid, 'solsticio-de-verao-o-que-e-e-o-que-ele-nos-ensina'),
    ('a5b3271c-b4eb-4b01-b39a-2803f812aa60'::uuid, 'o-que-sao-runas-e-como-usar-para-se-conhecer-melhor'),
    ('da442549-fba4-4a24-9a63-f97f4d3dc77d'::uuid, 'astronomia-e-astrologia-qual-e-a-diferenca'),
    ('2b620425-d191-41cd-aa10-565fa6de32dc'::uuid, 'sonho-ou-ilusao-como-colocar-a-sua-fe-em-pratica'),
    ('8adfce37-885c-4142-aca9-62bbff9db453'::uuid, 'como-escutar-o-seu-corpo-os-sinais-de-que-voce-precisa-de-uma-pausa'),
    ('a7489b10-a8be-4c26-be03-d6112d7f2a1d'::uuid, 'como-manter-o-que-voce-comecou-coragem-com-responsabilidade'),
    ('e3c0b2b0-24bd-4ec3-af58-2514030bb264'::uuid, 'crencas-que-limitam-tres-perguntas-para-ampliar-horizontes'),
    ('ae41db47-4742-45be-8a95-83428731676d'::uuid, 'o-que-manter-e-o-que-soltar-em-um-relacionamento'),
    ('1d06ce63-d843-45b0-8d37-fdcbab2be0cc'::uuid, 'o-que-a-musica-que-voce-ama-diz-sobre-voce'),
    ('e9245895-13f0-4e7b-8fcb-f6fe2b7074f2'::uuid, 'quatro-deusas-gregas-e-o-que-elas-revelam-sobre-voce'),
    ('42e2f8bb-9810-4772-b0bc-14280b0b4d38'::uuid, 'ciume-e-amor-intenso-como-nao-confundir-amor-com-controle'),
    ('4d7ad7aa-63ab-4ce9-9b3d-bef298ceaf58'::uuid, 'perfeccionismo-como-melhorar-sem-se-cobrar-demais'),
    ('0a869def-ab30-471f-ac79-feed22a94bbc'::uuid, 'como-entender-as-suas-emocoes-nove-perguntas-para-fazer-hoje'),
    ('d79172bd-c16c-4d22-8a8b-191dea4d2560'::uuid, 'como-encontrar-sentido-na-vida-levante-os-olhos-e-mire-mais-longe'),
    ('053a95a3-f456-4cd5-a9c9-f94da68a1a6d'::uuid, 'o-que-e-a-superlua-e-por-que-ela-parece-maior'),
    ('3d5ced37-0f2e-4e48-88ef-ecfe1b5b0603'::uuid, 'coragem-para-comecar-como-tirar-um-projeto-do-papel'),
    ('1f83a123-e2bf-4908-83d2-8872fd203a10'::uuid, 'como-controlar-a-impulsividade-e-escolher-as-suas-batalhas'),
    ('00cfff9e-afbc-4b56-b232-a934c8f23709'::uuid, 'o-que-e-ser-homem-hoje-forca-sensibilidade-e-respeito'),
    ('73f065ad-de6e-42cc-93d6-23531d4b5aa8'::uuid, 'amor-proprio-como-resgatar-a-sua-crianca-interior'),
    ('4ecf4557-1786-410a-9995-6a76a784dd82'::uuid, 'o-que-a-matematica-ensina-sobre-a-vida-somar-subtrair-dividir-e'),
    ('56ae6104-cfd2-4428-8a2a-cac80a728616'::uuid, 'o-que-o-seu-corpo-quer-dizer-da-cabeca-aos-pes'),
    ('789186ec-8f9f-4d07-bddf-022f57c4095a'::uuid, 'como-entender-um-relacionamento-o-eu-o-voce-e-o-nos'),
    ('70dee330-b944-40d9-8274-b13866f1694c'::uuid, 'autossuficiencia-por-que-ninguem-evolui-sozinho'),
    ('69feca7d-10c1-4106-84a7-c1365645a749'::uuid, 'como-recomecar-depois-de-um-momento-dificil')
  ) as n(id, nome)
 where t.id = n.id and t.imagem_dia_url is null;

-- Conferência: deve aparecer 35
select count(*) as artigos_com_a_imagem_nova
  from public.textos_especialistas
 where imagem_dia_url like 'https://entreestrelas.com/images/artigos/para-todos/%';
