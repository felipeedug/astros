// Configuração da página "Hoje" (entreestrelas.com/hoje) e da tela da equipe (colunas.html).
//
// FILTROS: o "filtro" que as pessoas colocam para sair de casa no dia, como no Instagram (não é um tipo
// de cliente: o mesmo cliente muda de filtro de um dia para o outro). Tom irreverente da coluna. Internamente, cada filtro corresponde
// a um signo da Lua (índice 0 = Áries … 11 = Peixes, na mesma ordem de calendario/lua.json).
// Para fora, só aparece o nome do filtro: nada de Lua nem signo. Textos em RASCUNHO.

export const FILTROS = [
  { id: 'apressadinho', nome: 'Filtro do Apressadinho', curto: 'Apressadinho', cor: '#F4A58A', interno: 'Lua em Áries',
    texto: 'Quer tudo para ontem, bufa na fila e não lê nada até o fim. Seja rápido e direto: resolva primeiro, explique depois.' },
  { id: 'sem-pressa', nome: 'Filtro do Sem Pressa', curto: 'Sem Pressa', cor: '#B9D9A6', interno: 'Lua em Touro',
    texto: 'Pega, prova, pergunta o preço três vezes e diz que vai pensar. Não empurre: deixe sentir a qualidade e dê tempo.' },
  { id: 'tagarela', nome: 'Filtro do Tagarela', curto: 'Tagarela', cor: '#F6DC86', interno: 'Lua em Gêmeos',
    texto: 'Fala de tudo, menos do que veio comprar, e ainda está "só dando uma olhadinha". Converse, mas conduza para a decisão.' },
  { id: 'melindroso', nome: 'Filtro do Melindroso', curto: 'Melindroso', cor: '#BFDCF0', interno: 'Lua em Câncer',
    texto: 'Leva tudo para o lado pessoal e quer colo. Um tom de voz mais seco já magoa: acolha, chame pelo nome, tenha paciência.' },
  { id: 'carente', nome: 'Filtro do Carente', curto: 'Carente', cor: '#F3C55E', interno: 'Lua em Leão',
    texto: 'Quer atenção, quer ser notado e elogiado. Repare nele, fale dele, faça ele se sentir o cliente mais especial do dia.' },
  { id: 'chatinho', nome: 'Filtro do Chatinho', curto: 'Chatinho', cor: '#D8CDBD', interno: 'Lua em Virgem',
    texto: 'Acha o defeito, a mancha e o erro de digitação. Capriche na organização, confira tudo e não discuta: corrija.' },
  { id: 'educadinho', nome: 'Filtro do Educadinho', curto: 'Educadinho', cor: '#F1C3D5', interno: 'Lua em Libra',
    texto: 'Gentil, simpático, não briga por desconto e quer que você ganhe também. Só demora para escolher: ajude a decidir.' },
  { id: 'desconfiado', nome: 'Filtro do Desconfiado', curto: 'Desconfiado', cor: '#CDA6CB', interno: 'Lua em Escorpião',
    texto: 'Acha que tem pegadinha em tudo e lê nas entrelinhas. Seja transparente, mostre o que está por trás e não force a venda.' },
  { id: 'animadao', nome: 'Filtro do Animadão', curto: 'Animadão', cor: '#F8B878', interno: 'Lua em Sagitário',
    texto: 'Chega empolgado, adora novidade, promete voltar e indicar para todo mundo. Aproveite o embalo e feche agora.' },
  { id: 'pao-duro', nome: 'Filtro do Pão-duro', curto: 'Pão-duro', cor: '#B7C5D3', interno: 'Lua em Capricórnio',
    texto: 'Faz conta de tudo e quer saber quanto vai render. Fale de resultado, prazo e custo-benefício, sem enrolação.' },
  { id: 'do-contra', nome: 'Filtro do Do Contra', curto: 'Do Contra', cor: '#A6DAD6', interno: 'Lua em Aquário',
    texto: 'Se você sugere azul, ele quer verde. Pede o que não está no cardápio. Dê liberdade de escolha e evite regra sem explicação.' },
  { id: 'avoado', nome: 'Filtro do Avoado', curto: 'Avoado', cor: '#C9C4EE', interno: 'Lua em Peixes',
    texto: 'Esquece o que pediu, se perde no meio da conversa e muda de ideia. Simplifique, tenha paciência e confirme tudo por escrito.' }
];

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
    nome: 'Como está o seu público',
    colunista: 'Ana Lia',
    foto: 'fonts/Participante-Ana%20Lia.jpeg',
    para: 'Para quem atende gente: loja, shopping, salão, consultório, balcão.'
  },
  { id: 'negociar', nome: 'Hora de negociar', colunista: '', foto: '', para: 'Para vendas longas, reuniões, propostas e contratos.' },
  { id: 'sala', nome: 'Clima da sala', colunista: '', foto: '', para: 'Para professoras e professores: como a turma tende a estar.' }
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
