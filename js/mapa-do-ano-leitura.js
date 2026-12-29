// Mapa do Ano: transforma o cálculo (mapa-do-ano-calculo.js) em leitura. Sem tela: devolve capítulos,
// cada um com blocos { casa, titulo, sub, datas, paragrafos, fontes }. Nada de signo, planeta, casa ou aspecto
// nos parágrafos: de onde veio cada um fica em `fontes` (mesma ordem), que a tela mostra em símbolos, bem pequeno.
// textos = data/interpretations-ano.json · resumos = summaries.houseSigns de data/interpretations.json
// chaves = data/sun-ascendant-interpretations.json (a chave de cada Sol com ascendente)
// nomesDaVida = mapLifeAreas (app.js), para ligar cada área ao Mapa da Vida.

import { REGENTES } from './mapa-do-ano-calculo.js?v=20261221o';

const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const minuscula = (t) => t.charAt(0).toLowerCase() + t.slice(1);
const formato = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' });
export const dataPorExtenso = (ms) => formato.format(new Date(ms)).replace(/^1 de /, '1º de ');
const periodo = (de, ate) => {
  const [a, b] = [dataPorExtenso(de), dataPorExtenso(ate)];
  return `${a.slice(-4) === b.slice(-4) ? a.slice(0, -8) : a} a ${b}`;
};
// Nomes curtos, só para caber na roda das 12 áreas
const AREAS_CURTAS = ['Atitudes', 'Dinheiro', 'Aprender', 'Família', 'Afetos', 'Rotina', 'Relações', 'Crises', 'Fé', 'Carreira', 'Amigos', 'Interior'];
const mesCurto = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'America/Sao_Paulo' });
const mesEAno = (ms) => `${mesCurto.format(new Date(ms)).replace('.', '')}/${dataPorExtenso(ms).slice(-2)}`;
const juntar = (lista, entre = ', ', ultimo = ' e ') => (lista.length < 2 ? lista.join('') : `${lista.slice(0, -1).join(entre)}${ultimo}${lista[lista.length - 1]}`);
const SIGNO_DO_SINAL = { Gêmeos: 2, Câncer: 3, Capricórnio: 9, Aquário: 10 };
const PLANETA_DO_SINAL = { Saturno: 'Saturn', Mercúrio: 'Mercury', Urano: 'Uranus', Júpiter: 'Jupiter', Vênus: 'Venus', Marte: 'Mars' };
const paraFora = { conjuncao: 'encontro', sextil: 'facil', trigono: 'facil', quadratura: 'tenso', oposicao: 'tenso' };

// As notações (pedido do Felipe: como no Mapa da Vida). Cada fonte é uma lista de passos, e cada passo, uma
// lista de peças. A letra diz o mapa: N = nascimento, A = ano, T = trânsito (o céu ao longo do ano).
const P = (planeta, signo) => ({ planeta, signo });
const C = (casa) => ({ casa });
const S = (signo) => ({ signo });
const X = (aspecto) => ({ aspecto });
const R = { volta: true };
const N = (...pecas) => [{ mapa: 'N' }, ...pecas];
const A = (...pecas) => [{ mapa: 'A' }, ...pecas];
const T = (...pecas) => [{ mapa: 'T' }, ...pecas];
const com = (texto, ...passos) => (texto ? { texto, fonte: passos.filter(Boolean) } : null);
const TENSOS = ['quadratura', 'oposicao'];
const FACEIS = ['sextil', 'trigono'];
// Os aspectos que pesaram, do mais exato ao mais largo (no máximo três, para caber)
const porAspecto = (estado, tipos) => [...estado.aspectos].filter((a) => tipos.includes(a.tipo)).sort((a, b) => a.orbe - b.orbe).slice(0, 3)
  .map((a) => [...A(P(estado.planeta), X(a.tipo)), ...N(P(a.com))]);
const pesaram = { bem: FACEIS, mal: TENSOS, misto: [...FACEIS, ...TENSOS], nenhum: [] };

export function montarLeitura(r, { textos, resumos, nomesDaVida, chaves }) {
  const usados = new Set();
  // Uma frase não aparece duas vezes na mesma leitura.
  const umaVez = (texto) => { if (!texto || usados.has(texto)) return null; usados.add(texto); return texto; };
  const metades = (signo, casa) => {
    const [primeira, segunda] = resumos[`${signo}:${casa}`].replace(/\*\*/g, '').split('. Portanto, ');
    return { voce: `${primeira}.`, conselho: segunda };
  };
  const area = (casa) => textos.areas[casa];
  const { N: natal, A: doAno } = r.posicoes;
  // As três leituras de uma área: como a pessoa é, para onde o ano leva e o que ajuda
  const eAssim = (t) => com(`**Você é assim:** ${minuscula(metades(t.signo, t.casa).voce)}`, N(C(t.casa), S(t.signo)));
  const leva = (t) => A(S(t.signo), C(t.caminho));
  const ajudado = (t) => A(P(t.regente), C(t.ajuda));
  const ascDoAno = A(P('Ascendant'), S(r.energia.doAno));
  const limpos = (lista) => lista.filter(Boolean);
  const vida = (casa) => (nomesDaVida[casa] === area(casa) ? '' : `No seu Mapa da Vida: ${nomesDaVida[casa]}`); // nome igual não se repete
  let portaAberta = false;
  const alerta = (lida) => {
    if (lida.confirmacao.tom !== 'mal') return [];
    const aviso = umaVez(textos.alertas[lida.casa]);
    if (!aviso) return [];
    const culpado = lida.confirmacao.planetas.find((p) => p.tom === 'mal');
    const origem = culpado && umaVez(textos.deOnde[culpado.planeta]);
    // Aspecto tenso: olha o lado difícil da casa (aviso), do planeta (origem) e do signo (sombra)
    const sombra = culpado && umaVez(`Repare se ${textos.sombras[culpado.signo]}`);
    const porta = portaAberta ? '' : ` ${textos.porta}`;
    portaAberta = true;
    const regente = REGENTES[lida.signo];
    // A saída: só nas áreas tensas, e cada conselho uma vez
    const saida = lida.areaDeSaida === lida.casa ? textos.saidas.propria : textos.saidas[lida.areaDeSaida];
    // Saída em outra área: diz qual é, para o conselho não parecer fora do lugar (feedback de uma cliente)
    const deOutra = lida.areaDeSaida !== lida.casa;
    const inteiro = umaVez(saida);
    const conselho = inteiro
      ? (deOutra ? `a ajuda vem de outro lado da sua vida, ${minuscula(area(lida.areaDeSaida))}. ${inteiro}` : minuscula(inteiro))
      : umaVez(`a saída também passa por ${minuscula(area(lida.areaDeSaida))}.`);
    return limpos([
      com(`**Atenção:** ${aviso}${origem ? ` ${origem}` : ''}${sombra ? ` ${sombra}` : ''}${porta}`,
        ...(culpado ? [A(P(culpado.planeta), S(culpado.signo), C(culpado.casa)), ...porAspecto(culpado, TENSOS)]
          : lida.confirmacao.planetas.flatMap((p) => porAspecto(p, TENSOS)).slice(0, 3))),
      conselho && com(`**Se esta área travar:** ${conselho}`, N(P(regente), C(natal.casas[regente])))
    ]);
  };

  // O objetivo: cada área do ano abre numa área de nascimento. A frase liga as duas (regra do Felipe):
  // "Os seus comportamentos e atitudes pedem que você volte para dentro de si."
  const objetivo = (casa) => {
    const onde = r.objetivos[casa - 1].casaDeNascimento;
    return {
      frase: `${textos.objetivo.assunto[casa]} ${textos.objetivo.pedido[onde]}.`, explica: textos.objetivo.explica[onde],
      fonte: [...A(casa === 1 ? P('Ascendant') : C(casa)), ...N(C(onde))]
    };
  };
  const doObjetivo = (casa) => { const { frase, fonte } = objetivo(casa); return com(`**${frase}**`, fonte); };

  // Relacionamento, trabalho e dinheiro
  const principais = r.principais.map((lida) => {
    const bloco = {
      casa: lida.casa, titulo: area(lida.casa), sub: vida(lida.casa),
      paragrafos: limpos([
        eAssim(lida),
        lida.casa === 7 ? textos.relacaoE : null,
        doObjetivo(lida.casa),
        com(`**Neste ano:** ${minuscula(textos.principais[lida.casa][lida.caminho].caminho)}`, leva(lida)),
        com(`**O que ajuda:** ${minuscula(textos.principais[lida.casa][lida.ajuda].ajuda)}`, ajudado(lida)),
        ...alerta(lida)
      ])
    };
    if (lida.casa === 2) {
      const d = r.dinheiro;
      const registrado = d.registrado.tom === 'mal' && d.trabalhoComprometido ? 'malComTrabalho' : d.registrado.tom;
      const conta = (e) => [A(P(e.planeta), S(e.signo), C(e.casa)), ...porAspecto(e, pesaram[e.tom])];
      bloco.paragrafos.push(
        com(`**Dinheiro registrado:** ${textos.dinheiro.registrado[registrado]}`, ...conta(d.registrado)),
        com(`**Dinheiro não registrado:** ${textos.dinheiro.naoRegistrado[d.naoRegistrado.tom]}`, ...conta(d.naoRegistrado)),
        com(`**Dinheiro de investimento:** ${textos.dinheiro.investimento[d.investimento.tom]}`, ...conta(d.investimento)),
        '**Nota:** registrado é todo dinheiro oficial. Aposentadoria, pensão, serviço com nota fiscal e fundo de garantia também contam. Ficou com dúvida? Fale com a gente.'
      );
    }
    return bloco;
  });

  // Área 5: quem já tem alguém precisa se ver ali também. Só na primeira vez em que ela aparece.
  const jaTemAlguem = (casa) => {
    const texto = casa === 5 && umaVez(textos.temas.jaTemAlguem);
    return texto ? `**Se já tem alguém:** ${minuscula(texto)}` : null;
  };
  const tema = r.temaForte;
  // As áreas 1, 2, 7 e 10 já têm o objetivo em outro lugar da leitura
  const pedido = [1, 2, 7, 10].includes(tema.casa) ? null : objetivo(tema.casa);
  const temaForte = limpos([
    com(`**O tema forte do seu ano é ${minuscula(area(tema.casa))}.** ${textos.temas[tema.casa]}${tema.pessoais.length ? ` ${textos.temas.maisForte}` : ''}${pedido ? ` ${pedido.frase}` : ''}`,
      A(P(tema.planeta), C(tema.casa)), ...tema.pessoais.map((p) => [...A(P(tema.planeta), X('conjuncao')), ...N(P(p))]), pedido?.fonte),
    jaTemAlguem(tema.casa)
  ]);

  // Movimentos maiores: entradas em casa e os aspectos que ficam exatos no ano
  const entradas = r.entradas.map((e) => ({
    casa: e.casa, titulo: area(e.casa), sub: vida(e.casa),
    datas: e.ate && e.ate < r.fim ? periodo(e.desde, e.ate) : `a partir de ${dataPorExtenso(e.desde)}`,
    paragrafos: limpos([
      e.planeta === 'Jupiter' ? null : umaVez(textos.fases[e.fase]),
      com(`${textos.entradas[`${e.planeta}:${e.casa}`]} ${umaVez(textos.filtros[e.signo]) ?? ''}`.trim(), [...T(P(e.planeta, e.signo), S(e.signo)), ...N(C(e.casa))]),
      jaTemAlguem(e.casa),
      e.exagero ? umaVez(textos.exageros[e.planeta]) : null
    ])
  }));
  const vezes = {};
  const encontros = r.aspectosDoAno.filter((a) => a.exatos.length).sort((a, b) => a.exatos[0] - b.exatos[0]).map((a, i) => {
    const base = textos.aspectos[`${a.planeta}:${a.com}`];
    const conselho = a.valor === 'limita' ? 'tenso' : paraFora[a.tipo];
    const n = vezes[a.valor] ?? 0;
    vezes[a.valor] = n + 1;
    const variacoes = textos.valores[a.valor];
    return {
      aspecto: a, titulo: i ? null : 'Datas para acompanhar', datas: `por volta de ${juntar(a.exatos.map(dataPorExtenso))}`,
      paragrafos: limpos([
        com(`${base.abertura} ${variacoes[n % variacoes.length]} ${base[conselho]}`, [...T(P(a.planeta), X(a.tipo)), ...N(P(a.com))]),
        a.exatos.length > 1 ? umaVez('A primeira data mostra o assunto, a volta pede revisão, e a última ajuda a concluir.') : null
      ])
    };
  });

  // O último período passa do aniversário: uma revisão que só começa depois dele é do ano que vem
  const revisar = r.marte.find((t) => t.volta && (t.volta.desde ?? r.inicio) < r.fim);

  // Os períodos do ano (Marte)
  const jaLidas = new Map(r.principais.map((p) => [p.casa, p]));
  let crescimentos = 0;
  const periodos = r.marte.map((t) => {
    const paragrafos = limpos([com(textos.marte[t.casa], [...T(P('Mars')), ...N(C(t.casa))]), jaTemAlguem(t.casa)]);
    if (jaLidas.has(t.casa)) {
      // Já foi lida no começo: só um lembrete curto, a primeira frase (o texto inteiro repetido cansava quem lê tudo)
      const lida = jaLidas.get(t.casa);
      const primeira = textos.principais[lida.casa][lida.caminho].caminho.split(/(?<=[.!?])\s+/)[0];
      paragrafos.push(
        eAssim(lida),
        com(`**Como vimos no começo:** ${minuscula(primeira)}${umaVez(' Este é o período em que essa área mais se movimenta: a hora de pôr isso em prática.') ?? umaVez(' Agora é a vez dela se movimentar, e de você pôr isso em prática.') ?? ' É hora de pôr isso em prática.'}`, leva(lida), ajudado(lida))
      );
      if (lida.confirmacao.tom === 'mal') paragrafos.push(com(umaVez('**Atenção:** esta área pede mais cuidado neste ano, e este é o período em que ela mais se movimenta. Vá com calma e cuide dos combinados.')
        ?? '**Atenção:** aqui também vale um cuidado maior. Não decida no calor da hora.',
      ...lida.confirmacao.planetas.flatMap((p) => porAspecto(p, TENSOS)).slice(0, 3)));
    } else if (t.casa === 6) {
      // Rotina e trabalho do dia a dia: conselhos próprios, para conversar com a abertura
      paragrafos.push(
        eAssim(t),
        com(`**Como crescer aqui:** ${minuscula(textos.principais[6][t.caminho].caminho)}`, leva(t)),
        com(`**O que ajuda:** ${minuscula(textos.principais[6][t.ajuda].ajuda)}`, ajudado(t))
      );
    } else {
      // O da casa 1 já abriu a leitura
      if (t.casa !== 1) paragrafos.push(eAssim(t));
      const caminho = umaVez(metades(t.signo, t.caminho).conselho);
      const ajuda = umaVez(metades(t.signoDaAjuda, t.ajuda).conselho);
      if (caminho) {
        const inicio = textos.cresce.inicios[crescimentos++ % textos.cresce.inicios.length];
        const trabalho = t.caminho === 10 ? umaVez(textos.cresce.trabalho) : null;
        paragrafos.push(com(`**${inicio} ${textos.cresce[t.caminho].cresce}:** ${caminho}${trabalho ? ` ${trabalho}` : ''}`, leva(t)));
      }
      if (ajuda) {
        const porque = umaVez(textos.cresce.porque);
        paragrafos.push(com(`**O que ajuda você é ${textos.cresce[t.ajuda].ajuda}:** ${ajuda}${porque ? ` ${porque}` : ''}`, A(P(t.regente), S(t.signoDaAjuda), C(t.ajuda))));
      }
    }
    if (t.exagero) {
      paragrafos.push(com(umaVez(textos.exageros[t.exagero === 2 ? 'MarsDuplo' : 'Mars'])
        ?? 'Aqui também vale o cuidado com o exagero: respire antes de agir.', [...T(P('Mars')), ...N(C(t.casa), S(t.signo))]));
    }
    if (t.volta) paragrafos.push({ momento: t === revisar ? 'Rever' : null, ...com(`**${t.volta.desde ? `De ${periodo(t.volta.desde, t.volta.ate)}` : `Até ${dataPorExtenso(t.volta.ate)}`}**, ${minuscula(textos.volta[t.casa])}`, [...T(P('Mars'), R), ...N(C(t.casa))]) });
    paragrafos.push(...alerta(t));
    return {
      casa: t.casa, titulo: area(t.casa), sub: vida(t.casa),
      datas: t.entrada ? periodo(t.entrada, t.saida) : `do seu aniversário até ${dataPorExtenso(t.saida)}`, paragrafos
    };
  });

  // Melhores momentos
  // Começar com tempo pela frente: pelo menos dois meses antes do próximo aniversário
  const livres = r.marte.filter((t) => t.casa !== 12 && !t.volta && t.entrada && r.fim - t.entrada > 60 * 86400000);
  const comecar = livres.find((t) => t.confirmacao.tom === 'bem') ?? livres.find((t) => t.confirmacao.tom !== 'mal') ?? livres[0];
  const firme = r.aspectosDoAno.filter((a) => a.exatos.length && ['harmoniza', 'expande'].includes(a.valor)).sort((a, b) => a.exatos[0] - b.exatos[0])[0];
  const volta = revisar?.volta;
  const recolher = r.marte.find((t) => t.casa === 12);
  const depois = volta && volta.ate < r.fim ? volta.ate : null;
  const energia = textos.energia[r.energia.doAno];
  // Que tipo de ano é: repetir o ascendente de nascimento é recomeçar; Áries é um novo início; Peixes fecha um ciclo
  const mesmaEnergia = r.energia.doAno === r.energia.deNascimento;
  const tipoDeAno = mesmaEnergia ? textos.tipoDeAno.recomeco : { 0: textos.tipoDeAno.inicio, 11: textos.tipoDeAno.fim }[r.energia.doAno];
  // A chave do ano (Mara): a mesma do Mapa da Vida, com o ascendente do ano no lugar do de nascimento
  const chave = chaves[`${r.energia.doSol}:${r.energia.doAno}`].key.replace(/\.$/, '');
  // O tema forte primeiro, depois as duas áreas com mais peso
  const destaques = [...new Set([tema.casa, ...r.areas.map((a) => a.casa)])].slice(0, 3);
  const tensas = new Set([...r.principais, ...r.marte].filter((t) => t.confirmacao.tom === 'mal').map((t) => t.casa));
  const roda = {
    chave,
    caminho: r.marte.map((t) => t.casa),
    areas: AREAS_CURTAS.map((curto, i) => {
      const passagem = r.marte.find((t) => t.casa === i + 1);
      return {
        casa: i + 1, curto, nome: area(i + 1), destaque: destaques.includes(i + 1), atencao: tensas.has(i + 1),
        quando: !passagem ? null : passagem === r.marte[0] ? 'começa' : mesEAno(passagem.entrada)
      };
    })
  };
  // Os momentos do ano, em ordem de data. Rever é Marte retrógrado; descansar é Marte na casa 12 de
  // nascimento. São coisas diferentes: cada uma só aparece quando existe no ano.
  const passaPor = (t) => [...T(P('Mars')), ...N(C(t.casa))];
  const marteComMarte = [...T(P('Mars'), X('conjuncao')), ...N(P('Mars'))];
  const momentos = limpos([
    comecar && { acao: 'Começar', desde: comecar.entrada, quando: periodo(comecar.entrada, comecar.saida),
      texto: `Bom período para dar o primeiro passo. Assunto: ${minuscula(area(comecar.casa))}.`, fonte: [passaPor(comecar)] },
    firme && { acao: 'Decidir', desde: firme.exatos[0], quando: `por volta de ${dataPorExtenso(firme.exatos[0])}`,
      texto: 'As coisas tendem a fluir melhor.', fonte: [[...T(P(firme.planeta), X(firme.tipo)), ...N(P(firme.com))]] },
    !firme && depois && { acao: 'Decidir', desde: depois, quando: `depois de ${dataPorExtenso(depois)}`,
      texto: 'A fase de revisão termina, e fica mais fácil escolher.', fonte: [] },
    volta && { acao: 'Rever', desde: Math.max(volta.desde ?? 0, r.inicio), quando: volta.desde ? periodo(volta.desde, volta.ate) : `até ${dataPorExtenso(volta.ate)}`,
      texto: `Volte ao que ficou pela metade, antes de seguir em frente. Assunto: ${minuscula(area(revisar.casa))}.`, fonte: [[...T(P('Mars'), R), ...N(C(revisar.casa))]] },
    recolher && { acao: 'Descansar', desde: recolher.entrada ?? r.inicio, quando: recolher.entrada ? periodo(recolher.entrada, recolher.saida) : `do seu aniversário até ${dataPorExtenso(recolher.saida)}`,
      texto: 'Diminua o ritmo e reserve um tempo só para você.', fonte: [passaPor(recolher)] },
    r.novoTempo && { acao: 'Novo tempo', desde: r.novoTempo.inicio, quando: `por volta de ${dataPorExtenso(r.novoTempo.inicio)}`,
      texto: textos.novoTempo[r.novoTempo.revisao ? 'quadroComRevisao' : 'quadro'], fonte: [marteComMarte] }
  ]).sort((a, b) => a.desde - b.desde);

  // O mesmo quadro volta onde está a explicação, para a pessoa ligar uma coisa à outra (pedido do Felipe)
  const momento = (acao) => momentos.find((m) => m.acao === acao);
  if (comecar) periodos[r.marte.indexOf(comecar)].quadro = momento('Começar');
  if (recolher) periodos[r.marte.indexOf(recolher)].quadro = momento('Descansar');
  if (firme) encontros.find((e) => e.aspecto === firme).quadro = momento('Decidir');
  const novoTempo = r.novoTempo ? [{ quadro: momento('Novo tempo'), datas: momento('Novo tempo').quando, paragrafos: r.novoTempo.revisao ? [
    com(textos.novoTempo[r.novoTempo.primeira < r.inicio ? 'revisaoJaComecada' : 'comRevisao'].replace('{primeira}', dataPorExtenso(r.novoTempo.primeira))
      .replace('{inicio}', `${dataPorExtenso(r.novoTempo.inicio)}${r.novoTempo.inicio >= r.fim ? textos.novoTempo.depoisDoAno : ''}`), marteComMarte),
    com(`**Tempo de rever:** ${textos.novoTempo.rever} ${textos.novoTempo.onde[r.norteDoNovoTempo.casa]} ${textos.novoTempo.como[r.norteDoNovoTempo.signo]}`,
      N(P('Mars'), S(r.norteDoNovoTempo.signoDeNascimento), C(r.norteDoNovoTempo.casa)),
      r.norteDoNovoTempo.signo !== r.norteDoNovoTempo.signoDeNascimento && T(P('Mars'), R, S(r.norteDoNovoTempo.signo))),
    `**Quando ele começar:** ${textos.novoTempo.quandoComecar}`
  ] : [com(textos.novoTempo.abertura, marteComMarte), `**Prepare-se:** ${textos.novoTempo.prepare}`] }] : [];

  // No máximo quatro sinais: os de planeta na casa dizem mais do que os de signo e o da 12, que é geral
  const geral = (s) => Number(/^(Câncer|Gêmeos|Aquário|Capricórnio|Planeta)/.test(s));
  const sinais = [...r.sinais.lista].sort((a, b) => geral(a) - geral(b)).slice(0, 4);

  // Os planetas do ano que caem numa área de nascimento
  const peso = (casa) => { const a = r.areas.find((x) => x.casa === casa); return a && [...A(...a.planetas.map((p) => P(p))), ...N(C(casa))]; };
  // Cada sinal já diz de onde veio: "Saturno na 2", "Câncer na 2"
  const fonteDoSinal = (s) => {
    const na = (planetas, casas) => planetas.filter((p) => casas.includes(doAno.casas[p])).map((p) => A(P(p), C(doAno.casas[p])));
    if (s.startsWith('Júpiter ou')) return na(['Jupiter', 'Neptune'], [9, 12]);
    if (s.startsWith('Planeta')) return na(Object.keys(doAno.casas), [12]);
    const [, nome, casa] = s.match(/^(\S+) na (\d+)/);
    return SIGNO_DO_SINAL[nome] === undefined ? na([PLANETA_DO_SINAL[nome]], [Number(casa)]) : [A(S(SIGNO_DO_SINAL[nome]), C(Number(casa)))];
  };
  const regenteDoAno = REGENTES[r.energia.doAno];
  const regenteDaSaude = REGENTES[doAno.abre[5]];

  const capitulos = [
    { id: 'resumo', titulo: 'O seu ano em resumo', datas: periodo(r.inicio, r.fim), roda, blocos: [{ paragrafos: [
      doObjetivo(1),
      ...(tipoDeAno ? [com(`**${tipoDeAno.split('. ')[0]}.** ${tipoDeAno.split('. ').slice(1).join('. ')}`, ascDoAno, mesmaEnergia && N(P('Ascendant'), S(r.energia.deNascimento)))] : []),
      ...temaForte,
      com(`**Também se movimentam:** ${juntar(destaques.slice(1).map((casa) => minuscula(area(casa))), '; ', '; ')}.`, ...destaques.slice(1).map(peso)),
      ...(tensas.size ? [`**Para ter mais atenção:** ${juntar([...tensas].sort((a, b) => a - b).map((casa) => minuscula(area(casa))), '; ', '; ')}.`] : [])
    ], momentos }] },
    ...(r.anoAnterior.length ? [{ id: 'ano-anterior', titulo: 'O que ficou do ano anterior', blocos: [{ paragrafos: r.anoAnterior.map(({ planeta, signo, casaNoAno }, i) => {
      const { licao, agora } = textos.anoAnterior.planetas[planeta];
      const onde = `Isso pode aparecer ${textos.anoAnterior.signos[signo]}.`;
      return com(i ? `**Uma coisinha a mais:** ${licao} ${agora.replace('Neste ano, ', 'Agora, ')}`
        : `**A sua lição de casa:** no ano que passou, ${licao} ${onde} ${agora}`, [...N(P(planeta), S(signo)), ...A(C(casaNoAno))]);
    }) }] }] : []),
    { id: 'energia', titulo: 'A energia do seu ano', blocos: [{ paragrafos: limpos([
      com(`**Você é assim:** ${minuscula(metades(r.energia.deNascimento, 1).voce)}`, N(P('Ascendant'), S(r.energia.deNascimento))),
      mesmaEnergia ? maiuscula(textos.energiaIgual) : null,
      com(`**A energia do seu ano está no verbo ${energia.verbo}.** Neste ano, ${energia.ano}`, ascDoAno),
      com(`**Cuide de** ${energia.cuide}${r.energia.tensa ? ` ${textos.cuidado[mesmaEnergia ? 'conhecida' : 'nova']}` : ''}`, ascDoAno),
      com(`**A sua motivação aparece** ${textos.motivacao[r.energia.casaDoSol]}${r.energia.casaDoRegente === r.energia.casaDoSol && r.energia.casaDoRegente !== 12 ? ` ${textos.motivacao.junto}` : ''}`, A(P('Sun'), C(r.energia.casaDoSol)),
        r.energia.casaDoRegente === r.energia.casaDoSol && r.energia.casaDoRegente !== 12 && regenteDoAno !== 'Sun' && A(P(regenteDoAno), C(r.energia.casaDoRegente))),
      // Regente do ascendente do ano na 12: ano de perdas e de coisas difíceis de entender. Vira alerta
      r.energia.casaDoRegente === 12 ? com(`**Atenção:** ${textos.anoPorDentro}`, A(P(regenteDoAno), C(12))) : r.energia.casaDoRegente === r.energia.casaDoSol ? null : com(`**O que ajuda essa energia** é ${textos.cresce[r.energia.casaDoRegente].ajuda}.`, A(P(regenteDoAno), C(r.energia.casaDoRegente))),
      com(`**${objetivo(1).frase}** ${objetivo(1).explica}`, objetivo(1).fonte),
      r.casaDaIdade ? com(`**A sua idade também conta:** esta é uma fase ${textos.idade[r.casaDaIdade]}${r.casaDaIdade === tema.casa ? ` ${textos.idade.reforco}` : ''}`, N(C(r.casaDaIdade))) : null
    ]) }] },
    { id: 'principais', titulo: 'Relacionamento, trabalho e dinheiro', blocos: principais },
    // Só quando há sinal: se está tudo bem, a leitura não fala de saúde
    ...(r.saude ? [{ id: 'saude', titulo: 'O cuidado com a sua saúde', blocos: [{ paragrafos: limpos([
      r.saude.ignorados ? com(`**Atenção:** ${textos.saude.ignorados}${r.saude.firme ? ` ${textos.saude.firme}` : ''}`, A(C(6), S(doAno.abre[5])), A(P(regenteDaSaude), C(12))) : null,
      r.saude.plutao ? com(`**Atenção:** ${textos.saude.plutao[r.saude.plutao]}`, doAno.casas.Pluto === r.saude.plutao ? A(P('Pluto'), C(r.saude.plutao)) : [...T(P('Pluto')), ...N(C(r.saude.plutao))]) : null,
      r.saude.ignorados || r.saude.plutao ? null : com(`**Atenção:** ${textos.saude.alerta}`, ...r.saude.tensos.map((p) => A(P(p), C(doAno.casas[p])))),
      r.saude.parte === null ? null : com(`**Olhe com mais carinho para** ${textos.saude.partes[r.saude.parte]}. ${textos.saude.conte}`, A(C(6), S(r.saude.parte))),
      r.saude.antigo ? com(`**Não deixe para depois:** ${textos.saude.antigo}`, A(C(12), S(doAno.abre[11]))) : null,
      `**Não espere:** ${textos.saude.naoEspere}`,
      `**Nota:** ${textos.saude.nota}`
    ]) }] }] : []),
    { id: 'sinais', titulo: 'Os sinais do seu ano', blocos: [{ paragrafos: [
      ...sinais.map((s) => com(`${textos.sinais[s]}${s.startsWith('Júpiter ou') && r.sinais.vozDeNascimento ? ` ${textos.sinais['E no nascimento também']}` : ''}`, ...fonteDoSinal(s))),
      com(`**O seu lado que cuida:** ${textos.sinais.Lua[r.sinais.lua]}`, A(P('Moon'), C(r.sinais.lua)))
    ] }] },
    ...(novoTempo.length || entradas.length || encontros.length ? [{ id: 'movimentos', titulo: 'Os movimentos maiores', blocos: [...novoTempo, ...entradas, ...encontros] }] : []),
    { id: 'periodos', titulo: 'Os períodos do seu ano', blocos: periodos },
    { id: 'fechamento', titulo: 'Para levar com você', blocos: [{ paragrafos: [
      com(`**O propósito do seu ano:** para além do que acontecer, este é um ano para ${[r.proposito.signo, ...r.proposito.planetas].map((k) => textos.proposito[k]).join(' ')}`, A(C(9), S(r.proposito.signo), ...r.proposito.planetas.map((p) => P(p)))),
      textos.proposito.extra,
      textos.fechamento, 'Com carinho, Equipe Entre Estrelas'] }] }
  ];
  // Separa o texto da notação: os parágrafos seguem limpos
  return capitulos.map((c) => ({ ...c, explica: textos.explicacoes[c.id], blocos: c.blocos.map((b) => ({
    ...b, paragrafos: b.paragrafos.map((p) => p.texto ?? p), fontes: b.paragrafos.map((p) => p.fonte ?? []), lembretes: b.paragrafos.map((p) => (p.momento ? momento(p.momento) : null))
  })) }));
}

// Os momentos do ano em texto corrido (a tela mostra em quadros)
const momentoEmTexto = (m) => `**${m.acao}:** ${m.quando}. ${m.texto}`;

export function leituraEmTexto(capitulos) {
  return capitulos.map((c) => [`## ${c.titulo}`, c.datas && `*${c.datas}*`, c.explica, ...c.blocos.flatMap((b) => [
    b.titulo && `### ${b.titulo}`, b.sub && `*${b.sub}*`, b.datas && `**${maiuscula(b.datas)}**`, ...b.paragrafos, ...(b.momentos ?? []).map(momentoEmTexto)])]
    .filter(Boolean).join('\n\n')).join('\n\n');
}
