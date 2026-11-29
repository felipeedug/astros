// Configuração da página "Hoje" (entreestrelas.com/hoje) e da tela da equipe (colunas.html).
//
// FILTROS: o "filtro" que as pessoas colocam para sair de casa no dia, como no Instagram (não é um tipo
// de cliente: o mesmo cliente muda de filtro de um dia para o outro).
// Internamente, cada filtro corresponde a um signo da Lua (índice 0 = Áries … 11 = Peixes, na ordem de
// calendario/lua.json). Para fora, só aparece o nome do filtro: nada de Lua nem signo.
// `apelido` é a versão irreverente, para os roteiros mais divertidos. Textos em RASCUNHO.

export const FILTROS = [
  { id: 'pressa', nome: 'Filtro da Pressa', curto: 'Pressa', apelido: 'o Apressadinho', cor: '#C8664B', interno: 'Lua em Áries',
    comoEsta: 'Impaciente, quer resposta rápida e se irrita com espera ou explicação longa.',
    dica: 'Seja direto: resolva primeiro e explique depois. Agilidade vale mais que simpatia hoje.' },
  { id: 'cautela', nome: 'Filtro da Cautela', curto: 'Cautela', apelido: 'o Sem Pressa', cor: '#7C9A6A', interno: 'Lua em Touro',
    comoEsta: 'Sem pressa para decidir, quer tocar, comparar e ter segurança antes de gastar.',
    dica: 'Não pressione. Mostre a qualidade, dê tempo e deixe a pessoa sentir que fez uma boa escolha.' },
  { id: 'conversa', nome: 'Filtro da Conversa', curto: 'Conversa', apelido: 'o Tagarela', cor: '#C9A227', interno: 'Lua em Gêmeos',
    comoEsta: 'Falante e curioso, pesquisa muito, se distrai fácil e muitas vezes está só olhando.',
    dica: 'Converse, mas conduza. Explique em poucas palavras, ofereça duas opções e ajude a decidir.' },
  { id: 'sensibilidade', nome: 'Filtro da Sensibilidade', curto: 'Sensibilidade', apelido: 'o Melindroso', cor: '#6F8FAF', interno: 'Lua em Câncer',
    comoEsta: 'Mais emotivo, leva as coisas para o lado pessoal e quer se sentir acolhido.',
    dica: 'Acolha. Chame pelo nome, cuide do tom de voz e mostre que você se lembra dele.' },
  { id: 'atencao', nome: 'Filtro da Atenção', curto: 'Atenção', apelido: 'o Carente', cor: '#D29A3A', interno: 'Lua em Leão',
    comoEsta: 'Quer ser notado, reconhecido e tratado como alguém especial.',
    dica: 'Repare nos detalhes e elogie com sinceridade. Atendimento personalizado faz toda a diferença.' },
  { id: 'exigencia', nome: 'Filtro da Exigência', curto: 'Exigência', apelido: 'o Chatinho', cor: '#8C8579', interno: 'Lua em Virgem',
    comoEsta: 'Crítico e detalhista, compara, pergunta e repara no que está fora do lugar.',
    dica: 'Capriche na organização e na precisão. Se houver erro, não discuta: corrija rápido.' },
  { id: 'cordialidade', nome: 'Filtro da Cordialidade', curto: 'Cordialidade', apelido: 'o Educadinho', cor: '#B57A8A', interno: 'Lua em Libra',
    comoEsta: 'Gentil e educado, evita conflito, não briga por desconto, mas demora para escolher.',
    dica: 'Ajude a pesar os prós e contras. Uma recomendação segura e gentil fecha a venda.' },
  { id: 'desconfianca', nome: 'Filtro da Desconfiança', curto: 'Desconfiança', apelido: 'o Desconfiado', cor: '#6E5A7E', interno: 'Lua em Escorpião',
    comoEsta: 'Reservado e intenso, lê nas entrelinhas e desconfia de promessa fácil.',
    dica: 'Seja transparente, mostre o que está por trás e respeite o silêncio. Não force.' },
  { id: 'entusiasmo', nome: 'Filtro do Entusiasmo', curto: 'Entusiasmo', apelido: 'o Animadão', cor: '#D07A3A', interno: 'Lua em Sagitário',
    comoEsta: 'Animado, aberto a novidades, promete voltar e indicar para todo mundo.',
    dica: 'Aproveite o embalo: inspire com uma boa história e feche na hora, sem deixar para depois.' },
  { id: 'objetividade', nome: 'Filtro da Objetividade', curto: 'Objetividade', apelido: 'o Pão-duro', cor: '#4F6B85', interno: 'Lua em Capricórnio',
    comoEsta: 'Focado em resultado e custo-benefício, quer saber quanto vai render.',
    dica: 'Fale de números, prazos e garantias. Seriedade e experiência convencem mais que entusiasmo.' },
  { id: 'independencia', nome: 'Filtro da Independência', curto: 'Independência', apelido: 'o Do Contra', cor: '#4E8F8B', interno: 'Lua em Aquário',
    comoEsta: 'Quer fazer do seu jeito, pede o que não está no padrão e não gosta de regra.',
    dica: 'Dê liberdade de escolha e explique o porquê das regras. Flexibilidade conquista.' },
  { id: 'dispersao', nome: 'Filtro da Dispersão', curto: 'Dispersão', apelido: 'o Avoado', cor: '#7F86B5', interno: 'Lua em Peixes',
    comoEsta: 'Cansado ou disperso, esquece o que pediu e muda de ideia no meio da conversa.',
    dica: 'Simplifique, tenha paciência e confirme tudo por escrito.' }
];
FILTROS.forEach((f) => { f.texto = `${f.comoEsta} ${f.dica}`; });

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
