-- =====================================================================
-- 055 — Novos próximos passos: 5 vivências e 5 análises para votar
-- • Vivências (sem votação): Noites Santas, Reflexão de Natal, Oração do Mapa,
--   O Tema de 2027 (sem data por enquanto) e Santa Ceia (março de 2027, data provisória).
-- • Análises para votar: Libido, Dinheiro, Vidas Passadas, Criança Interior
--   e Ciclos de Amadurecimento.
-- • Revisão (Vídeos e textos): nos itens que ainda estão em "Escrever", tira a
--   parte da página e deixa só o material, que é o que a Mara aprova.
--   O que já foi editado no material continua como está.
-- Ao rodar, os dez produtos aparecem no site na hora.
-- Sem preço e sem material de entrega (os textos completos são protegidos).
-- Rode no SQL Editor. Pode rodar de novo: não duplica nem muda o que já existe.
-- =====================================================================

insert into public.produtos (slug, nome, descricao, tipo, status, previsao, ativo, nivel,
                             inscricoes_abertas, icone, ordem, slogan, pagina)
select v.slug, v.nome, v.descricao, v.tipo, 'em_breve', v.previsao::date, true, 'pago',
       true, v.icone, v.ordem, v.slogan, v.pagina
  from (values
('noites-santas', 'Noites Santas',
 'Uma vivência entre o Natal e o Dia de Reis: uma velinha por dia e um olhar para cada área da sua vida.',
 'vivencia', null, 'estrela', 101,
 'Uma luz por dia para cada área da sua vida.',
 $t$## O que é

Depois da Noite de Natal, começa um tempo de pausa que vai até o Dia de Reis, em 6 de janeiro. Nesta vivência, você aprende a acender uma velinha por dia e a olhar com calma para uma área da sua vida de cada vez.

> Uma caminhada de luz para encerrar um ano e começar outro com mais consciência.

## O que você vive

- A história dos Reis Magos e o sentido dessa caminhada
- Uma reflexão para cada área da vida, na ordem do seu próprio mapa
- Um momento simples, em casa, para agradecer e fazer os seus pedidos
- Uma interpretação para juntar o que você percebeu no caminho

## Para quem é

Para quem quer começar o ano com calma e presença, sozinho(a) ou com a família.

**Cuidado com as velas:** apoie em um lugar firme, longe de cortinas, crianças e animais, e nunca deixe acesas sem ninguém por perto. Se preferir, use velas de LED.$t$),

('reflexao-de-natal', 'Reflexão de Natal',
 'O sentido da árvore, das luzes, do presépio e dos presentes: uma reflexão para viver o Natal com mais significado.',
 'vivencia', null, 'estrela', 102,
 'O que os símbolos do Natal dizem para você?',
 $t$## O que é

Todo ano a gente monta a árvore, acende as luzes e troca presentes. Mas de onde vêm esses costumes, e o que eles ainda têm a nos dizer? Esta reflexão da Mara Muniz é um convite para redescobrir o sentido do Natal.

## O que você descobre

- O que representam a árvore, as guirlandas, as velas e os enfeites
- A história e a mensagem de simplicidade do presépio
- Quem são os Reis Magos e o que simbolizam os seus presentes
- Como levar esse sentido para o seu jeito de viver

> Quando a gente entende um gesto, ele deixa de ser só um costume.

## Para quem é

Para quem quer viver o Natal com mais presença e contar essas histórias para a família.

A Árvore de Natal com Raízes é uma vivência para montar a sua árvore. Aqui, a reflexão é sobre o Natal como um todo.$t$),

('oracao-do-mapa', 'Oração do Mapa',
 'Crie uma oração só sua, com palavras que nascem do seu mapa, para o fim do ano.',
 'vivencia', null, 'estrela', 103,
 'Uma oração feita com as suas palavras.',
 $t$## O que é

Um convite para criar a sua própria oração. A partir do seu mapa, você escolhe palavras fortes e verdadeiras para você e, com elas, monta uma oração para o fim do ano. A proposta é da Mara Muniz.

## O que você vive

- Encontra no seu mapa as palavras que mais falam com você
- Percebe para onde quer direcionar a sua atenção
- Monta a sua oração, passo a passo
- Agradece pelo caminho e se prepara para o novo ano

> Orar também é entrar em sintonia com o que há de mais verdadeiro em você.

## Para quem é

Para quem tem fé e quer conversar com o Criador de um jeito pessoal, com as próprias palavras.$t$),

('tema-do-ano-2027', 'O Tema de 2027',
 'Uma reflexão para começar 2027: como brilhar com propósito, responsabilidade e respeito pelos outros.',
 'vivencia', null, 'estrela', 104,
 'Como você quer brilhar em 2027?',
 $t$## O que é

Uma reflexão da Mara Muniz sobre o tema de 2027. É um convite para unir duas forças: a vontade de brilhar e criar, e a responsabilidade de construir algo que dure.

## O que você vai refletir

- Que projetos merecem a sua energia e o seu entusiasmo
- Como reconhecer o próprio valor sem depender da aprovação dos outros
- Que limites e prioridades podem ajudar você a realizar
- Como liderar e fazer escolhas sem se esquecer do coletivo

> Brilhar também é cuidar do que a gente constrói.

## Qual é a diferença para o Mapa do Ano?

O Tema de 2027 é uma reflexão para todo mundo. O Mapa do Ano é pessoal e acompanha você de um aniversário ao outro.

É um convite à reflexão, e não uma previsão do que vai acontecer.$t$),

('santa-ceia', 'Santa Ceia',
 'Um olhar para A Última Ceia, de Leonardo da Vinci, e para os doze jeitos de ser reunidos naquela mesa.',
 'vivencia', '2027-03-20', 'mandala', 145,
 'Qual lugar dessa mesa fala com você?',
 $t$## O que é

Uma vivência sobre A Última Ceia, a famosa obra de Leonardo da Vinci, a partir do livro "O Universo e Eu", de Mara Muniz. Vamos olhar com calma para o gesto, o olhar e o lugar de cada apóstolo, como símbolos de diferentes jeitos de ser.

## O que você descobre

- O que as mãos, os olhares e as posições podem simbolizar
- Doze jeitos de ser, reunidos na mesma mesa
- Seis pares de opostos que se completam: o que cada um pode aprender com o outro
- Com quem você mais se identifica e quem mais desafia você

> O que parece oposto pode ser justamente o que nos completa.

É uma leitura simbólica da obra, para refletir sobre você e as suas relações.

## Quando

Perto da Páscoa de 2027.$t$),

('libido', 'Libido: a Força do Desejo',
 'Entenda a força que move os seus desejos, a sua criatividade e o seu jeito de se relacionar.',
 'produto', null, 'bussola', 161,
 'O que move você?',
 $t$## O que é

Libido não é só sexualidade. É também a força do desejo, que move a gente a criar, realizar e se relacionar. Esta análise mostra como essa força aparece no seu mapa.

## O que você descobre

- Como você expressa o que deseja
- Como ama e gosta de receber amor
- Se o seu desejo aparece mais para fora ou fica mais na imaginação
- O que facilita e o que dificulta a expressão dessa força, e o que pode ajudar

> Conhecer o próprio desejo é conhecer o que move você.

## E o que já está no Mapa da Vida?

O Mapa da Vida traz uma visão geral sobre sexualidade e libido. Aqui, a proposta é aprofundar o tema.

**Para maiores de 18 anos.** Esta análise é um convite ao autoconhecimento e não substitui orientação médica ou psicológica.$t$),

('dinheiro', 'Dinheiro',
 'Um olhar para a sua relação com o dinheiro: seus valores, seus recursos e o seu jeito de ganhar, gastar e trocar.',
 'produto', null, 'bussola', 162,
 'O que o dinheiro conta sobre os seus valores?',
 $t$## O que é

Dinheiro também fala de valor: o que você valoriza, o que sabe fazer e como troca com as outras pessoas. Esta análise junta diferentes partes do seu mapa para mostrar a sua relação com o dinheiro.

## O que você vai poder olhar

- Seus talentos e recursos, e o seu jeito de ganhar e gastar
- Como o seu trabalho pode se transformar em recursos
- O que você divide com outras pessoas, como em parcerias e sociedades
- Como a sua reputação e a sua rede de contatos podem abrir caminhos
- O que influencia as suas compras: impulso, sonho, planejamento ou novidade

> Entender a sua relação com o dinheiro ajuda você a fazer escolhas com mais consciência.

## E o que já está no Mapa da Vida?

O Mapa da Vida traz uma visão geral sobre finanças. Aqui, a proposta é aprofundar o tema.

**É uma análise de autoconhecimento.** Não indica investimentos, não promete ganhos e não substitui orientação financeira.$t$),

('vidas-passadas', 'Vidas Passadas',
 'Para quem acredita em reencarnação: um olhar para emoções e padrões que se repetem no presente.',
 'produto', null, 'mandala', 163,
 'O passado pode dar pistas. A escolha é sua.',
 $t$## O que é

Uma análise para quem acredita em reencarnação e quer olhar para emoções e padrões que se repetem. O foco não é descobrir quem você foi, e sim refletir sobre o que você sente hoje.

## O que você vai poder olhar

- Emoções e padrões que parecem não ter explicação
- O que você já pode deixar para trás
- O caminho que deseja construir daqui para a frente

> Não é castigo nem dívida: é um convite ao aprendizado. O passado não decide o seu futuro.

## Para quem é

Para quem tem essa crença e busca um olhar simbólico sobre a própria história. Não é uma comprovação de fatos e não substitui acompanhamento psicológico ou médico.$t$),

('crianca-interior', 'Criança Interior',
 'Um encontro com a criança que você foi, para cuidar melhor de quem você é hoje.',
 'produto', null, 'estrela', 164,
 'O que a criança que você foi diria para você hoje?',
 $t$## O que é

Uma análise para o adulto olhar com carinho para a criança que foi e perceber como ela ainda aparece nas emoções, nas relações e nas escolhas.

## O que você vai poder olhar

- O que fazia você se sentir bem e em segurança
- Necessidades e emoções que ainda pedem cuidado
- A alegria e a espontaneidade que você quer trazer de volta

## Qual é a diferença para o Mapa Infantil?

O Mapa Infantil ajuda a entender a criança de hoje. A Criança Interior é para o adulto olhar para a própria história.

Este tema pode trazer lembranças sensíveis. A análise não substitui terapia nem acompanhamento psicológico.$t$),

('ciclos-de-amadurecimento', 'Ciclos de Amadurecimento',
 'Um olhar para as fases da vida e para o que cada uma convida você a aprender.',
 'produto', null, 'calendario', 165,
 'Por que algumas fases mexem tanto com a gente?',
 $t$## O que é

Uma análise para olhar para as fases de amadurecimento da sua vida e refletir sobre o que cada uma pode ensinar.

## O que você vai poder olhar

- As fases que marcaram a sua história
- Os aprendizados que se repetem de jeitos diferentes
- O que o momento atual convida você a amadurecer

## Qual é a diferença para o Mapa do Ano?

O Mapa do Ano olha para um ano da sua vida. Aqui, o olhar é para os ciclos de amadurecimento.

> São convites para refletir, e não previsões do que vai acontecer.$t$)
  ) as v (slug, nome, descricao, tipo, previsao, icone, ordem, slogan, pagina)
 where not exists (select 1 from public.produtos p where p.slug = v.slug);

-- ---------------------------------------------------------------------
-- Revisão: só o material vai para a Mara (a página já está nos produtos acima)
-- ---------------------------------------------------------------------
update public.videos_pedidos
   set roteiro = regexp_replace(substr(roteiro, strpos(roteiro, 'PARTE 2 · MATERIAL')),
                                '^PARTE 2 · MATERIAL[^\r\n]*[\r\n]+', ''),
       titulo = replace(titulo, ': página e material', ': material'),
       atualizado_em = now()
 where tipo = 'texto' and status = 'roteiro'
   and titulo in ('Reflexão de Natal: página e material', 'Noites Santas: página e material', 'Oração do Mapa: página e material')
   and strpos(roteiro, 'PARTE 2 · MATERIAL') > 0;

notify pgrst, 'reload schema';

-- Conferência: 10 produtos e 4 textos (14 linhas). Nos textos, "detalhe" precisa ser "só o material"
select 'produto' as onde, nome as item,
       case when tipo = 'vivencia' then 'vivência (sem voto)' else 'análise para votar' end as detalhe
  from public.produtos
 where slug in ('noites-santas', 'reflexao-de-natal', 'oracao-do-mapa', 'tema-do-ano-2027', 'santa-ceia', 'libido', 'dinheiro', 'vidas-passadas', 'crianca-interior', 'ciclos-de-amadurecimento')
union all
select 'revisão', titulo,
       case when roteiro like '%PARTE 1 ·%' then 'ainda tem a página' else 'só o material' end
  from public.videos_pedidos
 where tipo = 'texto' and titulo in (
   'Árvore de Natal com Raízes: material da vivência',
   'Reflexão de Natal: material', 'Noites Santas: material', 'Oração do Mapa: material',
   'Reflexão de Natal: página e material', 'Noites Santas: página e material', 'Oração do Mapa: página e material')
 order by 1, 3, 2;
