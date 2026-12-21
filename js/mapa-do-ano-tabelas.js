// Mapa do Ano: as notações no fim de cada análise e a folha de tabelas do fim (pedido do Felipe, como no
// Mapa da Vida). É a única parte da leitura que fala em planeta, casa e signo: serve a quem estuda.
// desenho = mapa.simbolos (app.js): as letras da fonte Astrovida, as cores e os nomes.
import { PLANETAS, aspectoEntre, aspectosCruzados, casaDoPlaneta, signoDe, mod360 } from './mapa-do-ano-calculo.js?v=20261221o';

const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const MAPAS = { N: 'Mapa da Vida', A: 'Mapa do Ano', T: 'Trânsito' };
export const NOMES = { Sun: 'Sol', Moon: 'Lua', Mercury: 'Mercúrio', Venus: 'Vênus', Mars: 'Marte', Jupiter: 'Júpiter', Saturn: 'Saturno', Uranus: 'Urano', Neptune: 'Netuno', Pluto: 'Plutão', Ascendant: 'Ascendente', Midheaven: 'Meio do Céu', NorthNode: 'Cabeça do Dragão', SouthNode: 'Cauda do Dragão' };
const ASPECTOS = { conjuncao: ['conjunction', 'Conjunção'], sextil: ['sextile', 'Sextil'], quadratura: ['square', 'Quadratura'], trigono: ['trine', 'Trígono'], oposicao: ['opposition', 'Oposição'] };
// Desenhados à mão, para saírem nítidos em qualquer tamanho e no PDF
const RISCOS = {
  conjunction: '<circle cx="3.6" cy="6.4" r="2.4"/><path d="M5.3 4.7 9 1"/>',
  sextile: '<path d="M5 1v8M1.5 3l7 4M8.5 3l-7 4"/>',
  square: '<path d="M1.5 1.5h7v7h-7z"/>',
  trine: '<path d="M5 1.2 9 8.5H1z"/>',
  opposition: '<circle cx="2.4" cy="7.6" r="1.7"/><circle cx="7.6" cy="2.4" r="1.7"/><path d="M3.6 6.4 6.4 3.6"/>'
};
const PONTOS = [...PLANETAS, 'Ascendant', 'Midheaven'];

export function criarNotacoes(desenho, posicoes) {
  const letra = (texto, cor) => `<i class="ano-simbolo" style="color:${cor}">${texto}</i>`;
  const rotulo = (texto, cor) => `<b class="ano-sigla"${cor ? ` style="color:${cor}"` : ''}>${texto}</b>`;
  const corpo = (planeta, signo) => {
    const cor = desenho.cor(signo);
    return desenho.rotulos[planeta] ? rotulo(desenho.rotulos[planeta], cor) : letra(desenho.planetas[planeta], cor);
  };
  const aspecto = (tipo) => {
    const [chave, nome] = ASPECTOS[tipo];
    return `<svg class="ano-aspecto" viewBox="0 0 10 10" style="color:${desenho.coresDosAspectos[chave]}" role="img" aria-label="${nome}">${RISCOS[chave]}</svg>`;
  };

  // Um passo da notação: a letra do mapa e as peças. Devolve o desenho e a mesma coisa por extenso.
  // semLetra: nas colunas "Como você é" e "Como você está" o lado já diz de que mapa é (pedido do Felipe)
  function passo(pecas, semLetra) {
    let mapa;
    const partes = pecas.map((p) => {
      if (p.mapa) { mapa = p.mapa; return [semLetra ? '' : `<b class="ano-mapa">${mapa}</b>`, `${MAPAS[mapa]}:`]; }
      const onde = posicoes[mapa];
      if (p.planeta) return [corpo(p.planeta, p.signo ?? onde?.signos[p.planeta] ?? 0), NOMES[p.planeta]];
      if (p.casa) return [rotulo(ROMANOS[p.casa - 1], desenho.cor(onde.abre[p.casa - 1])), `Casa ${ROMANOS[p.casa - 1]}`];
      if (p.signo !== undefined) return [letra(desenho.signos[p.signo], desenho.cor(p.signo)), desenho.nomesDosSignos[p.signo]];
      if (p.aspecto) return [aspecto(p.aspecto), ASPECTOS[p.aspecto][1].toLowerCase()];
      return [rotulo('R'), 'retrógrado'];
    });
    return { desenho: `<span class="ano-passo">${partes.map(([d]) => d).join('')}</span>`, texto: partes.map(([, t]) => t).join(' ') };
  }
  const emHTML = (fonte, { semLetra = false } = {}) => {
    if (!fonte?.length) return '';
    const passos = fonte.map((f) => passo(f, semLetra));
    const texto = passos.map((p) => p.texto).join('; ');
    return ` <span class="ano-fonte" role="img" aria-label="${texto}" title="${texto}">${passos.map((p) => p.desenho).join('')}</span>`;
  };
  return { emHTML, corpo, letra, rotulo, aspecto };
}

// A folha de tabelas: planetas e casas dos dois mapas, lado a lado, os aspectos e as legendas
export function tabelasEmHTML({ vida, ano, recuam }, desenho, posicoes) {
  const { corpo, letra, rotulo, aspecto } = criarNotacoes(desenho, posicoes);
  const tem = (p) => Number.isFinite(vida.longitudes[p]) && Number.isFinite(ano.longitudes[p]);
  const mapas = [['N', vida], ['A', ano]];
  const grau = (longitude) => {
    const minutos = Math.round(mod360(longitude) * 60) % 21600;
    const signo = Math.floor(minutos / 1800);
    const dentro = minutos % 1800;
    return `${String(Math.floor(dentro / 60)).padStart(2, '0')}°${String(dentro % 60).padStart(2, '0')}′ ${letra(desenho.signos[signo], desenho.cor(signo))}`;
  };
  const casa = (longitude, mapa) => { const n = casaDoPlaneta(longitude, mapa.houses); return rotulo(ROMANOS[n - 1], desenho.cor(signoDe(mapa.houses[n - 1]))); };
  const cabeca = (primeira) => `<thead><tr><th>${primeira}</th><th>Mapa da Vida</th><th>Mapa do Ano</th></tr></thead>`;
  const planetas = [...PLANETAS, ...['NorthNode', 'SouthNode'].filter(tem)].map((p) => `<tr><th>${letra(desenho.planetas[p], '#0F2238')} ${NOMES[p]}</th>${mapas
    .map(([m, mapa]) => `<td>${grau(mapa.longitudes[p])} ${casa(mapa.longitudes[p], mapa)}${recuam[m].includes(p) ? ' <b class="ano-recua">R</b>' : ''}</td>`).join('')}</tr>`).join('');
  const casas = ROMANOS.map((n, i) => `<tr><th>Casa ${n}</th>${mapas.map(([, mapa]) => `<td>${grau(mapa.houses[i])}</td>`).join('')}</tr>`).join('');

  const eixo = (p, m) => corpo(p, posicoes[m].signos[p]);
  const titulos = (lista, m) => lista.map((p) => `<th title="${NOMES[p]}">${eixo(p, m)}</th>`).join('');
  const matriz = (titulo, nota, linhas, colunas, celula) => `<section class="ano-matriz"><h4>${titulo}</h4><p>${nota}</p><table><thead><tr><th></th>${colunas}</tr></thead><tbody>${linhas
    .map(([nome, i]) => `<tr>${nome}${celula(i)}</tr>`).join('')}</tbody></table></section>`;
  // Só metade da tabela: a outra metade repete
  const sozinho = (titulo, nota, m, mapa) => {
    const ponto = (p) => (p === 'Ascendant' ? mapa.houses[0] : p === 'Midheaven' ? mapa.houses[9] : mapa.longitudes[p]);
    return matriz(titulo, nota, PONTOS.slice(0, -1).map((p, i) => [`<th title="${NOMES[p]}">${eixo(p, m)}</th>`, i]), titulos(PONTOS.slice(1), m),
      (i) => PONTOS.slice(1).map((q, j) => {
        if (j < i || (PONTOS[i] === 'Ascendant' && q === 'Midheaven')) return '<td class="ano-vazia"></td>';
        const tipo = aspectoEntre(ponto(PONTOS[i]), ponto(q));
        return `<td>${tipo ? aspecto(tipo) : ''}</td>`;
      }).join(''));
  };
  const deNascimento = { ...vida.longitudes, Ascendant: vida.houses[0], Midheaven: vida.houses[9] };
  const cruzada = matriz('Aspectos entre os dois mapas', 'Nas linhas, os planetas do Mapa do Ano (A). Nas colunas, os do Mapa da Vida (N).',
    PLANETAS.map((p, i) => [`<th title="${NOMES[p]}">${eixo(p, 'A')}</th>`, i]), titulos(PONTOS, 'N'), (i) => {
      const doPlaneta = aspectosCruzados(ano.longitudes[PLANETAS[i]], deNascimento);
      return PONTOS.map((q) => { const a = doPlaneta.find((x) => x.com === q); return `<td>${a ? aspecto(a.tipo) : ''}</td>`; }).join('');
    });

  return `<div class="ano-tabelas">
    <div class="ano-tabelas-par">
      <table class="ano-tabela">${cabeca('Planetas')}<tbody>${planetas}</tbody></table>
      <table class="ano-tabela">${cabeca('Casas')}<tbody>${casas}</tbody></table>
    </div>
    <div class="ano-tabelas-par ano-tabelas-par--matrizes">
      ${cruzada}
      ${sozinho('Aspectos do Mapa do Ano', 'Entre os planetas do próprio ano.', 'A', ano)}
      ${sozinho('Aspectos do Mapa da Vida', 'Entre os planetas do nascimento.', 'N', vida)}
      <section class="ano-legendas">
        <h4>Os signos</h4>
        <p class="ano-legenda-signos">${desenho.nomesDosSignos.map((nome, i) => `<span>${letra(desenho.signos[i], desenho.cor(i))} ${nome}</span>`).join('')}</p>
        <h4>Os aspectos</h4>
        <p class="ano-legenda-signos">${Object.entries(ASPECTOS).map(([tipo, [, nome]]) => `<span>${aspecto(tipo)} ${nome}</span>`).join('')}</p>
        <h4>As notações</h4>
        <p><b class="ano-mapa">N</b> Mapa da Vida (nascimento). <b class="ano-mapa">A</b> Mapa do Ano. <b class="ano-mapa">T</b> trânsito, o céu ao longo do ano. <b class="ano-recua">R</b> planeta retrógrado. I a XII: as casas.</p>
      </section>
    </div>
  </div>`;
}
