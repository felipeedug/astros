// Mapa do Ano: mostra a leitura na tela e prepara o PDF. Usada por js/mapa-conta.js.
import { montarMapaDoAno, divisasDoHorario, mod360, PLANETAS } from './mapa-do-ano-calculo.js?v=20261221o';
import { montarLeitura } from './mapa-do-ano-leitura.js?v=20261221o';
import { criarCeu } from './mapa-do-ano-ceu.js?v=20261221o';
import { criarNotacoes, tabelasEmHTML, NOMES } from './mapa-do-ano-tabelas.js?v=20261221o';

const escapar = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const comNegrito = (t) => escapar(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
const buscar = async (arquivo) => {
  const resposta = await fetch(arquivo);
  if (!resposta.ok) throw new Error('Não conseguimos carregar os textos da leitura.');
  return resposta.json();
};

export async function lerMapaDoAno({ vida, periodo, local, nomesDaVida, nascimento }) {
  const [textos, interpretacoes, chaves] = await Promise.all([buscar('data/interpretations-ano.json?v=20261221o'), buscar('data/interpretations.json?v=20261221o'), buscar('data/sun-ascendant-interpretations.json')]);
  const ceu = criarCeu(window.astroWasm);
  // Meio-dia universal do aniversário: o retorno do Sol cai a menos de 3 dias daí
  const perto = (data) => Date.parse(`${data.replace(/-02-29$/, '-02-28')}T12:00:00Z`);
  const inicio = ceu.retornoDoSol(vida.longitudes.Sun, perto(periodo.inicio));
  const fim = ceu.retornoDoSol(vida.longitudes.Sun, perto(periodo.fim));
  const ano = ceu.mapaEm(inicio, Number(local.latitude), Number(local.longitude));
  const resultado = montarMapaDoAno({ vida, ano, inicio, fim, idade: periodo.idade, posicaoEm: ceu.posicaoEm });
  // Quem está retrógrado no mapa do ano: compara meio dia antes e meio dia depois
  const recua = (ms) => PLANETAS.filter((p) => mod360(ceu.posicaoEm(ms + 43200000, p) - ceu.posicaoEm(ms - 43200000, p) + 180) - 180 < 0);
  // Só para a equipe: o que muda se a hora de nascimento estiver arredondada
  const naHora = (instante, lugar) => (minutos) => ceu.mapaEm(instante + minutos * 60000, Number(lugar.latitude), Number(lugar.longitude));
  const divisas = nascimento && divisasDoHorario({
    vida, ano, vidaEm: naHora(ceu.retornoDoSol(vida.longitudes.Sun, perto(nascimento.data_nascimento)), nascimento), anoEm: naHora(inicio, local)
  });
  return { ano, resultado, divisas, recuamNoAno: recua(inicio), capitulos: montarLeitura(resultado, { textos, resumos: interpretacoes.summaries.houseSigns, nomesDaVida, chaves }) };
}

// No resumo, cada linha leva a cor da roda
const CORES = [['**O tema forte', 'destaque'], ['**Também se movimentam', 'destaque'], ['**Para ter mais atenção', 'atencao']];
const classeDo = (p) => {
  if (p.startsWith('**Atenção:**')) return 'ano-atencao';
  if (p.startsWith('**Nota:**')) return 'ano-ligacao';
  const cor = CORES.find(([inicio]) => p.startsWith(inicio))?.[1];
  return cor && `ano-marcado ano-marcado--${cor}`;
};
// `fonte` é a notação: de onde veio aquela análise, em símbolos bem pequenos no fim do parágrafo
const paragrafo = (p, fonte = '') => { const classe = classeDo(p); return `<p${classe ? ` class="${classe}"` : ''}>${comNegrito(p)}${fonte}</p>`; };
// "Você é assim" vira uma anotação à esquerda, e o ano fica à direita (ideia do Felipe)
const VOCE = '**Você é assim:** ';
// Nas duas colunas (pedido do Felipe): à esquerda só o que é do Mapa da Vida, à direita só o que é do ano,
// sem as letras N e A, porque o lado já diz. Não é para ensinar a técnica: o resto (trânsito, a parte de
// nascimento de um passo misturado e o aspecto entre os dois mapas) não aparece aqui.
const daVida = (passo) => passo.some((p) => p.mapa) && passo.every((p) => !p.mapa || p.mapa === 'N');
const doAno = (passo) => {
  const misturado = passo.some((p) => p.mapa && p.mapa !== 'A');
  let mapa;
  const pecas = passo.filter((p) => { if (p.mapa) mapa = p.mapa; return mapa === 'A' && !(misturado && p.aspecto); });
  return pecas.length > 1 ? pecas : null;
};
const SEM_LETRA = { semLetra: true };
function lado(paragrafos, fontes, lembretes, notacao) {
  const nota = paragrafos.find((p) => p.startsWith(VOCE));
  if (!nota) return paragrafos.map((p, i) => lembretes[i] + paragrafo(p, notacao(fontes[i]))).join('');
  let primeiro = true;
  const subiram = [];
  const ano = paragrafos.map((p, i) => {
    if (p === nota) return '';
    const vida = fontes[i].filter(daVida);
    const resto = notacao(fontes[i].map(doAno).filter(Boolean), SEM_LETRA);
    // O primeiro parágrafo começa junto do "Como você é": os símbolos dele ficam embaixo desse texto
    if (primeiro) { primeiro = false; subiram.push(...vida); return lembretes[i] + paragrafo(p, resto); }
    return lembretes[i] + paragrafo(p, resto + (vida.length ? `<span class="ano-fonte-vida">${notacao(vida, SEM_LETRA)}</span>` : ''));
  }).join('');
  const voce = nota.slice(VOCE.length);
  return `<div class="ano-lados">
    <aside class="ano-voce"><p class="ano-lado-rotulo">Como você é</p><p>${comNegrito(voce.charAt(0).toUpperCase() + voce.slice(1))}${notacao([...fontes[paragrafos.indexOf(nota)], ...subiram], SEM_LETRA)}</p></aside>
    <div class="ano-agora"><p class="ano-lado-rotulo">Como você está</p>${ano}</div>
  </div>`;
}

// A bola de uma área, igual na roda e nos quadros da leitura
const bola = (a, x, y) => {
  const classes = ['ano-roda-area', a.destaque && 'e-destaque', a.quando && 'no-caminho', a.atencao && 'pede-atencao'].filter(Boolean).join(' ');
  return `<g class="${classes}"><circle cx="${x}" cy="${y}" r="38"/>${a.atencao ? `<circle class="ano-roda-anel" cx="${x}" cy="${y}" r="42"/>` : ''}
      <text class="ano-roda-nome" x="${x}" y="${a.quando ? y - 1 : Number(y) + 5}">${escapar(a.curto)}</text>${a.quando ? `<text class="ano-roda-mes" x="${x}" y="${Number(y) + 15}">${escapar(a.quando)}</text>` : ''}</g>`;
};
const etiquetas = (a) => [a.destaque && ['destaque', 'Área em destaque'], a.quando && ['caminho', 'No caminho do ano'], a.atencao && ['atencao', 'Pede mais atenção']]
  .filter(Boolean).map(([tipo, texto]) => `<span class="ano-legenda ano-legenda--${tipo}">${texto}</span>`).join('');

// Os momentos do ano em quadros: a ação, a data e uma linha de explicação
const quadro = (m, notacao, tag = 'div') => `<${tag} class="ano-momento"><strong>${escapar(m.acao)}</strong><span class="ano-momento-data">${escapar(m.quando.charAt(0).toUpperCase() + m.quando.slice(1))}</span><span>${escapar(m.texto)}${notacao(m.fonte)}</span></${tag}>`;
const COLUNAS = { 1: 'sao-um', 3: 'sao-tres', 5: 'sao-cinco' };
const momentosEmHTML = (momentos, notacao) => `<div class="ano-momentos"><p class="ano-momentos-titulo">As datas do seu ano</p><ul class="${COLUNAS[momentos.length] ?? ''}">${momentos.map((m) => quadro(m, notacao, 'li')).join('')}</ul></div>`;

function bloco(b, areas, notacao) {
  const a = b.casa && areas.find((x) => x.casa === b.casa);
  const marcas = a ? etiquetas(a) : '';
  const titulo = `${b.titulo ? `<h4>${escapar(b.titulo)}</h4>` : ''}${b.sub ? `<p class="ano-ligacao">${escapar(b.sub)}</p>` : ''}${marcas ? `<div class="ano-etiquetas">${marcas}</div>` : ''}`;
  // No PDF, só os quadros longos podem continuar na página seguinte
  const longo = b.paragrafos.join('').length > 600 || Boolean(b.momentos);
  return `<article class="interpretation-card ano-bloco${longo ? ' ano-bloco--longo' : ''}">
  ${a ? `<header class="ano-cabeca"><svg class="ano-bola" viewBox="0 0 88 88" aria-hidden="true">${bola(a, 44, 44)}</svg><div>${titulo}</div></header>` : titulo}
  ${b.quadro ? quadro(b.quadro, notacao) : ''}${b.datas && b.datas !== b.quadro?.quando ? `<p class="ano-datas">${escapar(b.datas.charAt(0).toUpperCase() + b.datas.slice(1))}</p>` : ''}
  ${lado(b.paragrafos, b.fontes, b.lembretes.map((m) => (m ? quadro(m, notacao) : '')), notacao)}${b.momentos?.length ? momentosEmHTML(b.momentos, notacao) : ''}
</article>`;
}

// A roda das 12 áreas (ideia das apresentações do Felipe): acende o que o ano vai mexer.
// A área 1 fica à esquerda e a conta desce, como na mandala.
export function rodaEmSVG({ caminho, areas }, anos) {
  const ponto = (casa, raio) => {
    const angulo = Math.PI + (casa - 1) * (Math.PI / 6);
    return [210 + raio * Math.cos(angulo), 210 - raio * Math.sin(angulo)].map((n) => n.toFixed(1));
  };
  // O caminho do ano, por trás das áreas: da primeira à última, sem dar mais de uma volta
  const passos = Math.min(caminho.length - 1, 11);
  const ultimaCasa = ((caminho[0] - 1 + passos) % 12) + 1;
  const arco = passos ? `<path class="ano-roda-caminho" d="M ${ponto(caminho[0], 164).join(' ')} A 164 164 0 ${passos > 6 ? 1 : 0} 0 ${ponto(ultimaCasa, 164).join(' ')}"/>` : '';
  const bolas = areas.map((a) => bola(a, ...ponto(a.casa, 164))).join('');
  const nomes = (teste) => areas.filter(teste).map((a) => a.nome).join('; ') || 'nenhuma';
  return `<figure class="ano-roda">
    <svg viewBox="0 0 420 420" role="img" aria-label="${escapar(`As 12 áreas da sua vida neste ano. Em destaque: ${nomes((a) => a.destaque)}. Pedem atenção: ${nomes((a) => a.atencao)}.`)}">
      <circle class="ano-roda-trilho" cx="210" cy="210" r="164"/>${arco}${bolas}
      <text class="ano-roda-rotulo" x="210" y="186">AS ÁREAS DA SUA VIDA</text>
      <text class="ano-roda-verbo" x="210" y="222">${escapar(anos.join(' a '))}</text>
    </svg>
    <figcaption><span class="ano-legenda ano-legenda--destaque">Áreas em destaque</span><span class="ano-legenda ano-legenda--caminho">No caminho do ano, com o mês em que começa</span>${areas.some((a) => a.atencao) ? '<span class="ano-legenda ano-legenda--atencao">Pedem mais atenção</span>' : ''}</figcaption>
  </figure>`;
}

const BOTAO_PDF = '<button type="button" class="print-button" data-ano-pdf><span aria-hidden="true">⎙</span> Imprimir / salvar PDF</button>';

// A explicação em azul, igual à dos capítulos do Mapa da Vida
const explicacao = (texto) => `<p class="interpretation-introduction ano-explica">${texto}</p>`;

// A primeira página: o que é o Mapa do Ano, os dados e o índice
const abertura = ({ datas }) => `<div class="interpretation-introduction ano-explica ano-abertura">
      <p>O seu ano não começa em janeiro: ele começa no seu aniversário. O <strong>Mapa do Ano</strong> mostra o que a vida convida você a viver de um aniversário ao outro. Este vai de <strong>${escapar(datas)}</strong>.</p>
      <p>O Mapa da Vida conta como você é. O Mapa do Ano conta como você está: as áreas que mais se movimentam, os períodos bons para agir e os que pedem calma. Ele não é uma previsão fechada. É um apoio para você fazer as suas escolhas.</p>
    </div>`;

// A capa: a chave e as áreas da vida que o ano movimenta. No PDF, ocupa uma folha inteira
const capa = ({ datas, roda }) => `<section class="ano-capa" aria-label="A chave do seu ano e as áreas da sua vida">
      <p class="ano-chave"><span class="ano-chave-rotulo">A chave do seu ano</span><strong>${escapar(roda.chave)}</strong><span>É a atitude que abre as portas deste ano. Leve essa frase com você.</span></p>
      ${rodaEmSVG(roda, datas.match(/\d{4}/g))}
    </section>`;

export function leituraEmHTML(capitulos, nome, { dados = '', notacao = () => '', tabelas = '' } = {}) {
  const resumo = capitulos.find((c) => c.roda);
  const { areas } = resumo.roda;
  const lista = capitulos.map((c) => `<li><a href="#ano-${c.id}" data-capitulo="${c.id}">${escapar(c.titulo)}</a></li>`).join('') + '<li><a href="#ano-mandala" data-capitulo="mandala">Mandala, tabelas e legenda</a></li>';
  return `<h2 class="interpretation-main-title">MAPA DO ANO${nome ? ` | ${escapar(nome.toUpperCase())}` : ''}</h2>
    <div class="ano-acoes ano-acoes--topo"><div class="ano-escolhas"></div>${BOTAO_PDF}</div>
    ${abertura(resumo)}
    ${dados ? `<section class="ano-dados" aria-label="Dados usados nesta leitura">${dados}</section>` : ''}
    <nav class="interpretation-bookend ano-indice" aria-label="Capítulos da leitura"><p class="ano-indice-titulo">O que você vai encontrar aqui</p><ol>${lista}</ol></nav>
    ${capa(resumo)}
    ${capitulos.map((c, i) => `<section class="interpretation-topic ano-capitulo ano-capitulo--${c.id}" id="ano-${c.id}" aria-labelledby="ano-titulo-${c.id}">
      <h3 class="interpretation-subtitle" id="ano-titulo-${c.id}">${i + 1}. ${escapar(c.titulo)}</h3>
      ${c.datas ? `<p class="ano-periodo">${escapar(c.datas)}</p>` : ''}
      ${explicacao(escapar(c.explica))}${c.blocos.map((b) => bloco(b, areas, notacao)).join('')}
    </section>`).join('')}
    <section class="interpretation-topic ano-capitulo ano-capitulo--mandala" id="ano-mandala">
      <h3 class="interpretation-subtitle">${capitulos.length + 1}. Mandala, tabelas e legenda</h3>
      ${explicacao('Para quem estuda ou tem curiosidade. Aqui você vê o desenho do seu ano (por dentro) e o do seu nascimento (por fora). Os símbolos pequenos no fim de cada análise mostram de onde ela veio, e você não precisa deles para aproveitar a leitura.')}
      <article class="interpretation-card ano-bloco"><div data-ano-mandala></div></article>
      ${tabelas}
    </section>
    <div class="ano-acoes">
      ${BOTAO_PDF}
    </div>`;
}

// Junta as duas camadas do desenho (o ano por dentro, o nascimento por fora) numa imagem só
function mandala() {
  const camadas = ['#chart', '#solar-overlay-chart'].map((s) => document.querySelector(s));
  const tela = document.createElement('canvas');
  tela.width = camadas[0].width;
  tela.height = camadas[0].height;
  const pincel = tela.getContext('2d');
  camadas.forEach((camada) => pincel.drawImage(camada, 0, 0, tela.width, tela.height));
  const imagem = new Image();
  imagem.alt = 'Mandala do ano, com o mapa do ano por dentro e o mapa de nascimento por fora';
  imagem.src = tela.toDataURL('image/png');
  return imagem;
}

async function imprimir(nome, ano) {
  await document.fonts.ready;
  const titulo = document.title;
  document.title = `${(nome || 'visitante').replace(/[<>:"/\\|?*]/g, '').trim()} - Mapa do Ano ${ano}-${ano + 1}`;
  document.body.classList.add('map-life-print');
  window.addEventListener('afterprint', () => {
    document.title = titulo;
    document.body.classList.remove('map-life-print');
  }, { once: true });
  window.print();
}

// O aviso da hora de nascimento: só a equipe vê, e ele não sai no PDF
const DE_QUAL = { N: 'de nascimento', A: 'do ano' };
export function avisoDaHora({ ascendentes, planetas }, { nomesDosSignos }) {
  if (!ascendentes.length && !planetas.length) return '';
  const linhas = [
    ...ascendentes.map((a) => `<strong>O ascendente ${DE_QUAL[a.mapa]} está na divisa:</strong> é ${nomesDosSignos[a.signo]}, mas vira ${nomesDosSignos[a.outro]} se a hora de nascimento for ${Math.abs(a.minutos)} ${Math.abs(a.minutos) === 1 ? 'minuto' : 'minutos'} mais ${a.minutos < 0 ? 'cedo' : 'tarde'}.`),
    ...planetas.map((p) => `<strong>${NOMES[p.planeta]} ${DE_QUAL[p.mapa]} está a até 1 grau da divisa:</strong> a leitura usa a casa ${p.casa}. Olhe também a casa ${p.outra}.`)
  ];
  return `<aside class="ano-aviso-equipe" aria-label="Aviso para a equipe"><p><strong>Só a equipe vê: confira a hora de nascimento</strong></p><ul>${linhas.map((l) => `<li>${l}</li>`).join('')}</ul><p>Este aviso não aparece para o cliente nem no PDF.</p></aside>`;
}

// As opções do seletor de ano: [{ ano, nota }]
const opcoesDeAno = (anos, escolhido) => anos.map(({ ano, nota }) => `<option value="${ano}"${ano === escolhido ? ' selected' : ''}>${ano} a ${ano + 1}${nota ? ` (${nota})` : ''}</option>`).join('');

export async function mostrarMapaDoAno({ mapa, nome, periodo, local, anos = [], nascimento = null, cidadeSuposta = false, aoTrocarCidade, aoTrocarAno }) {
  if (!document.querySelector('link[data-mapa-do-ano]')) {
    const folha = document.createElement('link');
    folha.rel = 'stylesheet';
    folha.href = 'css/mapa-do-ano.css?v=20261221o';
    folha.dataset.mapaDoAno = '';
    document.head.append(folha);
    await new Promise((pronto) => { folha.onload = pronto; folha.onerror = pronto; });
  }
  const vida = mapa.natalChart();
  const leitura = await lerMapaDoAno({ vida, periodo, local, nomesDaVida: mapa.areas, nascimento });
  // Desenha os dois mapas, para a mandala do fim da leitura
  await mapa.renderYear(periodo.ano, local, { instante: leitura.resultado.inicio, ...leitura.ano });
  const painel = document.querySelector('#interpretation-panel');
  const conteudo = document.querySelector('#interpretation-content');
  // O quadro com data, hora, lugar e fuso dos dois mapas, para a pessoa conferir (o mesmo da ferramenta)
  conteudo.innerHTML = leituraEmHTML(leitura.capitulos, nome, {
    dados: document.querySelector('#chart-metadata').innerHTML,
    notacao: criarNotacoes(mapa.simbolos, leitura.resultado.posicoes).emHTML,
    tabelas: tabelasEmHTML({ vida, ano: leitura.ano, recuam: { N: mapa.retrogrados(), A: leitura.recuamNoAno } }, mapa.simbolos, leitura.resultado.posicoes)
  });
  if (leitura.divisas) conteudo.querySelector('.ano-acoes--topo').insertAdjacentHTML('afterend', avisoDaHora(leitura.divisas, mapa.simbolos));
  const imagem = mandala();
  conteudo.querySelector('[data-ano-mandala]').append(imagem);
  await imagem.decode().catch(() => {});
  painel.hidden = false;
  document.body.classList.add('so-interpretacao', 'leitura-do-ano');
  conteudo.querySelectorAll('[data-ano-pdf]').forEach((botao) => botao.addEventListener('click', () => imprimir(nome, periodo.ano)));
  // O endereço da página usa # para trocar de tela: aqui só rola até o capítulo
  conteudo.querySelectorAll('[data-capitulo]').forEach((link) => link.addEventListener('click', (evento) => {
    evento.preventDefault();
    evento.stopPropagation();
    document.getElementById(`ano-${link.dataset.capitulo}`).scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  const escolhas = conteudo.querySelector('.ano-escolhas');
  if (aoTrocarAno && anos.length > 1) {
    escolhas.insertAdjacentHTML('beforeend', `<label class="ano-escolher">Ver outro ano <select>${opcoesDeAno(anos, periodo.ano)}</select></label>`);
    escolhas.querySelector('select').addEventListener('change', (evento) => aoTrocarAno(Number(evento.target.value)));
  }
  if (aoTrocarCidade) {
    const trocar = document.createElement('button');
    trocar.type = 'button';
    trocar.className = 'ano-trocar';
    trocar.textContent = cidadeSuposta ? `Usamos a mesma cidade, ${local.cidade}. Se nesse aniversário a cidade é outra, troque aqui` : `Aniversário em ${local.cidade}. Trocar a cidade`;
    trocar.addEventListener('click', aoTrocarCidade);
    escolhas.append(trocar);
  }
  window.scrollTo({ top: 0 });
  return leitura;
}
