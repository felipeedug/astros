-- 084 · Horas de Acompanhamento à venda: 1 hora, pacote de 4 horas, pacote de 8 horas e em grupo
-- Preço único para toda a equipe (ver conteudo/produtos/horas-de-acompanhamento.md).
-- fora_dos_planos = true: o Membro Fundador também paga (não está incluído no pacote dele).
-- O pagamento (InfinitePay) é montado na hora com o preço daqui: não precisa mexer no InfinitePay.

-- Tudo num bloco só, com o texto da página numa variável (sem tabela temporária)
do $bloco$
declare texto text := $md$## O que é

Na comunidade, os textos, as leituras e as explicações são para todos. As Horas de Acompanhamento são para quando você quer ir além: um encontro individual, por vídeo, com uma especialista do Entre Estrelas, só para você e para o seu momento.

## O que dá para fazer nas suas horas

- **Mapa da Vida aprofundado:** a sua análise conversada, ponto por ponto, com espaço para as suas perguntas
- **Mapa do Ano conversado:** o que o seu novo ciclo pede de você, mês a mês
- **Uma decisão importante:** trabalho, mudança, relacionamento, um recomeço
- **Dois mapas juntos:** casal, mãe e filha, sócios
- **Acompanhamento ao longo do ano:** encontros nos momentos de virada

## Como funciona

- Você escolhe 1 hora ou um pacote de horas
- Depois do pagamento, a equipe entra em contato para combinar o dia e o horário
- Os encontros são on-line, por vídeo
- No pacote, você usa as horas aos poucos, do jeito que fizer sentido para você

## Opções

- **1 hora:** R$ 220
- **Pacote de 4 horas:** R$ 800 (R$ 200 a hora), para usar em até 3 meses
- **Pacote de 8 horas:** R$ 1.520 (R$ 190 a hora), para usar em até 6 meses
- **Em grupo (4 a 6 pessoas, 1h30):** R$ 80 por pessoa, por encontro$md$;
begin

-- 1 hora (o produto que já existia, que estava "em breve")
update public.produtos set
  nome = 'Horas de Acompanhamento · 1 hora',
  descricao = 'Um encontro individual, por vídeo, para olhar com calma para o seu momento.',
  slogan = 'Um olhar só para você.',
  preco_centavos = 22000, preco_membro_centavos = null, preco_presente_membro_centavos = null,
  permite_presente = true, status = 'disponivel', nivel = 'pago', tipo = 'acompanhamento',
  fora_dos_planos = true, ativo = true, ordem = 200,
  pagina = texto
where slug = 'horas-de-acompanhamento';

-- Pacotes de 4 e de 8 horas
insert into public.produtos (slug, nome, descricao, slogan, preco_centavos, permite_presente, status, nivel, tipo,
                             fora_dos_planos, ativo, ordem, icone, pagina)
select v.slug, v.nome, v.descricao, v.slogan, v.preco, true, 'disponivel', 'pago', 'acompanhamento',
       true, true, v.ordem, 'estrela', texto
from (values
  ('horas-de-acompanhamento-4h', 'Horas de Acompanhamento · 4 horas',
   'Pacote de 4 horas individuais, por vídeo, para usar em até 3 meses. Sai a R$ 200 a hora.',
   'Um caminho só seu, no seu ritmo.', 80000, 201),
  ('horas-de-acompanhamento-8h', 'Horas de Acompanhamento · 8 horas',
   'Pacote de 8 horas individuais, por vídeo, para usar em até 6 meses. Sai a R$ 190 a hora.',
   'Um acompanhamento de verdade, ao longo do ano.', 152000, 202)
) as v(slug, nome, descricao, slogan, preco, ordem)
on conflict (slug) do update set
  nome = excluded.nome, descricao = excluded.descricao, slogan = excluded.slogan,
  preco_centavos = excluded.preco_centavos, permite_presente = true, status = 'disponivel',
  nivel = 'pago', tipo = 'acompanhamento', fora_dos_planos = true, ativo = true,
  ordem = excluded.ordem, pagina = excluded.pagina;

-- Em grupo: de 4 a 6 pessoas, 1h30 por encontro, cada pessoa paga o seu encontro
insert into public.produtos (slug, nome, descricao, slogan, preco_centavos, permite_presente, status, nivel, tipo,
                             fora_dos_planos, ativo, ordem, icone, pagina)
values ('acompanhamento-em-grupo', 'Acompanhamento em Grupo',
  'Encontros de 1h30, por vídeo, para grupos de 4 a 6 pessoas. Cada pessoa paga o seu encontro: R$ 80.',
  'Juntos, cada um no seu caminho.', 8000, true, 'disponivel', 'pago', 'acompanhamento', true, true, 203, 'estrela',
$md$## O que é

Um encontro por vídeo, de 1h30, com uma especialista do Entre Estrelas e um grupo de 4 a 6 pessoas. Cada pessoa olha para o próprio mapa, e o grupo aprende junto, trocando experiências.

## Dois jeitos de participar

- **Monte o seu grupo:** junte de 4 a 6 pessoas (amigas, família, colegas de trabalho) e escolham juntas um tema
- **Entre num grupo aberto:** a equipe abre grupos com tema e data, e você se junta a eles

## Temas que funcionam bem em grupo

- Trabalho e carreira
- Relacionamentos
- Recomeços e decisões
- O ano que começa
- Grupo de estudo: para quem quer entender melhor como o seu mapa funciona

## Como funciona

- Cada pessoa paga o seu encontro: **R$ 80**
- Pode participar de um encontro só ou de vários, do jeito que quiser
- Depois do pagamento, a equipe confirma o dia e o horário quando o grupo fechar
- Se o grupo não fechar com pelo menos 4 pessoas, você escolhe: esperar o próximo grupo ou receber o valor de volta$md$)
on conflict (slug) do update set
  nome = excluded.nome, descricao = excluded.descricao, slogan = excluded.slogan,
  preco_centavos = excluded.preco_centavos, permite_presente = true, status = 'disponivel',
  nivel = 'pago', tipo = 'acompanhamento', fora_dos_planos = true, ativo = true,
  ordem = excluded.ordem, pagina = excluded.pagina;

end $bloco$;

-- Conferir
select slug, nome, preco_centavos, status, fora_dos_planos, permite_presente from public.produtos
where tipo = 'acompanhamento' order by ordem;
