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

// Ícones das fases (desenho de linha, herda a cor do texto): prancheta, gráfico subindo, troféu, lupa e bateria
const icone = (d) => `<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICONES = {
  prancheta: icone('<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h.01M13 12h3M9 16h.01M13 16h3"/>'),
  grafico: icone('<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'),
  trofeu: icone('<path d="M8 21h8M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H5a2 2 0 0 0 0 4h2M17 6h2a2 2 0 0 1 0 4h-2"/>'),
  lupa: icone('<circle cx="10" cy="10" r="7"/><path d="M21 21l-6-6"/><path d="M7 10l2 2 4-4"/>'),
  bateria: icone('<rect x="3" y="7" width="15" height="10" rx="2"/><path d="M21 11v2"/><path d="M11 8.5l-2 3.5h3l-2 3.5"/>')
};

// Fases: cada dia pertence a uma fase do ciclo (cerca de uma semana cada), com uma dica para ela.
// Para fora aparecem só `titulo`, `simbolo`, `favorece` e `dica` (linguagem de negócio, sem Lua).
// `nome` é o nome interno (telas da equipe) e `periodo` é usado nos roteiros.
export const FASES = {
  nova: { titulo: 'Planejamento', simbolo: ICONES.prancheta, cor: '#5B7FA6', fundo: '#EAF0F6', icone: '🌑', nome: 'Lua nova', periodo: 'Tempo de começar',
    favorece: 'Definir metas, preparar propostas, iniciar projetos e negociações que vão durar.',
    dica: 'Depois do Dia de Recarga, é fase de definir metas e começar. Bom para iniciar um projeto, um curso ou uma nova rotina e para preparar o terreno de negociações longas. Os resultados demoram a aparecer: tenha paciência. Evite se prender ao que já passou.' },
  crescente: { titulo: 'Expansão', simbolo: ICONES.grafico, cor: '#5E8A55', fundo: '#EDF3E8', icone: '🌓', nome: 'Quarto crescente', periodo: 'Tempo de agir',
    favorece: 'Agir, divulgar, lançar, apresentar propostas, avançar nas negociações.',
    dica: 'A energia cresce e as coisas andam rápido. Bom para lançar, divulgar, negociar, fechar acordos e tomar a iniciativa. Evite ficar parado esperando.' },
  cheia: { titulo: 'Resultados', simbolo: ICONES.trofeu, cor: '#B8902A', fundo: '#FAF1D9', icone: '🌕', nome: 'Lua cheia', periodo: 'Tempo de ver os resultados',
    favorece: 'Ver a resposta do que foi feito, fechar negócios, vender, aparecer, celebrar.',
    dica: 'O ponto alto do ciclo: hora de ver os resultados e de se mostrar. Bom para fechar negócios, eventos e vendas, com as pessoas mais abertas. Os ânimos ficam intensos: evite decisões polêmicas e compras por impulso.' },
  minguante: { titulo: 'Revisão', simbolo: ICONES.lupa, cor: '#8E6A86', fundo: '#F3ECF2', icone: '🌗', nome: 'Quarto minguante', periodo: 'Tempo de revisar e concluir',
    favorece: 'Concluir o que ficou pendente, revisar o que não deu certo, renegociar, organizar e descansar.',
    dica: 'O ciclo vai se encerrando: hora de revisar e concluir. Assine o que já foi acertado e conclua as entregas. A proposta que não foi aceita merece ser revista com calma, para voltar ao cliente no próximo Planejamento. Bom também para fazer balanço, renegociar dívidas e descansar. Evite começar negociações novas ou lançar novidades.' }
};
Object.entries(FASES).forEach(([tipo, f]) => { f.tipo = tipo; });
FASES.nova.comeca = 'começa o Planejamento';
FASES.crescente.comeca = 'começa a Expansão';
FASES.cheia.comeca = 'começam os Resultados';
FASES.minguante.comeca = 'começa a Revisão';

// A diferença entre fase e filtro, numa frase
export const FASE_E_FILTRO = 'As fases do ciclo duram cerca de uma semana e servem para decisões e negociações mais longas. '
  + 'O filtro muda a cada dois ou três dias e é para o dia a dia: como as pessoas tendem a chegar.';

// Dia de Recarga: as primeiras 24 horas do Planejamento, para não fazer nada
export const RECARGA = {
  titulo: 'Dia de Recarga', simbolo: ICONES.bateria, cor: '#5B7FA6',
  texto: 'O primeiro dia do Planejamento é para recarregar. Se puder, fique em casa e descanse: não comece nada, não decida nada, '
    + 'não marque reunião importante. A energia para planejar e começar vem a partir do dia seguinte.'
};
const DIA = 86400000;
// Dia de Recarga em vigor num instante (ou null)
export function recargaEm(fases, instante) {
  const f = fases.findLast((x) => x.tipo === 'nova' && x.em <= instante);
  return f && instante < new Date(f.em.getTime() + DIA) ? { desde: f.em, ate: new Date(f.em.getTime() + DIA) } : null;
}
// Todos os Dias de Recarga que tocam um intervalo
export function recargasEntre(fases, ini, fim) {
  return fases.filter((x) => x.tipo === 'nova' && x.em < fim && x.em.getTime() + DIA > ini)
    .map((x) => ({ desde: x.em, ate: new Date(x.em.getTime() + DIA) }));
}

// Datas por extenso, para dizer até quando algo vale: "segunda, 7/12, às 12h06"
export const horaH = (d) => `${d.getHours()}h${String(d.getMinutes()).padStart(2, '0')}`;
export const asHora = (d) => `${d.getHours() <= 1 ? 'à' : 'às'} ${horaH(d)}`;
export const diaCurto = (d) => `${d.getDate()}/${d.getMonth() + 1}`;
export const semana = (d) => d.toLocaleDateString('pt-BR', { weekday: 'long' }).replace('-feira', '');
export const diaHora = (d) => `${semana(d)}, ${diaCurto(d)}, ${asHora(d)}`;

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

// ----- Marca da fonte: no fim de cada texto interpretativo, um desenho pequeno de onde vem a leitura
// (a Lua no signo, para os filtros; a fase da Lua, para as fases). Sem texto visível: o nome
// ("Lua em Escorpião") só aparece ao passar o dedo ou o mouse.
// Os símbolos usam a fonte Astrovida (fonts/astrovida.TTF), a mesma da mandala do Mapa da Vida:
// nela a Lua é o caractere 0xA1 e os signos vão de 0xF4 (Áries) a 0xFF (Peixes), como em app.js.
const LUA_ASTROVIDA = String.fromCharCode(0xA1);
const SIGNOS_ASTROVIDA = Array.from({ length: 12 }, (_, i) => String.fromCharCode(0xF4 + i));
const marca = (nome, desenho, extra = '') => `<span class="fonte${extra}" role="img" tabindex="0" aria-label="${nome}" title="${nome}" data-nome="${nome}">${desenho}</span>`;
export function fonteFiltro(filtro) {
  const i = FILTROS.indexOf(filtro);
  return i < 0 ? '' : marca(filtro.interno, `${LUA_ASTROVIDA}${SIGNOS_ASTROVIDA[i]}`, ' astrovida');
}
const FRACAO_FASE = { nova: 0, crescente: 0.25, cheia: 0.5, minguante: 0.75 };
export function fonteFase(tipo) {
  return FASES[tipo] ? marca(FASES[tipo].nome, luaSVG(FRACAO_FASE[tipo], 13)) : '';
}

// Período do ciclo em que um instante está (última fase principal antes dele) e o ícone do dia
export function faseEm(fases, instante) {
  const i = fases.findLastIndex((f) => f.em <= instante);
  const atual = fases[i];
  const proxima = fases[i + 1];
  if (!atual) return null;
  const meio = { nova: '🌒', crescente: '🌔', cheia: '🌖', minguante: '🌘' }[atual.tipo];
  return { ...FASES[atual.tipo], tipo: atual.tipo, desde: atual.em, ate: proxima?.em, seguinte: proxima ? FASES[proxima.tipo] : null, iconeDoDia: meio };
}

// Topo da página Hoje: mostra o vídeo mais recente publicado numa coluna. Este vídeo de amostra
// (link ou id do YouTube) só aparece quando ainda não há nenhum; vazio = aparece um pôster.
export const VIDEO_AMOSTRA = 'https://youtube.com/shorts/tRtIDpZbl6g';

export const PAUSA_TEXTO = 'Um intervalo curto, a cada dois ou três dias, para parar. Não é hora de começar nada novo nem de tomar '
  + 'decisões importantes: cuide de você, descanse e termine o que já está em andamento.';

// Colunas: cada colunista publica o texto e/ou o vídeo do dia pela tela colunas.html.
// Coluna sem colunista aparece como "em breve".
export const COLUNAS = [
  {
    id: 'publico',
    quem: 'Atendo o público',
    exemplo: 'loja, shopping, salão, consultório, balcão',
    nome: 'Esteja pronto para o seu cliente',
    colunista: 'Ana Lia',
    foto: 'fonts/Participante-Ana%20Lia.jpeg',
    para: 'Para quem atende gente: loja, shopping, salão, consultório, balcão.'
  },
  {
    id: 'negociar',
    quem: 'Faço vendas e negociações',
    exemplo: 'vendas longas, reuniões, propostas, contratos',
    nome: 'Esteja pronto para negociar', colunista: '', foto: '',
    para: 'Para vendas longas, reuniões, propostas e contratos.'
  },
  {
    id: 'sala',
    quem: 'Trabalho com alunos',
    exemplo: 'escola, sala de aula, cursos',
    nome: 'Esteja pronto para a sua aula', colunista: '', foto: '',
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

// ----- Coluna "Clima da sala": o filtro de quem ensina (mesma ordem dos FILTROS / signos)
export const SALA = [
  { voce: "Firme", comoEsta: "A turma vai estar agitada e impaciente, querendo tudo rápido e com dificuldade de esperar a vez.", dica: "Instruções curtas, combinados claros logo no início e atividades dinâmicas. Firmeza com calma, sem gritar.", espelho: "Hoje eu conduzo com firmeza e calma.",
    apelido: "Foguete", divertido: { comoEsta: "Ninguém para quieto na cadeira e todo mundo quer ser o primeiro.", dica: "Canaliza a energia: quem termina primeiro ajuda o colega.", espelho: "Hoje eu sou o maestro do caos." } },
  { voce: "Paciente", comoEsta: "A turma vai estar mais lenta, com preguiça de começar e resistente a novidades.", dica: "Retome o que já conhecem antes de trazer o novo, use exemplos concretos e dê tempo para cada etapa.", espelho: "Hoje eu respeito o ritmo da turma.",
    apelido: "Mais Cinco Minutinhos", divertido: { comoEsta: "Todo mundo pede mais cinco minutinhos para começar.", dica: "Começa pelo fácil e deixa o difícil para quando aquecer.", espelho: "Hoje eu sou paciente como instrutor de autoescola." } },
  { voce: "Dinâmico", comoEsta: "Muita conversa paralela, curiosidade e atenção curta.", dica: "Varie as atividades, faça perguntas, proponha debates em dupla e traga a conversa para o conteúdo.", espelho: "Hoje eu transformo a conversa em aula.",
    apelido: "Rádio", divertido: { comoEsta: "A conversa paralela tem mais audiência que a sua aula.", dica: "Entra na conversa e puxa para o tema, com pergunta-relâmpago.", espelho: "Hoje eu falo mais alto que o intervalo." } },
  { voce: "Acolhedor", comoEsta: "Os alunos vão estar mais sensíveis e emotivos, magoando-se por pouco.", dica: "Acolha antes de ensinar: cuide do tom de voz, elogie em público e corrija em particular.", espelho: "Hoje eu acolho antes de ensinar.",
    apelido: "Coração Mole", divertido: { comoEsta: "Qualquer bronca vira drama e qualquer elogio vira abraço.", dica: "Fala macio e lembra do nome de cada um.", espelho: "Hoje eu sou colo e lousa ao mesmo tempo." } },
  { voce: "Mestre de Cerimônias", comoEsta: "Os alunos vão querer aparecer, ser notados e disputar o protagonismo.", dica: "Dê palco: apresentações, papéis de liderança e elogios específicos. Quem não for visto vai chamar atenção do jeito errado.", espelho: "Hoje eu vejo cada aluno.",
    apelido: "Celebridade", divertido: { comoEsta: "Todo mundo quer ser o protagonista da aula, inclusive o do fundão.", dica: "Distribui microfone: cada um tem o seu minuto de fama.", espelho: "Hoje eu distribuo holofote para todo mundo." } },
  { voce: "Organizado", comoEsta: "A turma vai estar mais crítica, questionando regras, critérios de nota e até os erros do professor.", dica: "Chegue com a aula bem estruturada, critérios claros e material revisado. Se errar, admita e corrija.", espelho: "Hoje eu chego preparado nos detalhes.",
    apelido: "Fiscal", divertido: { comoEsta: "Vão achar o erro de digitação no seu slide antes de você.", dica: "Revisa o material e transforma a crítica em participação.", espelho: "Hoje meu slide não tem nem vírgula fora do lugar." } },
  { voce: "Mediador", comoEsta: "A turma vai estar mais tranquila e cooperativa, boa para trabalhos em grupo, mas indecisa.", dica: "Proponha atividades em grupo e ajude a decidir com opções claras e prazos curtos.", espelho: "Hoje eu construo junto.",
    apelido: "Diplomata", divertido: { comoEsta: "Ninguém briga, mas ninguém escolhe o tema do trabalho.", dica: "Dá duas opções e um cronômetro.", espelho: "Hoje eu sou o juiz de paz da sala." } },
  { voce: "Justo", comoEsta: "O clima vai estar mais tenso: alunos intensos, desconfiados e sensíveis a qualquer injustiça.", dica: "Seja coerente e transparente nas regras, evite expor alguém na frente da turma e resolva conflitos em particular.", espelho: "Hoje eu sou justo com todos.",
    apelido: "Detetive", divertido: { comoEsta: "Desconfiam até da prova surpresa que nem existe.", dica: "Mostra as regras do jogo antes de começar.", espelho: "Hoje eu não deixo pista de pegadinha." } },
  { voce: "Inspirador", comoEsta: "A turma vai estar animada e curiosa, com vontade de ir além do conteúdo.", dica: "Conte histórias, traga exemplos do mundo real e proponha desafios. Bom dia para projetos e saídas do roteiro.", espelho: "Hoje eu inspiro.",
    apelido: "Excursão", divertido: { comoEsta: "A cabeça de todo mundo já está no passeio do fim do ano.", dica: "Transforma a aula numa viagem: história, mapa e desafio.", espelho: "Hoje minha aula é uma aventura." } },
  { voce: "Objetivo", comoEsta: "A turma vai estar mais séria e focada em nota e resultado.", dica: "Bom dia para conteúdo pesado, revisão e prova. Seja objetivo e mostre para que serve o que você ensina.", espelho: "Hoje eu mostro para que serve.",
    apelido: "Concurseiro", divertido: { comoEsta: "Só querem saber se isso cai na prova.", dica: "Diz que cai. E mostra por quê.", espelho: "Hoje tudo cai na prova." } },
  { voce: "Aberto", comoEsta: "Os alunos vão estar questionadores, querendo fazer do próprio jeito e com ideias fora da caixa.", dica: "Abra espaço para opinião e criatividade e explique o porquê das regras. Proibir sem explicar vira guerra.", espelho: "Hoje eu escuto as ideias novas.",
    apelido: "Revolucionário", divertido: { comoEsta: "Questionam a regra, o horário e a existência da chamada.", dica: "Deixa a turma propor e combina junto.", espelho: "Hoje eu negocio até a chamada." } },
  { voce: "Didático", comoEsta: "A turma vai estar cansada e distraída, com a cabeça longe.", dica: "Use imagens, música e atividades práticas, repita as instruções e confirme se todos entenderam.", espelho: "Hoje eu explico de novo, com carinho.",
    apelido: "Sonhador", divertido: { comoEsta: "Metade da turma está sonhando acordada.", dica: "Traz para o concreto: mão na massa e instrução no quadro.", espelho: "Hoje eu repito sem perder a paciência." } }
];

// ----- Coluna "Hora de negociar": vendas longas seguem o momento do ciclo e as Janelas de Pausa
export const NEGOCIAR = {
  nova: { titulo: "Hoje é dia de preparar", porque: "O ciclo está começando: é tempo de preparar, não de fechar.", dica: "Pesquise o cliente, prepare a proposta e prospecte novos contatos. Evite fechar contrato hoje: prepare o terreno.", espelho: "Hoje eu preparo.",
    divertido: { titulo: "Hoje é dia de stalkear o cliente", dica: "No LinkedIn, com elegância. Quem pesquisa hoje, fecha amanhã.", espelho: "Hoje eu sou o detetive das oportunidades." } },
  crescente: { titulo: "Hoje é dia de marcar reunião e apresentar projeto", porque: "O ciclo está crescendo: o que você leva adiante agora tende a ganhar força.", dica: "Marque reuniões, apresente propostas e faça follow-up. Bom momento para mostrar o projeto e criar interesse.", espelho: "Hoje eu apresento.",
    divertido: { titulo: "Hoje é dia de lotar a agenda", dica: "Reunião de manhã, apresentação à tarde e follow-up no café.", espelho: "Hoje minha agenda é um tetris." } },
  cheia: { titulo: "Hoje é dia de fechar negócio", porque: "O ciclo está no ponto alto: é tempo de ver e mostrar resultados.", dica: "Bom para fechamento, assinatura e apresentação de resultados. As emoções ficam mais intensas: negocie com calma.", espelho: "Hoje eu fecho.",
    divertido: { titulo: "Hoje é dia da caneta", dica: "Contrato na mesa, caneta na mão.", espelho: "Hoje eu assino até o recibo do cafezinho." } },
  minguante: { titulo: "Hoje é dia de revisar e renegociar", porque: "O ciclo está terminando: é tempo de revisar e concluir.", dica: "Revise contratos, renegocie, cobre pendências e limpe o funil. Proposta recusada? Ajuste agora e reapresente no Planejamento. Evite começar negociações novas agora.", espelho: "Hoje eu organizo e solto.",
    divertido: { titulo: "Hoje é dia de faxina no funil", dica: "Aquele lead que nunca responde? Hoje ele vai embora.", espelho: "Hoje eu desapego do lead fantasma." } }
};

// O conteúdo do dia para cada público (usado no quadro da página Hoje e nos roteiros-base)
export function conteudoDoDia(colunaId, ceu, instante, tom = 'serio') {
  const div = tom === 'divertido';
  const { atual, proxima, indice } = filtroEm(ceu.mudancas, instante);
  if (!atual) return null;
  const i = FILTROS.indexOf(atual.filtro);
  if (colunaId === 'negociar') {
    const fase = faseEm(ceu.fases, instante);
    const recarga = recargaEm(ceu.fases, instante);
    if (recarga) {
      return {
        chamada: 'Hoje é Dia de Recarga', destaque: '',
        porque: 'É o primeiro dia do Planejamento, um novo ciclo começando. Hoje não é dia de negociar.',
        como: 'Não marque reunião nem fechamento. Se puder, descanse e deixe a agenda leve: amanhã começa o tempo de preparar.',
        espelho: div ? 'Hoje eu recarrego a bateria.' : 'Hoje eu recarrego.',
        vale: `Vale até ${diaHora(recarga.ate)}`, depois: 'Depois: a fase de Planejamento.',
        ate: `Vale até ${diaHora(recarga.ate)}. Depois: a fase de Planejamento.`,
        rotulos: ['O momento', 'O que fazer', 'Diga no espelho'], fase: 'recarga', fonte: fonteFase('nova')
      };
    }
    const n = NEGOCIAR[fase?.tipo || 'crescente'];
    const ini = new Date(instante); ini.setHours(0, 0, 0, 0);
    const fim = new Date(ini.getTime() + 86400000);
    const pausas = ceu.mudancas.filter((m) => m.pausa < fim && m.entra > ini);
    const hora = (d) => d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const aviso = pausas.length
      ? ` Atenção: hoje tem Janela de Pausa ${pausas.map((m) => `${m.pausa < ini ? 'até' : `das ${hora(m.pausa)} às`} ${m.entra >= fim ? 'o fim do dia' : hora(m.entra)}`).join(' e ')}. Não marque fechamento nem assinatura nesse intervalo.`
      : ' Hoje não tem Janela de Pausa: o dia todo está livre para reuniões.';
    return {
      chamada: div ? n.divertido.titulo : n.titulo, destaque: '',
      porque: n.porque, como: (div ? n.divertido.dica : n.dica) + aviso, espelho: div ? n.divertido.espelho : n.espelho,
      vale: fase?.ate ? `Fase de ${fase.titulo}: vale até ${diaHora(fase.ate)}` : '',
      depois: fase?.seguinte ? `Depois: a fase de ${fase.seguinte.titulo}.` : '',
      ate: fase?.ate ? `Fase de ${fase.titulo}: vale até ${diaHora(fase.ate)}. Depois: a fase de ${fase.seguinte.titulo}.` : '',
      rotulos: ['O momento', 'O que fazer', 'Diga no espelho'], fase: fase?.tipo, fonte: fonteFase(fase?.tipo)
    };
  }
  const base = colunaId === 'sala' ? SALA[i] : atual.filtro;
  const prox = colunaId === 'sala' ? SALA[FILTROS.indexOf(proxima.filtro)] : proxima.filtro;
  const t = div ? base.divertido : base;
  const quem = colunaId === 'sala' ? 'a turma' : 'o seu cliente';
  return {
    chamada: div ? `Hoje ${quem} acordou no modo` : 'Hoje é dia de usar o filtro do',
    destaque: div ? base.apelido : base.voce,
    porque: t.comoEsta, como: t.dica, espelho: t.espelho,
    desde: atual.entra, ateData: proxima.entra, pausaAntes: proxima.pausa,
    vale: `Vale até ${diaHora(proxima.entra)}`,
    depois: `Depois: ${div ? `o modo ${prox.apelido}` : `o filtro do ${prox.voce}`}.`,
    ate: `Vale até ${diaHora(proxima.entra)}. Depois: ${div ? `o modo ${prox.apelido}` : `o filtro do ${prox.voce}`}.`,
    rotulos: ['Por quê', 'Como fazer', 'Diga no espelho'], filtroId: atual.filtro.id, indice, fonte: fonteFiltro(atual.filtro)
  };
}

// Roteiro-base gerado a partir do conteúdo do dia (quando a biblioteca não tem um roteiro para o filtro)
export function roteiroBase(colunaId, c, tom = 'serio') {
  const titulo = c.destaque ? `${c.chamada} ${c.destaque}` : c.chamada;
  const gancho = colunaId === 'negociar'
    ? (tom === 'divertido' ? `"${titulo}!"` : '"Antes de marcar a sua próxima reunião, olha só como está o dia."')
    : colunaId === 'sala'
      ? (tom === 'divertido' ? '"Professor, professora: prepara o coração, que hoje a turma acordou diferente."' : '"Você já percebeu que tem dias em que a turma chega completamente diferente?"')
      : (tom === 'divertido' ? '"Se hoje o seu cliente chegar estranho, não é com você. É o filtro do dia."' : '"Você já percebeu que tem dias em que os clientes chegam diferentes?"');
  return [
    `GANCHO (3 segundos):\n${gancho}`,
    `O DIA:\n"${titulo}. ${c.porque}"`,
    `A DICA:\n"${c.como}"`,
    `ESPELHO:\n"Olha no espelho e fala: ${c.espelho.replace(/\.$/, '').toLowerCase()}."`,
    'CHAMADA:\n"A dica de todo dia está em entreestrelas.com/hoje."'
  ].join('\n\n');
}

// ----- Ajustes de texto feitos pela equipe (supabase/044, tela filtros.html)
// O texto original fica aqui no código; o banco guarda só o que a equipe alterou.
const copia = (x) => JSON.parse(JSON.stringify(x));
export const ORIGINAL = {
  filtros: copia(FILTROS.map(({ voce, comoEsta, dica, espelho, apelido, divertido }) => ({ voce, comoEsta, dica, espelho, apelido, divertido }))),
  sala: copia(SALA),
  negociar: copia(NEGOCIAR),
  fases: Object.fromEntries(Object.entries(FASES).map(([k, { titulo, favorece, dica }]) => [k, { titulo, favorece, dica }])),
  recarga: { titulo: RECARGA.titulo, texto: RECARGA.texto }
};
function mesclar(alvo, extra) {
  Object.entries(extra || {}).forEach(([chave, valor]) => {
    if (valor && typeof valor === 'object' && !Array.isArray(valor)) { alvo[chave] = alvo[chave] || {}; mesclar(alvo[chave], valor); }
    else if (typeof valor === 'string' && valor.trim()) alvo[chave] = valor.trim();
  });
}
export function aplicarAjustes(ajustes) {
  if (!ajustes) return;
  Object.entries(ajustes.filtros || {}).forEach(([i, a]) => {
    const f = FILTROS[i];
    if (!f) return;
    mesclar(f, a);
    f.nome = `Filtro do ${f.voce}`; f.curto = f.voce; f.texto = `${f.comoEsta} ${f.dica}`;
  });
  Object.entries(ajustes.sala || {}).forEach(([i, a]) => { if (SALA[i]) mesclar(SALA[i], a); });
  Object.entries(ajustes.negociar || {}).forEach(([k, a]) => { if (NEGOCIAR[k]) mesclar(NEGOCIAR[k], a); });
  Object.entries(ajustes.fases || {}).forEach(([k, a]) => { if (FASES[k]) mesclar(FASES[k], a); });
  mesclar(RECARGA, ajustes.recarga);
}
// Todos os textos como estão agora, já com os ajustes: é o que fica guardado por data (supabase/147, js/hoje-publicado.js).
// Para melhorar um texto, use a tela filtros.html, e não este arquivo: é ela que registra a data da mudança.
const doFiltro = ({ voce, comoEsta, dica, espelho, apelido, divertido }) => ({ voce, comoEsta, dica, espelho, apelido, divertido });
export const textosEmVigor = () => copia({ filtros: FILTROS.map(doFiltro), sala: SALA.map(doFiltro), negociar: NEGOCIAR,
  fases: Object.fromEntries(Object.entries(FASES).map(([k, { titulo, favorece, dica }]) => [k, { titulo, favorece, dica }])),
  recarga: { titulo: RECARGA.titulo, texto: RECARGA.texto } });
