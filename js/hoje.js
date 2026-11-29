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
  nova: { icone: '🌑', nome: 'Lua nova', periodo: 'Tempo de começar',
    dica: 'Abre o ciclo: fase de intenções e começos. Bom para iniciar um curso, um projeto ou uma nova rotina e para cuidar de si. Os resultados demoram a aparecer, então tenha paciência. Evite se prender ao passado.' },
  crescente: { icone: '🌓', nome: 'Quarto crescente', periodo: 'Tempo de agir',
    dica: 'A energia cresce e as coisas andam rápido. Bom para lançar, divulgar, negociar, fechar acordos e tomar a iniciativa. Evite ficar parado esperando.' },
  cheia: { icone: '🌕', nome: 'Lua cheia', periodo: 'Tempo de colher e aparecer',
    dica: 'O auge do ciclo: hora de colher e de se mostrar. Bom para eventos, celebrações e vendas, com as pessoas mais abertas. As emoções ficam intensas: evite decisões polêmicas e compras por impulso.' },
  minguante: { icone: '🌗', nome: 'Quarto minguante', periodo: 'Tempo de finalizar',
    dica: 'A luz diminui e o ciclo se encerra. Bom para concluir, organizar, fazer balanço, renegociar dívidas e descansar. Evite lançar novidades ou fazer grandes eventos.' }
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

// Vídeo de amostra no topo da página Hoje (link ou id do YouTube). Vazio = usa o vídeo mais recente
// publicado numa coluna; sem nenhum, aparece um pôster.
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
  nova: { titulo: "Hoje é dia de preparar", porque: "O ciclo está começando: é tempo de plantar, não de colher.", dica: "Pesquise o cliente, prepare a proposta e prospecte novos contatos. Evite fechar contrato hoje: plante a semente.", espelho: "Hoje eu planto.",
    divertido: { titulo: "Hoje é dia de stalkear o cliente", dica: "No LinkedIn, com elegância. Quem pesquisa hoje, fecha amanhã.", espelho: "Hoje eu sou o detetive das oportunidades." } },
  crescente: { titulo: "Hoje é dia de marcar reunião e apresentar projeto", porque: "O ciclo está crescendo: o que você leva adiante agora tende a ganhar força.", dica: "Marque reuniões, apresente propostas e faça follow-up. Bom momento para mostrar o projeto e criar interesse.", espelho: "Hoje eu apresento.",
    divertido: { titulo: "Hoje é dia de lotar a agenda", dica: "Reunião de manhã, apresentação à tarde e follow-up no café.", espelho: "Hoje minha agenda é um tetris." } },
  cheia: { titulo: "Hoje é dia de fechar negócio", porque: "O ciclo está no auge: é tempo de colher e mostrar resultados.", dica: "Bom para fechamento, assinatura e apresentação de resultados. As emoções ficam mais intensas: negocie com calma.", espelho: "Hoje eu fecho.",
    divertido: { titulo: "Hoje é dia da caneta", dica: "Contrato na mesa, caneta na mão.", espelho: "Hoje eu assino até o recibo do cafezinho." } },
  minguante: { titulo: "Hoje é dia de revisar e renegociar", porque: "O ciclo está terminando: é tempo de soltar e organizar.", dica: "Revise contratos, renegocie, cobre pendências e limpe o funil. Evite começar negociações novas agora.", espelho: "Hoje eu organizo e solto.",
    divertido: { titulo: "Hoje é dia de faxina no funil", dica: "Aquele lead que nunca responde? Hoje ele vai embora.", espelho: "Hoje eu desapego do lead fantasma." } }
};

// O conteúdo do dia para cada público (usado no quadro da página Hoje e nos roteiros-base)
export function conteudoDoDia(colunaId, ceu, instante, tom = 'serio') {
  const div = tom === 'divertido';
  const { atual, proxima, indice } = filtroEm(ceu.mudancas, instante);
  if (!atual) return null;
  const i = FILTROS.indexOf(atual.filtro);
  const fmt = (d) => d.toLocaleString('pt-BR', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  if (colunaId === 'negociar') {
    const fase = faseEm(ceu.fases, instante);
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
      ate: fase?.ate ? `Vale até ${fmt(fase.ate)}, quando começa um novo momento do ciclo.` : '',
      rotulos: ['O momento', 'O que fazer', 'Diga no espelho'], fase: fase?.tipo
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
    ate: `Vale até ${fmt(proxima.entra)}. Depois: ${div ? `o modo ${prox.apelido}` : `o filtro do ${prox.voce}`}.`,
    rotulos: ['Por quê', 'Como fazer', 'Diga no espelho'], filtroId: atual.filtro.id, indice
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
  negociar: copia(NEGOCIAR)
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
}
