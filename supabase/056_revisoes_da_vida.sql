-- =====================================================================
-- 056 — "Ciclos de Amadurecimento" passa a se chamar "Revisões da Vida"
-- O foco agora é a revisão que a pessoa está vivendo neste momento.
-- O endereço da página e os votos continuam os mesmos.
-- Rode no SQL Editor. Pode rodar de novo: só muda se o nome ainda for o antigo.
-- =====================================================================

update public.produtos
   set nome      = 'Revisões da Vida',
       slogan    = 'O que a vida está pedindo para você rever agora?',
       descricao = 'Entenda a revisão que você está vivendo agora e o que ela convida você a ajustar no seu caminho.',
       pagina    = $t$## O que é

Em alguns momentos, a vida parece pedir uma revisão. O que antes funcionava já não faz tanto sentido, uma responsabilidade pesa mais ou uma escolha precisa ser repensada.

Esta análise mostra, a partir do seu mapa, a revisão que você está vivendo **agora** e ajuda você a refletir sobre a direção que quer seguir.

> Não é uma prova nem um castigo. É uma chance de rever o caminho e ajustar a direção.

## O que você vai poder olhar

- O tema da revisão que você está vivendo neste momento
- O que já está firme e o que precisa de mais cuidado
- As responsabilidades que são suas e as que você pode deixar de carregar
- Que ajustes podem aproximar você da vida que deseja construir

## Para quem é

Para quem sente que está em uma fase importante e quer entender melhor o que precisa rever, fortalecer ou mudar.

## Qual é a diferença para o Mapa do Ano?

O Mapa do Ano mostra vários temas de um ano da sua vida. As Revisões da Vida aprofundam a revisão que você está vivendo agora.

É um convite à reflexão, e não uma previsão do que vai acontecer.$t$
 where slug = 'ciclos-de-amadurecimento'
   and nome = 'Ciclos de Amadurecimento';

-- Conferência: 1 linha, com o nome "Revisões da Vida"
select nome, slogan, tipo, status
  from public.produtos where slug = 'ciclos-de-amadurecimento';
