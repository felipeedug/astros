// Mapa do Ano: cruza o mapa do ano com o Mapa da Vida da mesma pessoa.
// Só cálculo e regras (sem tela e sem textos), para poder ser testado fora do navegador.
// As regras são do Felipe e estão em conteudo/produtos/mapa-do-ano/estrutura.md.

export const mod360 = (valor) => ((valor % 360) + 360) % 360;
export const signoDe = (longitude) => Math.floor(mod360(longitude) / 30);

// Sempre os regentes modernos (de Áries a Peixes)
export const REGENTES = ['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Pluto', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];
// A saída de uma área: dela, conta-se o número da casa onde está o regente (a própria área é o 1).
// Ex.: área 2, regente na 12 = área 1. Regente na 1 = não há outra saída, a área se resolve nela mesma.
export const saidaDaCasa = (casa, casaDoRegente) => ((casa + casaDoRegente - 2) % 12) + 1;
export const PLANETAS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
const LENTOS = ['Saturn', 'Uranus', 'Neptune', 'Pluto'];
const PONTOS_CALCULADOS = ['NorthNode', 'SouthNode'];
const PESSOAIS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars'];
const ASPECTOS = [
  { tipo: 'conjuncao', angulo: 0 }, { tipo: 'sextil', angulo: 60 }, { tipo: 'quadratura', angulo: 90 },
  { tipo: 'trigono', angulo: 120 }, { tipo: 'oposicao', angulo: 180 }
];
const ORBE = 5;
const ORBE_PONTO_CALCULADO = 2;   // provisório: o Felipe disse "mais próxima", sem número
const ORBE_ANGULAR = 2;           // planeta até 2° antes das casas 1, 4, 7 e 10

const ESTADIA_MINIMA = 30 * 86400000;
// Só entra na leitura o que começa dentro do ano da pessoa: o que já vinha de antes saiu no mapa anterior.
// Olha um pouco mais de um ano para trás, para não contar como novo o que só voltou (retrógrado).
const ANTES = 400 * 86400000;

const separacao = (a, b) => Math.abs(mod360(a - b + 180) - 180);

export function casaDe(longitude, cuspides) {
  for (let i = 0; i < 12; i += 1) {
    const largura = mod360(cuspides[(i + 1) % 12] - cuspides[i]);
    if (mod360(longitude - cuspides[i]) < largura) return i + 1;
  }
  return 1;
}

// Casa de um PLANETA: até 5° antes de uma casa, ele já é lido na seguinte, igual ao Mapa da Vida
// (houseAtLongitude, em app.js; confirmado pelo Felipe em 20/12/2026). As datas dos trânsitos seguem a
// abertura exata (casaDe), porque lá o que conta é o dia em que o planeta entra.
export function casaDoPlaneta(longitude, cuspides) {
  const logo = cuspides.map((c, i) => ({ casa: i + 1, falta: mod360(c - longitude) })).filter((c) => c.falta <= ORBE).sort((a, b) => a.falta - b.falta)[0];
  return logo ? logo.casa : casaDe(longitude, cuspides);
}

// O que muda se a hora de nascimento estiver um pouco errada (aviso só para a equipe, pedido do Felipe).
// 4 minutos valem cerca de 1 grau, e as famílias arredondam a hora. O mapa do ano anda junto com o de nascimento.
// vidaEm e anoEm refazem cada mapa com alguns minutos de diferença.
export function divisasDoHorario({ vidaEm, anoEm, vida, ano, minutos = 15 }) {
  const ascendentes = [['N', vidaEm, vida], ['A', anoEm, ano]].flatMap(([mapa, em, base]) => {
    const signo = signoDe(base.houses[0]);
    for (let m = 1; m <= minutos; m += 1) {
      const trocas = [-m, m].map((quando) => ({ mapa, signo, minutos: quando, outro: signoDe(em(quando).houses[0]) })).filter((t) => t.outro !== signo);
      if (trocas.length) return trocas.slice(0, 1);
    }
    return [];
  });
  // Planeta a até 1 grau da divisa de uma casa: a leitura usa a casa que começa ali, e vale olhar a de trás
  const planetas = [['N', vida], ['A', ano]].flatMap(([mapa, base]) => PLANETAS.flatMap((planeta) => base.houses.flatMap((cuspide, i) => (
    separacao(base.longitudes[planeta], cuspide) <= 1 ? [{ mapa, planeta, casa: i + 1, outra: i || 12 }] : []))));
  return { ascendentes, planetas };
}

// Casa onde cai um signo: a que abre nele. Se ele está interceptado, a que o contém.
// Se duas casas abrem no mesmo signo, vale a primeira.
export function casaDoSigno(signo, cuspides) {
  const abrem = cuspides.map((c, i) => ({ casa: i + 1, signo: signoDe(c), grau: mod360(c) % 30 })).filter((c) => c.signo === signo);
  if (abrem.length) return abrem.sort((a, b) => a.grau - b.grau)[0].casa;
  return casaDe(signo * 30 + 15, cuspides);
}

// Aspectos de um planeta do ano com os planetas de nascimento (só o cruzamento conta).
export function aspectosCruzados(longitudeDoAno, nascimento) {
  const lista = [];
  [...PLANETAS, 'Ascendant', 'Midheaven', ...PONTOS_CALCULADOS].forEach((corpo) => {
    if (!Number.isFinite(nascimento[corpo])) return;
    const distancia = separacao(longitudeDoAno, nascimento[corpo]);
    ASPECTOS.forEach(({ tipo, angulo }) => {
      const calculado = PONTOS_CALCULADOS.includes(corpo);
      if (calculado && tipo !== 'conjuncao') return;
      const orbe = Math.abs(distancia - angulo);
      if (orbe <= (calculado ? ORBE_PONTO_CALCULADO : ORBE)) lista.push({ com: corpo, tipo, orbe });
    });
  });
  return lista;
}

// Os aspectos dentro de um mesmo mapa ou entre dois, para as tabelas do fim (a mesma orbe da leitura)
export function aspectoEntre(a, b) {
  return ASPECTOS.find(({ angulo }) => Math.abs(separacao(a, b) - angulo) <= ORBE)?.tipo ?? null;
}

// 'bem', 'mal', 'misto' ou 'nenhum'. A conjunção não decide sozinha: segue os outros aspectos.
export function tomDosAspectos(aspectos) {
  const faceis = aspectos.filter((a) => a.tipo === 'sextil' || a.tipo === 'trigono').length;
  const tensos = aspectos.filter((a) => a.tipo === 'quadratura' || a.tipo === 'oposicao').length;
  if (!faceis && !tensos) return 'nenhum';
  if (faceis >= tensos * 2) return 'bem';
  if (tensos >= faceis * 2) return 'mal';
  return 'misto';
}

// O planeta "em casa": no signo que rege ou na casa equivalente (casa 1 = Áries = Marte, casa 2 = Touro
// = Vênus…). Age à vontade e pode passar da conta. 0 não, 1 um dos dois, 2 os dois.
export function exageroDe(planeta, signo, casa) {
  return Number(REGENTES[signo] === planeta) + Number(REGENTES[casa - 1] === planeta);
}

// O tema forte: a ÁREA onde está o planeta com mais aspectos dentro do mapa do ano. Ele só está de
// passagem, então o que importa é onde mexe. Aspectos entre dois lentos não contam: são iguais para todo
// mundo no mesmo ano. Conjunção com planeta pessoal de nascimento aumenta o peso e desempata.
export function temaForteDe(vida, ano) {
  const ehLento = (p) => LENTOS.includes(p);
  const lista = PLANETAS.map((planeta) => {
    const orbes = PLANETAS.filter((p) => p !== planeta && !(ehLento(p) && ehLento(planeta))).flatMap((p) => {
      const distancia = separacao(ano.longitudes[planeta], ano.longitudes[p]);
      return ASPECTOS.map((a) => Math.abs(distancia - a.angulo)).filter((orbe) => orbe <= ORBE);
    });
    const pessoais = aspectosCruzados(ano.longitudes[planeta], vida.longitudes)
      // O Sol do ano está sempre em cima do Sol de nascimento: isso não é um encontro
      .filter((a) => a.tipo === 'conjuncao' && PESSOAIS.includes(a.com) && !(planeta === 'Sun' && a.com === 'Sun')).map((a) => a.com);
    return { planeta, aspectos: orbes.length, pessoais, media: orbes.reduce((s, o) => s + o, 0) / (orbes.length || 1), casa: casaDoPlaneta(ano.longitudes[planeta], ano.houses) };
  });
  return lista.sort((a, b) => b.aspectos - a.aspectos || b.pessoais.length - a.pessoais.length || a.media - b.media)[0];
}

function estadoDoPlaneta(planeta, vida, ano) {
  const aspectos = aspectosCruzados(ano.longitudes[planeta], vida.longitudes);
  const signo = signoDe(ano.longitudes[planeta]);
  const casa = casaDoPlaneta(ano.longitudes[planeta], ano.houses);
  return { planeta, signo, casa, exagero: exageroDe(planeta, signo, casa), aspectos, tom: tomDosAspectos(aspectos) };
}

// A mesma casa no mapa do ano: planetas dentro dela ou, se vazia, o regente.
export function estadoDaCasaNoAno(casa, vida, ano) {
  const dentro = PLANETAS.filter((p) => casaDoPlaneta(ano.longitudes[p], ano.houses) === casa);
  const regente = REGENTES[signoDe(ano.houses[casa - 1])];
  const planetas = (dentro.length ? dentro : [regente]).map((p) => estadoDoPlaneta(p, vida, ano));
  return {
    casa, vazia: !dentro.length, planetas,
    casaDoRegente: casaDoPlaneta(ano.longitudes[regente], ano.houses),
    tom: tomDosAspectos(planetas.flatMap((p) => p.aspectos))
  };
}

// Percorre o período e devolve as passagens de um planeta pelas casas de nascimento.
// posicaoEm(ms) devolve a longitude do planeta naquele instante (tempo universal).
export function passagens(posicaoEm, cuspides, inicio, fim, passo = 86400000) {
  const casaEm = (ms) => casaDe(posicaoEm(ms), cuspides);
  const trechos = [{ casa: casaEm(inicio), entrada: null, saida: null }];
  let anterior = inicio;
  while (anterior < fim) {
    const agora = Math.min(anterior + passo, fim);
    const casa = casaEm(agora);
    const atual = trechos[trechos.length - 1];
    if (casa !== atual.casa) {
      let baixo = anterior;
      let alto = agora;
      while (alto - baixo > 60000) {
        const meio = (baixo + alto) / 2;
        if (casaEm(meio) === atual.casa) baixo = meio; else alto = meio;
      }
      atual.saida = alto;
      trechos.push({ casa, entrada: alto, saida: null });
    }
    anterior = agora;
  }
  return trechos;
}

// Marte só muda de área quando entra de vez na casa seguinte. Se entra, recua (retrógrado) e entra de
// novo, conta a última entrada. O último trecho vai até o fim dele, mesmo depois do aniversário.
export function passagensDeVez(posicaoEm, cuspides, inicio, fim, folga = 400 * 86400000) {
  let ordem = 0;
  const trechos = passagens(posicaoEm, cuspides, inicio, fim + folga).map((t, i, todos) => {
    if (i) ordem += (t.casa - todos[i - 1].casa + 12) % 12 <= 6 ? 1 : -1;
    return { ...t, ordem };
  });
  // Cada trecho pertence à casa mais atrasada para onde o planeta ainda vai voltar.
  for (let i = trechos.length - 2; i >= 0; i -= 1) {
    if (trechos[i + 1].ordem <= trechos[i].ordem) {
      trechos[i].ordem = trechos[i + 1].ordem;
      trechos[i].casa = trechos[i + 1].casa;
    }
  }
  const unidos = [];
  trechos.forEach(({ casa, entrada, saida, ordem: o }) => {
    const ultimo = unidos[unidos.length - 1];
    if (ultimo && ultimo.ordem === o) ultimo.saida = saida;
    else unidos.push({ casa, entrada, saida, ordem: o });
  });
  return unidos.filter((t) => t.entrada === null || t.entrada < fim).map(({ ordem: _, ...t }) => t);
}

// Quando o planeta recua (retrógrado) dentro do período: é a "volta", que pede revisão daquela área.
// desde null: já estava recuando no começo do período.
export function voltaRetrograda(posicaoEm, inicio, fim, passo = 86400000) {
  const recua = (ms) => mod360(posicaoEm(ms + passo) - posicaoEm(ms) + 180) - 180 < 0;
  let desde;
  for (let ms = inicio; ms < fim; ms += passo) {
    if (recua(ms)) { if (desde === undefined) desde = ms === inicio ? null : ms; }
    else if (desde !== undefined) return { desde, ate: ms };
  }
  return desde === undefined ? null : { desde, ate: fim };
}

// O planeta já esteve a até 5° deste ponto antes do aniversário?
function jaSentido(posicaoEm, ponto, inicio, passo) {
  for (let ms = inicio - ANTES; ms <= inicio; ms += passo) {
    if (separacao(posicaoEm(ms), mod360(ponto)) <= ORBE) return true;
  }
  return separacao(posicaoEm(inicio), mod360(ponto)) <= ORBE;
}

// De Saturno em diante a entrada é sentida por muito tempo: enquanto o planeta está a até 5° do começo
// da casa. Só as que começam no ano. ate null: continua depois do próximo aniversário.
export function entradasSentidas(posicaoEm, cuspides, inicio, fim, passo = 86400000) {
  return cuspides.flatMap((cuspide, i) => {
    const dias = [];
    for (let ms = inicio; ms < fim; ms += passo) dias.push({ ms, grau: mod360(posicaoEm(ms) - cuspide + 180) - 180 });
    dias.push({ ms: fim, grau: mod360(posicaoEm(fim) - cuspide + 180) - 180 });
    const perto = dias.filter((d) => Math.abs(d.grau) <= ORBE);
    if (!perto.length || jaSentido(posicaoEm, cuspide, inicio, passo)) return [];
    const cruza = dias.some((d, n) => n && (d.grau >= 0) !== (dias[n - 1].grau >= 0) && Math.abs(d.grau) < ORBE);
    const desde = perto[0].ms;
    const ate = perto[perto.length - 1].ms === fim ? null : perto[perto.length - 1].ms;
    return [{ casa: i + 1, desde, ate, fase: cruza ? 'entrando' : 'chegando' }];
  });
}

// Cada aspecto tem o valor de um planeta: conjunção = Saturno (estrutura, ou limita se dela saem aspectos
// tensos), quadratura = Marte, oposição = Saturno + Marte, sextil = Vênus, trígono = Júpiter.
export function valorDoAspecto(tipo, aspectosQueSaem = []) {
  if (tipo === 'conjuncao') return tomDosAspectos(aspectosQueSaem) === 'mal' ? 'limita' : 'estrutura';
  return { quadratura: 'empurra', oposicao: 'limita-e-atinge', sextil: 'harmoniza', trigono: 'expande' }[tipo];
}

// Aspectos que um planeta lento faz, no céu do ano, com os planetas pessoais do nascimento. Valem tanto
// quanto a entrada numa casa. Dentro dos 5° é sentido; "exatos" são os dias em que fica em cima.
// Só os que começam no ano. ate null: continua depois do próximo aniversário.
export function aspectosDeTransito(planeta, posicaoEm, vida, inicio, fim, passo = 86400000) {
  const dias = [];
  for (let ms = inicio; ms < fim; ms += passo) dias.push({ ms, longitude: posicaoEm(ms, planeta) });
  dias.push({ ms: fim, longitude: posicaoEm(fim, planeta) });
  return PESSOAIS.flatMap((com) => ASPECTOS.flatMap(({ tipo, angulo }) => {
    // Cada lado do aspecto é um ponto do céu; o grau muda de sinal quando o planeta passa por ele.
    const lados = angulo === 0 || angulo === 180 ? [angulo] : [angulo, -angulo];
    return lados.flatMap((lado) => {
      const ponto = vida.longitudes[com] + lado;
      const graus = dias.map((d) => ({ ms: d.ms, grau: mod360(d.longitude - ponto + 180) - 180 }));
      const perto = graus.filter((g) => Math.abs(g.grau) <= ORBE);
      if (!perto.length || jaSentido((ms) => posicaoEm(ms, planeta), ponto, inicio, passo)) return [];
      const exatos = graus.filter((g, i) => i && Math.abs(g.grau) < ORBE && (g.grau >= 0) !== (graus[i - 1].grau >= 0)).map((g) => g.ms);
      const maisPerto = perto.reduce((a, b) => (Math.abs(b.grau) < Math.abs(a.grau) ? b : a));
      return [{
        planeta, com, tipo, exatos,
        menorOrbe: Math.abs(maisPerto.grau),
        valor: valorDoAspecto(tipo, aspectosCruzados(posicaoEm(maisPerto.ms, planeta), vida.longitudes)),
        desde: perto[0].ms,
        ate: perto[perto.length - 1].ms === fim ? null : perto[perto.length - 1].ms
      }];
    });
  }));
}

// Marte em cima do Marte de nascimento: começa um novo tempo, de cerca de 2 anos (regra do Felipe).
// Com Marte retrógrado, o encontro pode ter três datas, em menos de 6 meses. O novo tempo só começa na última,
// quando Marte vai embora de vez: da primeira até ela, é tempo de rever. Devolve null se nenhuma cai no ano.
export function novoTempoDeMarte(marteEm, natal, inicio, fim, passo = 86400000) {
  const folga = 200 * 86400000;
  const grau = (ms) => mod360(marteEm(ms) - natal + 180) - 180;
  const grupos = [];
  for (let antes = inicio - folga; antes < fim + folga; antes += passo) {
    const [a, b] = [grau(antes), grau(antes + passo)];
    if ((a >= 0) === (b >= 0) || Math.abs(a) > ORBE) continue;
    let baixo = antes;
    let alto = antes + passo;
    while (alto - baixo > 60000) {
      const meio = (baixo + alto) / 2;
      if ((grau(meio) >= 0) === (a >= 0)) baixo = meio; else alto = meio;
    }
    const ultimo = grupos[grupos.length - 1];
    if (ultimo && alto - ultimo[ultimo.length - 1] < folga) ultimo.push(alto); else grupos.push([alto]);
  }
  const noAno = (ms) => ms >= inicio && ms < fim;
  const grupo = grupos.find((g) => g.some(noAno));
  return grupo ? { primeira: grupo[0], inicio: grupo[grupo.length - 1], revisao: grupo.length > 1 } : null;
}

// Sinais do Felipe: combinações que deixam a leitura dizer algo concreto (bloco 15). Tudo no mapa do ano.
// O planeta na casa fala mais forte do que o signo que abre a casa, então os dois não aparecem juntos.
// Se o mesmo planeta já entra nessa área pelo céu, o texto da entrada conta a história, e o sinal sai.
export function sinaisDoAno(vida, ano, entradas = []) {
  const na = (planeta, casa, mapa = ano) => casaDoPlaneta(mapa.longitudes[planeta], mapa.houses) === casa;
  const jaEntra = (planeta, casa) => entradas.some((e) => e.planeta === planeta && e.casa === casa);
  const abre = (casa) => signoDe(ano.houses[casa - 1]);
  const lista = [];
  if (na('Saturn', 2)) { if (!jaEntra('Saturn', 2)) lista.push('Saturno na 2'); } else if (abre(2) === 9 && !jaEntra('Saturn', 2)) lista.push('Capricórnio na 2');
  if (abre(2) === 3 && !na('Moon', 2)) lista.push('Câncer na 2');
  if (na('Mercury', 4)) lista.push('Mercúrio na 4'); else if (abre(4) === 2) lista.push('Gêmeos na 4');
  if (na('Uranus', 4)) { if (!jaEntra('Uranus', 4)) lista.push('Urano na 4'); } else if (abre(4) === 10 && !jaEntra('Uranus', 4)) lista.push('Aquário na 4');
  if (na('Jupiter', 1) && !jaEntra('Jupiter', 1)) lista.push('Júpiter na 1');
  const vozes = (mapa) => ['Jupiter', 'Neptune'].flatMap((p) => [9, 12].filter((casa) => na(p, casa, mapa)).map((casa) => [p, casa]));
  const voz = vozes(ano);
  if (voz.length && !voz.some(([p, casa]) => jaEntra(p, casa))) lista.push('Júpiter ou Netuno na 9 ou na 12');
  if (na('Venus', 11)) lista.push('Vênus na 11');
  if (na('Mercury', 2)) lista.push('Mercúrio na 2');
  if (na('Mercury', 10)) lista.push('Mercúrio na 10');
  if (na('Jupiter', 10) && !jaEntra('Jupiter', 10)) lista.push('Júpiter na 10');
  if (na('Mars', 1)) lista.push('Marte na 1');
  if (na('Mars', 9) && estadoDoPlaneta('Mars', vida, ano).tom === 'mal') lista.push('Marte na 9 tenso');
  if (na('Mars', 11)) lista.push('Marte na 11');
  // Com a Lua na 12, o texto dela já fala de doar
  if (!na('Moon', 12) && PLANETAS.some((p) => na(p, 12))) lista.push('Planeta na 12');
  return { lua: casaDoPlaneta(ano.longitudes.Moon, ano.houses), lista, vozDeNascimento: vozes(vida).length > 0 };
}

// Profecção: cada ano de vida trabalha uma casa. Ao nascer é a 1, e aos 12 anos recomeça.
export const casaDaIdade = (idade) => (idade % 12) + 1;

// Saúde (regra do Felipe): só quando há sinal. Plutão tenso na 1 ou na 6, planeta tenso dentro da 6 ou
// regente da 6 tenso ou na 12 (o corpo avisa, a pessoa ignora e pode virar crônico). Sem isso devolve null, e a leitura não fala de saúde.
export function saudeDoAno(vida, ano, entradas = []) {
  const tenso = (planeta) => estadoDoPlaneta(planeta, vida, ano).tom === 'mal';
  const parte = signoDe(ano.houses[5]);
  const naSeis = PLANETAS.filter((p) => casaDoPlaneta(ano.longitudes[p], ano.houses) === 6);
  const ignorados = casaDoPlaneta(ano.longitudes[REGENTES[parte]], ano.houses) === 12;
  const tensos = [...new Set([...naSeis, REGENTES[parte]])].filter(tenso);
  const alerta = ignorados || tensos.length > 0;
  const ondePlutao = [casaDoPlaneta(ano.longitudes.Pluto, ano.houses), ...entradas.filter((e) => e.planeta === 'Pluto').map((e) => e.casa)];
  const plutao = tenso('Pluto') ? ondePlutao.find((casa) => casa === 1 || casa === 6) ?? null : null;
  if (!alerta && !plutao) return null;
  return {
    plutao, tensos, parte: alerta ? parte : null, ignorados, firme: ignorados && tenso(REGENTES[parte]),
    antigo: !ignorados && estadoDaCasaNoAno(12, vida, ano).tom === 'mal'   // o texto dos sinais ignorados já diz isso
  };
}

// Onde está cada planeta: o signo, a casa e o signo que abre cada casa. Serve às notações da leitura.
const posicoesDe = (mapa) => ({
  signos: Object.fromEntries([...PLANETAS.map((p) => [p, signoDe(mapa.longitudes[p])]), ['Ascendant', signoDe(mapa.houses[0])], ['Midheaven', signoDe(mapa.houses[9])],
    ...PONTOS_CALCULADOS.filter((p) => Number.isFinite(mapa.longitudes[p])).map((p) => [p, signoDe(mapa.longitudes[p])])]),
  casas: Object.fromEntries(PLANETAS.map((p) => [p, casaDoPlaneta(mapa.longitudes[p], mapa.houses)])),
  abre: mapa.houses.map(signoDe)
});

export function montarMapaDoAno({ vida, ano, inicio, fim, idade, posicaoEm }) {
  const marteEm = (ms) => posicaoEm(ms, 'Mars');
  const trechosDeMarte = passagensDeVez(marteEm, vida.houses, inicio, fim);

  // Uma casa de nascimento lida na revolução: onde cai o signo dela, onde está o regente e a confirmação.
  const casaNoAno = (casa) => {
    const signo = signoDe(vida.houses[casa - 1]);
    const regente = REGENTES[signo];
    const ajuda = casaDoPlaneta(ano.longitudes[regente], ano.houses);
    return {
      casa, signo, regente, caminho: casaDoSigno(signo, ano.houses),
      // A ajuda muda a cada ano; a saída é sempre do mapa de nascimento
      areaDeSaida: saidaDaCasa(casa, casaDoPlaneta(vida.longitudes[regente], vida.houses)), ajuda, signoDaAjuda: signoDe(ano.houses[ajuda - 1]), confirmacao: estadoDaCasaNoAno(casa, vida, ano)
    };
  };
  const marte = trechosDeMarte.map((trecho) => {
    const lida = casaNoAno(trecho.casa);
    return {
      ...trecho, ...lida,
      exagero: exageroDe('Mars', lida.signo, trecho.casa),
      volta: voltaRetrograda(marteEm, Math.max(trecho.entrada ?? inicio, inicio), trecho.saida)
    };
  });

  // Júpiter: só quando entra numa casa nova durante o ano. Voltar para onde já esteve, ou passar
  // poucos dias, não conta.
  const deJupiter = passagens((ms) => posicaoEm(ms, 'Jupiter'), vida.houses, inicio - ANTES, fim);
  const entradas = deJupiter.filter((t, i) => i > 0 && t.entrada >= inicio
    && !deJupiter.slice(0, i).some((antes) => antes.casa === t.casa)
    && (t.saida === null || t.saida - t.entrada >= ESTADIA_MINIMA))
    .map((t) => ({ planeta: 'Jupiter', casa: t.casa, desde: t.entrada, ate: t.saida, fase: 'entrando' }));
  LENTOS.forEach((planeta) => entradasSentidas((ms) => posicaoEm(ms, planeta), vida.houses, inicio, fim)
    .forEach((e) => entradas.push({ planeta, ...e })));

  // O planeta age na área com o filtro do signo em que está.
  entradas.forEach((e) => {
    e.signo = signoDe(posicaoEm(e.planeta === 'Jupiter' ? e.desde : Math.min(e.ate ?? fim, fim), e.planeta));
    e.exagero = exageroDe(e.planeta, e.signo, e.casa);
  });

  // Primeiro os que ficam exatos durante o ano, depois os mais próximos.
  const aspectosDoAno = ['Jupiter', ...LENTOS].flatMap((planeta) => aspectosDeTransito(planeta, posicaoEm, vida, inicio, fim))
    .sort((a, b) => (b.exatos.length > 0) - (a.exatos.length > 0) || a.menorOrbe - b.menorOrbe);

  // O que ficou do ano anterior: planetas de NASCIMENTO contados do ascendente do ano para cima, até a
  // casa 10. O mais perto do ascendente é o que a pessoa mais deixou de trabalhar. Sem nenhum
  // nesse trecho, a lista fica vazia e a leitura pula o capítulo.
  const doAscendente = PLANETAS.map((planeta) => ({
    planeta, signo: signoDe(vida.longitudes[planeta]), casaNoAno: casaDe(vida.longitudes[planeta], ano.houses), distancia: mod360(ano.houses[0] - vida.longitudes[planeta])
  })).sort((a, b) => a.distancia - b.distancia);
  const noQuadrante = doAscendente.filter((p) => p.distancia <= mod360(ano.houses[0] - ano.houses[9]));
  const licaoDeCasa = noQuadrante.slice(0, 2);

  const trios = [[1, 2, 3], [4, 5, 6], [7, 8, 9], [10, 11, 12]];
  const angulares = PLANETAS.flatMap((planeta) => trios
    .filter(([angular]) => mod360(ano.houses[angular - 1] - ano.longitudes[planeta]) <= ORBE_ANGULAR)
    .map((casas) => ({ planeta, casas })));

  const areas = Array.from({ length: 12 }, (_, i) => {
    const casa = i + 1;
    const planetas = PLANETAS.filter((p) => casaDoPlaneta(ano.longitudes[p], vida.houses) === casa);
    return { casa, planetas, peso: planetas.reduce((soma, p) => soma + 1 + aspectosCruzados(ano.longitudes[p], vida.longitudes).length, 0) };
  }).filter((a) => a.planetas.length).sort((a, b) => b.peso - a.peso || a.casa - b.casa);

  return {
    inicio, fim, posicoes: { N: posicoesDe(vida), A: posicoesDe(ano) },
    energia: { doAno: signoDe(ano.houses[0]), deNascimento: signoDe(vida.houses[0]), doSol: signoDe(vida.longitudes.Sun),
      // O Sol e o regente do ascendente do ano complementam a energia, pela casa do ano em que estão
      casaDoSol: casaDoPlaneta(ano.longitudes.Sun, ano.houses), casaDoRegente: casaDoPlaneta(ano.longitudes[REGENTES[signoDe(ano.houses[0])]], ano.houses),
      // Planeta tenso na casa 1 do ano, ou o regente do ascendente tenso: o lado difícil do signo pesa mais
      tensa: estadoDaCasaNoAno(1, vida, ano).tom === 'mal' || estadoDoPlaneta(REGENTES[signoDe(ano.houses[0])], vida, ano).tom === 'mal' },
    objetivos: ano.houses.map((cuspide, i) => ({ casaDoAno: i + 1, casaDeNascimento: casaDe(cuspide, vida.houses) })),
    casaDaIdade: Number.isInteger(idade) && idade >= 0 ? casaDaIdade(idade) : null,
    anoAnterior: licaoDeCasa,
    temaForte: temaForteDe(vida, ano),
    sinais: sinaisDoAno(vida, ano, entradas),
    saude: saudeDoAno(vida, ano, entradas),
    // Casa 9 do ano: o signo dá o propósito, e os planetas que estão nela (até dois) dão o tempero
    proposito: {
      signo: signoDe(ano.houses[8]),
      planetas: PLANETAS.filter((p) => casaDoPlaneta(ano.longitudes[p], ano.houses) === 9)
        .sort((a, b) => mod360(ano.longitudes[a] - ano.houses[8] + ORBE) - mod360(ano.longitudes[b] - ano.houses[8] + ORBE)).slice(0, 2)
    },
    principais: [7, 10, 2].map(casaNoAno),   // relacionamento, trabalho e dinheiro entram sempre
    areas, angulares, marte, entradas, aspectosDoAno,
    novoTempo: novoTempoDeMarte(marteEm, vida.longitudes.Mars, inicio, fim),
    // O norte do tempo de rever: a área e o signo do Marte de nascimento. No primeiro grau de um signo,
    // vale o signo de trás, que é para onde Marte volta na revisão
    norteDoNovoTempo: { casa: casaDoPlaneta(vida.longitudes.Mars, vida.houses), signo: signoDe(mod360(vida.longitudes.Mars - 1)), signoDeNascimento: signoDe(vida.longitudes.Mars) },
    dinheiro: {
      registrado: estadoDoPlaneta('Venus', vida, ano),
      naoRegistrado: estadoDoPlaneta('Mercury', vida, ano),
      investimento: estadoDoPlaneta('Jupiter', vida, ano),
      trabalhoComprometido: estadoDaCasaNoAno(10, vida, ano).tom === 'mal'
    }
  };
}
