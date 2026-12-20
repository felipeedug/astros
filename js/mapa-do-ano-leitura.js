// Mapa do Ano: transforma o cálculo (mapa-do-ano-calculo.js) em leitura. Sem tela: devolve capítulos,
// cada um com blocos { casa, titulo, sub, datas, paragrafos }. Nada de signo, planeta, casa ou aspecto aqui.
// textos = data/interpretations-ano.json · resumos = summaries.houseSigns de data/interpretations.json
// chaves = data/sun-ascendant-interpretations.json (a chave de cada Sol com ascendente)
// nomesDaVida = mapLifeAreas (app.js), para ligar cada área ao Mapa da Vida.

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
const paraFora = { conjuncao: 'encontro', sextil: 'facil', trigono: 'facil', quadratura: 'tenso', oposicao: 'tenso' };

export function montarLeitura(r, { textos, resumos, nomesDaVida, chaves }) {
  const usados = new Set();
  // Uma frase não aparece duas vezes na mesma leitura.
  const umaVez = (texto) => { if (!texto || usados.has(texto)) return null; usados.add(texto); return texto; };
  const metades = (signo, casa) => {
    const [primeira, segunda] = resumos[`${signo}:${casa}`].replace(/\*\*/g, '').split('. Portanto, ');
    return { voce: `${primeira}.`, conselho: segunda };
  };
  const area = (casa) => textos.areas[casa];
  const limpos = (lista) => lista.filter(Boolean);
  const vida = (casa) => `No seu Mapa da Vida: ${nomesDaVida[casa]}`;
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
    // A saída: só nas áreas tensas, e cada conselho uma vez
    const saida = lida.areaDeSaida === lida.casa ? textos.saidas.propria : textos.saidas[lida.areaDeSaida];
    const conselho = umaVez(saida) ?? umaVez(`A saída também passa por ${minuscula(area(lida.areaDeSaida))}.`);
    return limpos([
      `**Atenção:** ${aviso}${origem ? ` ${origem}` : ''}${sombra ? ` ${sombra}` : ''}${porta}`,
      conselho && `**Se esta área travar:** ${minuscula(conselho)}`
    ]);
  };

  // Relacionamento, trabalho e dinheiro
  const principais = r.principais.map((lida) => {
    const bloco = {
      casa: lida.casa, titulo: area(lida.casa), sub: vida(lida.casa),
      paragrafos: limpos([
        `**Você é assim:** ${minuscula(metades(lida.signo, lida.casa).voce)}`,
        lida.casa === 7 ? textos.relacaoE : null,
        `**Neste ano:** ${minuscula(textos.principais[lida.casa][lida.caminho].caminho)}`,
        `**O que ajuda:** ${minuscula(textos.principais[lida.casa][lida.ajuda].ajuda)}`,
        ...alerta(lida)
      ])
    };
    if (lida.casa === 2) {
      const d = r.dinheiro;
      const registrado = d.registrado.tom === 'mal' && d.trabalhoComprometido ? 'malComTrabalho' : d.registrado.tom;
      bloco.paragrafos.push(
        `**Dinheiro registrado:** ${textos.dinheiro.registrado[registrado]}`,
        `**Dinheiro não registrado:** ${textos.dinheiro.naoRegistrado[d.naoRegistrado.tom]}`,
        `**Dinheiro de investimento:** ${textos.dinheiro.investimento[d.investimento.tom]}`,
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
  const temaForte = limpos([
    `**O tema forte do seu ano é ${minuscula(area(tema.casa))}.** ${textos.temas[tema.casa]}${tema.pessoais.length ? ` ${textos.temas.maisForte}` : ''}`,
    jaTemAlguem(tema.casa)
  ]);

  // Movimentos maiores: entradas em casa e os aspectos que ficam exatos no ano
  const entradas = r.entradas.map((e) => ({
    casa: e.casa, titulo: area(e.casa), sub: vida(e.casa),
    datas: e.ate && e.ate < r.fim ? periodo(e.desde, e.ate) : `a partir de ${dataPorExtenso(e.desde)}`,
    paragrafos: limpos([
      e.planeta === 'Jupiter' ? null : umaVez(textos.fases[e.fase]),
      `${textos.entradas[`${e.planeta}:${e.casa}`]} ${umaVez(textos.filtros[e.signo]) ?? ''}`.trim(),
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
      titulo: i ? null : 'Datas para acompanhar', datas: `por volta de ${juntar(a.exatos.map(dataPorExtenso))}`,
      paragrafos: limpos([
        `${base.abertura} ${variacoes[n % variacoes.length]} ${base[conselho]}`,
        a.exatos.length > 1 ? umaVez('A primeira data mostra o assunto, a volta pede revisão, e a última ajuda a concluir.') : null
      ])
    };
  });

  // Os períodos do ano (Marte)
  const jaLidas = new Map(r.principais.map((p) => [p.casa, p]));
  let crescimentos = 0;
  const periodos = r.marte.map((t) => {
    const paragrafos = limpos([textos.marte[t.casa], jaTemAlguem(t.casa)]);
    if (jaLidas.has(t.casa)) {
      // Já foi lida no começo: repete aqui, para ninguém precisar voltar (pedido do Felipe)
      const lida = jaLidas.get(t.casa);
      paragrafos.push(
        `**Você é assim:** ${minuscula(metades(lida.signo, lida.casa).voce)}`,
        `**Como vimos no começo:** ${minuscula(textos.principais[lida.casa][lida.caminho].caminho)}`,
        `**O que ajuda:** ${minuscula(textos.principais[lida.casa][lida.ajuda].ajuda)}`
      );
      if (lida.confirmacao.tom === 'mal') paragrafos.push(umaVez('**Atenção:** esta área pede mais cuidado neste ano, e este é o período em que ela mais se movimenta. Vá com calma e cuide dos combinados.')
        ?? '**Atenção:** aqui também vale um cuidado maior. Não decida no calor da hora.');
    } else if (t.casa === 6) {
      // Rotina e trabalho do dia a dia: conselhos próprios, para conversar com a abertura
      paragrafos.push(
        `**Você é assim:** ${minuscula(metades(t.signo, t.casa).voce)}`,
        `**Como crescer aqui:** ${minuscula(textos.principais[6][t.caminho].caminho)}`,
        `**O que ajuda:** ${minuscula(textos.principais[6][t.ajuda].ajuda)}`
      );
    } else {
      // O da casa 1 já abriu a leitura
      if (t.casa !== 1) paragrafos.push(`**Você é assim:** ${minuscula(metades(t.signo, t.casa).voce)}`);
      const caminho = umaVez(metades(t.signo, t.caminho).conselho);
      const ajuda = umaVez(metades(t.signoDaAjuda, t.ajuda).conselho);
      if (caminho) {
        const inicio = textos.cresce.inicios[crescimentos++ % textos.cresce.inicios.length];
        const trabalho = t.caminho === 10 ? umaVez(textos.cresce.trabalho) : null;
        paragrafos.push(`**${inicio} ${textos.cresce[t.caminho].cresce}:** ${caminho}${trabalho ? ` ${trabalho}` : ''}`);
      }
      if (ajuda) {
        const porque = umaVez(textos.cresce.porque);
        paragrafos.push(`**O que ajuda você é ${textos.cresce[t.ajuda].ajuda}:** ${ajuda}${porque ? ` ${porque}` : ''}`);
      }
    }
    if (t.exagero) {
      paragrafos.push(umaVez(textos.exageros[t.exagero === 2 ? 'MarsDuplo' : 'Mars'])
        ?? 'Aqui também vale o cuidado com o exagero: respire antes de agir.');
    }
    if (t.volta) paragrafos.push(`**${t.volta.desde ? `De ${periodo(t.volta.desde, t.volta.ate)}` : `Até ${dataPorExtenso(t.volta.ate)}`}**, ${minuscula(textos.volta[t.casa])}`);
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
  // O último período passa do aniversário: uma revisão que só começa depois dele é do ano que vem
  const volta = r.marte.find((t) => t.volta && (t.volta.desde ?? r.inicio) < r.fim)?.volta;
  const recolher = r.marte.find((t) => t.casa === 12);
  const depois = volta && volta.ate < r.fim ? volta.ate : null;
  const energia = textos.energia[r.energia.doAno];
  // Que tipo de ano é: repetir o ascendente de nascimento é recomeçar; Áries é um novo início; Peixes fecha um ciclo
  const mesmaEnergia = r.energia.doAno === r.energia.deNascimento;
  const tipoDeAno = mesmaEnergia ? textos.tipoDeAno.recomeco : { 0: textos.tipoDeAno.inicio, 11: textos.tipoDeAno.fim }[r.energia.doAno];
  const objetivo = textos.objetivo[r.objetivos[0].casaDeNascimento];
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
  const momentos = limpos([
    comecar && `**Para começar:** ${periodo(comecar.entrada, comecar.saida)}, em ${minuscula(area(comecar.casa))}.`,
    firme ? `**Para decidir:** por volta de ${dataPorExtenso(firme.exatos[0])}, quando as coisas tendem a fluir melhor.`
      : `**Para decidir:** ${depois ? `depois de ${dataPorExtenso(depois)}, quando a fase de revisão termina` : 'sem pressa, depois de dormir sobre o assunto'}.`,
    volta ? `**Para rever e descansar:** ${volta.desde ? periodo(Math.max(volta.desde, r.inicio), Math.min(volta.ate, r.fim)) : `até ${dataPorExtenso(volta.ate)}`}.`
      : recolher?.entrada ? `**Para descansar e voltar para si:** ${periodo(recolher.entrada, recolher.saida)}.`
        : `**Para descansar:** o último mês antes do seu próximo aniversário.`,
    tensas.size && `**Para ter mais atenção:** ${juntar([...tensas].sort((a, b) => a - b).map((casa) => minuscula(area(casa))), '; ', '; ')}.`
  ]);

  // No máximo quatro sinais: os de planeta na casa dizem mais do que os de signo e o da 12, que é geral
  const geral = (s) => Number(/^(Câncer|Gêmeos|Aquário|Capricórnio|Planeta)/.test(s));
  const sinais = [...r.sinais.lista].sort((a, b) => geral(a) - geral(b)).slice(0, 4);

  return [
    { id: 'resumo', titulo: 'O seu ano em resumo', datas: periodo(r.inicio, r.fim), roda, blocos: [{ paragrafos: [
      `A chave do seu ano é **${chave}**. ${objetivo.split('. ')[0].replace(/\.?$/, '.')}`,
      ...(tipoDeAno ? [`**${tipoDeAno.split('. ')[0]}.** ${tipoDeAno.split('. ').slice(1).join('. ')}`] : []),
      ...temaForte,
      `**Também se movimentam:** ${juntar(destaques.slice(1).map((casa) => minuscula(area(casa))), '; ', '; ')}.`,
      ...momentos
    ] }] },
    ...(r.anoAnterior.length ? [{ id: 'ano-anterior', titulo: 'O que ficou do ano anterior', blocos: [{ paragrafos: r.anoAnterior.map(({ planeta, signo }, i) => {
      const { licao, agora } = textos.anoAnterior.planetas[planeta];
      const onde = `Isso pode aparecer ${textos.anoAnterior.signos[signo]}.`;
      return i ? `**Uma coisinha a mais:** ${licao} ${agora.replace('Neste ano, ', 'Agora, ')}`
        : `**A sua lição de casa:** no ano que passou, ${licao} ${onde} ${agora}`;
    }) }] }] : []),
    { id: 'energia', titulo: 'A energia do seu ano', blocos: [{ paragrafos: limpos([
      `**Você é assim:** ${minuscula(metades(r.energia.deNascimento, 1).voce)}`,
      mesmaEnergia ? maiuscula(textos.energiaIgual) : null,
      `**A chave do seu ano é ${chave}.** Guarde essa frase e volte a ela quando ficar em dúvida.`,
      `**O verbo do seu ano é ${energia.verbo}.** Neste ano, ${energia.ano}`,
      `**Cuide de** ${energia.cuide}${r.energia.tensa ? ` ${textos.cuidado[mesmaEnergia ? 'conhecida' : 'nova']}` : ''}`,
      `**A sua motivação aparece** ${textos.motivacao[r.energia.casaDoSol]}${r.energia.casaDoRegente === r.energia.casaDoSol && r.energia.casaDoRegente !== 12 ? ` ${textos.motivacao.junto}` : ''}`,
      // Regente do ascendente do ano na 12: ano de perdas e de coisas difíceis de entender. Vira alerta
      r.energia.casaDoRegente === 12 ? `**Atenção:** ${textos.anoPorDentro}` : r.energia.casaDoRegente === r.energia.casaDoSol ? null : `**O que ajuda essa energia** é ${textos.cresce[r.energia.casaDoRegente].ajuda}.`,
      objetivo,
      r.casaDaIdade ? `**A sua idade também conta:** esta é uma fase ${textos.idade[r.casaDaIdade]}${r.casaDaIdade === tema.casa ? ` ${textos.idade.reforco}` : ''}` : null
    ]) }] },
    { id: 'principais', titulo: 'Relacionamento, trabalho e dinheiro', blocos: principais },
    // Só quando há sinal: se está tudo bem, a leitura não fala de saúde
    ...(r.saude ? [{ id: 'saude', titulo: 'O cuidado com a sua saúde', blocos: [{ paragrafos: limpos([
      r.saude.ignorados ? `**Atenção:** ${textos.saude.ignorados}${r.saude.firme ? ` ${textos.saude.firme}` : ''}` : null,
      r.saude.plutao ? `**Atenção:** ${textos.saude.plutao[r.saude.plutao]}` : null,
      r.saude.ignorados || r.saude.plutao ? null : `**Atenção:** ${textos.saude.alerta}`,
      r.saude.parte === null ? null : `**Olhe com mais carinho para** ${textos.saude.partes[r.saude.parte]}. ${textos.saude.conte}`,
      r.saude.antigo ? `**Não deixe para depois:** ${textos.saude.antigo}` : null,
      `**Não espere:** ${textos.saude.naoEspere}`,
      `**Nota:** ${textos.saude.nota}`
    ]) }] }] : []),
    { id: 'sinais', titulo: 'Os sinais do seu ano', blocos: [{ paragrafos: [
      ...sinais.map((s) => `${textos.sinais[s]}${s.startsWith('Júpiter ou') && r.sinais.vozDeNascimento ? ` ${textos.sinais['E no nascimento também']}` : ''}`),
      `**O seu lado que cuida:** ${textos.sinais.Lua[r.sinais.lua]}`
    ] }] },
    ...(entradas.length || encontros.length ? [{ id: 'movimentos', titulo: 'Os movimentos maiores', blocos: [...entradas, ...encontros] }] : []),
    { id: 'periodos', titulo: 'Os períodos do seu ano', blocos: periodos },
    { id: 'fechamento', titulo: 'Para levar com você', blocos: [{ paragrafos: [
      `**O propósito do seu ano:** para além do que acontecer, este é um ano para ${[r.proposito.signo, ...r.proposito.planetas].map((k) => textos.proposito[k]).join(' ')}`,
      textos.proposito.extra,
      textos.fechamento, 'Com carinho, Equipe Entre Estrelas'] }] }
  ];
}

export function leituraEmTexto(capitulos) {
  return capitulos.map((c) => [`## ${c.titulo}`, c.datas && `*${c.datas}*`, ...c.blocos.flatMap((b) => [
    b.titulo && `### ${b.titulo}`, b.sub && `*${b.sub}*`, b.datas && `**${maiuscula(b.datas)}**`, ...b.paragrafos])]
    .filter(Boolean).join('\n\n')).join('\n\n');
}
