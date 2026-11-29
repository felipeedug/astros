// Configuração da página "Hoje" (entreestrelas.com/hoje) e da tela da equipe (colunas.html).
//
// FILTROS: o filtro que VOCÊ (quem atende) usa hoje, por causa do jeito que as pessoas vão chegar.
// Ex.: "Hoje é dia de usar o filtro do Super Atencioso, porque as pessoas vão querer ser notadas."
// Cada filtro tem a versão séria e a `divertido` (com o apelido do cliente), para a colunista escolher o tom.
// Internamente, cada filtro corresponde a um signo da Lua (índice 0 = Áries … 11 = Peixes, na ordem de
// calendario/lua.json). Para fora, só aparece o nome do filtro: nada de Lua nem signo. Textos em RASCUNHO.

export const FILTROS = [
  { voce: "Ágil", cor: "#C8664B", interno: "Lua em Áries",
    comoEsta: "As pessoas vão chegar com pressa, querendo resposta rápida e sem paciência para espera.",
    dica: "Resolva primeiro e explique depois. Respostas curtas, tudo à mão, nada de enrolar.",
    espelho: "Hoje eu resolvo rápido.",
    apelido: "Apressadinho",
    divertido: { comoEsta: "Quer tudo para ontem, bufa na fila e não lê mensagem até o fim.", dica: "Simpatia hoje é agilidade: sorria, mas sorria rápido.", espelho: "Hoje eu sou mais rápido que o motoboy." } },
  { voce: "Calmo", cor: "#7C9A6A", interno: "Lua em Touro",
    comoEsta: "As pessoas vão querer tempo para decidir: tocar, comparar e ter segurança antes de gastar.",
    dica: "Não pressione. Mostre a qualidade, dê espaço e deixe a pessoa sentir que fez uma boa escolha.",
    espelho: "Hoje eu dou tempo ao tempo.",
    apelido: "Sem Pressa",
    divertido: { comoEsta: "Pega, prova, pergunta o preço três vezes e diz que vai pensar.", dica: "Respira. Quem empurra hoje, perde a venda.", espelho: "Hoje eu tenho a paciência de uma tartaruga zen." } },
  { voce: "Bom de Papo", cor: "#C9A227", interno: "Lua em Gêmeos",
    comoEsta: "As pessoas vão querer conversar, perguntar de tudo e pesquisar antes de decidir.",
    dica: "Converse, mas conduza. Explique em poucas palavras, ofereça duas opções e ajude a decidir.",
    espelho: "Hoje eu quero conversar.",
    apelido: "Tagarela",
    divertido: { comoEsta: "Fala de tudo, menos do que veio comprar, e está \"só dando uma olhadinha\".", dica: "Entre no papo, mas traga a conversa de volta para a venda.", espelho: "Hoje eu converso até com o manequim." } },
  { voce: "Acolhedor", cor: "#6F8FAF", interno: "Lua em Câncer",
    comoEsta: "As pessoas vão estar mais sensíveis, levando as coisas para o lado pessoal e querendo se sentir cuidadas.",
    dica: "Cuide do tom de voz, chame pelo nome e mostre que você se lembra de quem chega.",
    espelho: "Hoje eu cuido de quem chega.",
    apelido: "Melindroso",
    divertido: { comoEsta: "Leva tudo para o lado pessoal e quer colo. Um \"não\" mais seco já magoa.", dica: "Fale macio, ofereça um cafezinho e escute a história inteira.", espelho: "Hoje eu sou um abraço em forma de gente." } },
  { voce: "Super Atencioso", cor: "#D29A3A", interno: "Lua em Leão",
    comoEsta: "As pessoas vão querer ser notadas, reconhecidas e tratadas como alguém especial.",
    dica: "Repare nos detalhes, elogie com sinceridade e dê aqueles minutos a mais de atenção.",
    espelho: "Hoje eu sou a pessoa mais atenciosa do mundo.",
    apelido: "Carente",
    divertido: { comoEsta: "Acordou, se olhou no espelho e pensou: alguém vai ter que reparar em mim.", dica: "Repare no cabelo, nos óculos, no sapato. Elogio sincero vende.", espelho: "Hoje eu elogio até o guarda-chuva do cliente." } },
  { voce: "Detalhista", cor: "#8C8579", interno: "Lua em Virgem",
    comoEsta: "As pessoas vão estar mais críticas, comparando, perguntando e reparando no que está fora do lugar.",
    dica: "Capriche na organização e na precisão. Se houver erro, não discuta: corrija rápido.",
    espelho: "Hoje eu capricho em cada detalhe.",
    apelido: "Chatinho",
    divertido: { comoEsta: "Acha a mancha, o fio solto e o erro de digitação na nota.", dica: "Confira tudo duas vezes antes de entregar.", espelho: "Hoje eu sou o rei da etiqueta alinhada." } },
  { voce: "Conselheiro", cor: "#B57A8A", interno: "Lua em Libra",
    comoEsta: "As pessoas vão estar gentis e educadas, sem brigar por desconto, mas com dificuldade de escolher.",
    dica: "Ajude a pesar os prós e contras e diga o que você recomendaria. Uma recomendação segura fecha a venda.",
    espelho: "Hoje eu ajudo a escolher.",
    apelido: "Educadinho",
    divertido: { comoEsta: "Simpático, não pede desconto, quer que você ganhe também… e não decide nunca.", dica: "Escolha junto com ele e dê aquele empurrãozinho gentil.", espelho: "Hoje eu sou o melhor amigo de todo indeciso." } },
  { voce: "Transparente", cor: "#6E5A7E", interno: "Lua em Escorpião",
    comoEsta: "As pessoas vão estar reservadas e desconfiadas, lendo nas entrelinhas e fugindo de promessa fácil.",
    dica: "Mostre preço, condição e prazo sem rodeio. Responda com calma e respeite o silêncio.",
    espelho: "Hoje eu mostro tudo, sem segredo.",
    apelido: "Desconfiado",
    divertido: { comoEsta: "Acha que tem pegadinha em tudo e lê até as letras miúdas.", dica: "Abra o jogo antes que ele pergunte.", espelho: "Hoje eu sou mais transparente que vidro de vitrine." } },
  { voce: "Inspirador", cor: "#D07A3A", interno: "Lua em Sagitário",
    comoEsta: "As pessoas vão estar animadas, abertas a novidades e prontas para se empolgar.",
    dica: "Conte uma boa história, mostre o que é novo e feche na hora, sem deixar para depois.",
    espelho: "Hoje eu entro no clima e fecho na hora.",
    apelido: "Animadão",
    divertido: { comoEsta: "Chega empolgado, promete voltar e indicar para todo mundo.", dica: "Aproveite o embalo: o \"depois eu volto\" hoje não volta.", espelho: "Hoje eu sou o animador de palco da loja." } },
  { voce: "Objetivo", cor: "#4F6B85", interno: "Lua em Capricórnio",
    comoEsta: "As pessoas vão estar focadas em resultado e custo-benefício, querendo saber quanto vale cada coisa.",
    dica: "Fale de números, prazos e garantias. Seriedade convence mais do que entusiasmo hoje.",
    espelho: "Hoje eu falo com números.",
    apelido: "Pão-duro",
    divertido: { comoEsta: "Faz conta de tudo e quer saber quanto vai render cada centavo.", dica: "Mostre a conta antes que ele faça.", espelho: "Hoje eu sou uma calculadora simpática." } },
  { voce: "Flexível", cor: "#4E8F8B", interno: "Lua em Aquário",
    comoEsta: "As pessoas vão querer fazer do seu jeito, pedir o que não está no padrão e fugir de regras.",
    dica: "Dê liberdade de escolha e explique o porquê das regras. Flexibilidade conquista.",
    espelho: "Hoje eu deixo escolher.",
    apelido: "Do Contra",
    divertido: { comoEsta: "Se você sugere azul, ele quer verde. E pede o que não está no cardápio.", dica: "Ofereça opções e deixe ele achar que a ideia foi dele.", espelho: "Hoje eu digo sim antes de dizer não." } },
  { voce: "Didático", cor: "#7F86B5", interno: "Lua em Peixes",
    comoEsta: "As pessoas vão estar cansadas ou dispersas, esquecendo o que pediram e mudando de ideia.",
    dica: "Simplifique, explique com calma e confirme tudo por escrito.",
    espelho: "Hoje eu explico com calma e confirmo tudo.",
    apelido: "Avoado",
    divertido: { comoEsta: "Esquece o que pediu, se perde no meio da conversa e muda de ideia três vezes.", dica: "Anote tudo e mande o resumo no WhatsApp.", espelho: "Hoje eu sou a agenda de todo mundo." } }
];
FILTROS.forEach((f) => {
  f.id = f.voce.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '-');
  f.nome = `Filtro do ${f.voce}`;
  f.curto = f.voce;
  f.texto = `${f.comoEsta} ${f.dica}`;
});

// Fases: cada dia pertence a um período do ciclo, com uma dica para ele.
export const FASES = {
  nova: { icone: '🌑', nome: 'Lua nova', periodo: 'Tempo de plantar',
    dica: 'Bom para definir intenções, planejar e começar com calma. Menos ação, mais clareza do que você quer.' },
  crescente: { icone: '🌓', nome: 'Quarto crescente', periodo: 'Tempo de agir',
    dica: 'Bom para dar os passos, insistir e ajustar o rumo. O que você plantou precisa de energia para crescer.' },
  cheia: { icone: '🌕', nome: 'Lua cheia', periodo: 'Tempo de mostrar e colher',
    dica: 'Bom para lançar, aparecer e celebrar resultados. As emoções ficam mais intensas: respire antes de reagir.' },
  minguante: { icone: '🌗', nome: 'Quarto minguante', periodo: 'Tempo de soltar',
    dica: 'Bom para terminar, organizar, limpar e descansar. Corte o que não serve mais antes de começar algo novo.' }
};

// Fração do ciclo (0 = nova, .25 = crescente, .5 = cheia, .75 = minguante) num instante
export function fracaoEm(fases, instante) {
  const i = fases.findLastIndex((f) => f.em <= instante);
  const a = fases[i], b = fases[i + 1];
  if (!a || !b) return null;
  const base = { nova: 0, crescente: 0.25, cheia: 0.5, minguante: 0.75 }[a.tipo];
  return (base + 0.25 * ((instante - a.em) / (b.em - a.em))) % 1;
}

// Desenho da fase (SVG), sem emoji
export function luaSVG(f, tamanho = 16) {
  const r = 44, c = 50, k = Math.cos(f * 2 * Math.PI), lado = f < 0.5 ? 1 : 0;
  const rx = Math.abs(k) * r, varredura = k > 0 ? 1 - lado : lado;
  const d = `M ${c} ${c - r} A ${r} ${r} 0 0 ${lado} ${c} ${c + r} A ${rx} ${r} 0 0 ${varredura} ${c} ${c - r} Z`;
  return `<svg viewBox="0 0 100 100" width="${tamanho}" height="${tamanho}" aria-hidden="true" style="vertical-align:middle"><circle cx="50" cy="50" r="44" fill="#2C3E50" opacity=".18"/>`
    + `<path d="${d}" fill="#C9A227"/><circle cx="50" cy="50" r="44" fill="none" stroke="#8A7A55" stroke-width="3"/></svg>`;
}

// Período do ciclo em que um instante está (última fase principal antes dele) e o ícone do dia
export function faseEm(fases, instante) {
  const i = fases.findLastIndex((f) => f.em <= instante);
  const atual = fases[i];
  const proxima = fases[i + 1];
  if (!atual) return null;
  const meio = { nova: '🌒', crescente: '🌔', cheia: '🌖', minguante: '🌘' }[atual.tipo];
  return { ...FASES[atual.tipo], tipo: atual.tipo, desde: atual.em, ate: proxima?.em, iconeDoDia: meio };
}

export const PAUSA_TEXTO = 'Um intervalo curto, a cada dois ou três dias, para parar. Não é hora de começar nada novo nem de tomar '
  + 'decisões importantes: cuide de você, descanse e termine o que já está em andamento.';

// Colunas: cada colunista publica o texto e/ou o vídeo do dia pela tela colunas.html.
// Coluna sem colunista aparece como "em breve".
export const COLUNAS = [
  {
    id: 'publico',
    quem: 'Atendo o público',
    exemplo: 'loja, shopping, salão, consultório, balcão',
    nome: 'Como está o seu público',
    colunista: 'Ana Lia',
    foto: 'fonts/Participante-Ana%20Lia.jpeg',
    para: 'Para quem atende gente: loja, shopping, salão, consultório, balcão.'
  },
  {
    id: 'negociar',
    quem: 'Faço vendas e negociações',
    exemplo: 'vendas longas, reuniões, propostas, contratos',
    nome: 'Hora de negociar', colunista: '', foto: '',
    para: 'Para vendas longas, reuniões, propostas e contratos.'
  },
  {
    id: 'sala',
    quem: 'Trabalho com alunos',
    exemplo: 'escola, sala de aula, cursos',
    nome: 'Clima da sala', colunista: '', foto: '',
    para: 'Para professoras e professores: como a turma tende a estar.'
  }
];

// Utilitários compartilhados pela página e pela tela da equipe
export const diaISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export async function carregarCeu(base = '') {
  const r = await fetch(`${base}calendario/lua.json?v=${diaISO(new Date())}`);
  const { mudancas, fases } = await r.json();
  return {
    mudancas: mudancas.map((m) => ({ pausa: new Date(m.pausa), entra: new Date(m.entra), filtro: FILTROS[m.signo] })),
    fases: (fases || []).map((f) => ({ tipo: f.tipo, em: new Date(f.em) }))
  };
}

// Filtro em vigor num instante
export function filtroEm(mudancas, instante) {
  const i = mudancas.findLastIndex((m) => m.entra <= instante);
  return { atual: mudancas[i], proxima: mudancas[i + 1], indice: i };
}
