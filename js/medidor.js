// Medidor em meia-lua da Jornada, em pontos (Minha área e Minha Jornada). O Sintonia não tem medidor:
// é um cartão (js/sintonia-cartao.js), para ninguém confundir os dois (Felipe, 01/01/2027).
// O arco enche até o ideal e muda de cor: verde, amarelo ou vermelho. O nome do nível vem escrito
// embaixo (com ícone), para quem é daltônico não depender só da cor. Os níveis:
//   Jornada:  🧭 Fora da rota · ↗ Voltando para a rota · ★ Na rota
//   Sintonia: os mesmos da página do Sintonia (as cenas da pessoa com fone):
//             📻 Buscando a sintonia (até 59%) · 🎚️ Ajustando a sintonia (60% a 89%) · 🎧 Em sintonia (90% ou mais)

export const ROTA = {
  fora: { nome: 'Fora da rota', icone: '🧭', cor: '#FF9A8B' },
  voltando: { nome: 'Voltando para a rota', icone: '↗', cor: '#F0C75E' },
  'na-rota': { nome: 'Na rota', icone: '★', cor: '#5FD3A6' }
};

// Níveis do Sintonia (iguais aos de sintonia/index.html: 120 e 180 pontos de 200 = 60% e 90%)
export const SINTONIA = {
  buscando: { nome: 'Buscando a sintonia', icone: '📻', cor: '#A9C6E8' },
  ajustando: { nome: 'Ajustando a sintonia', icone: '🎚️', cor: '#6F9BD1' },
  'em-sintonia': { nome: 'Em sintonia', icone: '🎧', cor: '#F0C75E' }
};
export const situacaoSintonia = (pc) => (pc >= 90 ? 'em-sintonia' : pc >= 60 ? 'ajustando' : 'buscando');
const NIVEIS = { ...ROTA, ...SINTONIA };

const css = `
.medidor { display: grid; justify-items: center; gap: .1rem; width: 190px; text-align: center; line-height: 1.25; padding: .45rem .6rem .55rem; border-radius: 14px; background: rgba(255,255,255,.08);
  color: #F7F3EA; text-decoration: none; font-family: Montserrat, sans-serif; transition: background .15s, transform .15s; }
.medidor:hover, .medidor:focus-visible { background: rgba(255,255,255,.14); transform: translateY(-1px); outline: 2px solid #F0C75E; outline-offset: 2px; }
.medidor svg { display: block; width: 140px; height: 77px; }
.medidor-valor { font: 700 26px Montserrat, sans-serif; fill: #fff; }
.medidor-nome { font-size: .8rem; font-weight: 700; letter-spacing: .04em; }
.medidor-rota { font-size: .72rem; font-weight: 600; }
.medidor-dica { font-size: .66rem; color: #C9D6E6; }
@media (max-width: 560px) { .medidor { width: 100%; } }
.nivel-foto { display: block; flex: none; width: 150px; height: auto; aspect-ratio: 3 / 2; object-fit: cover; border-radius: 14px; }
.nivel-lado { display: flex; flex-wrap: wrap; align-items: center; gap: .8rem 1rem; }
.nivel-lado > :not(.nivel-foto) { flex: 1 1 240px; min-width: 0; }
.niveis { margin: 1rem 0 0; padding: .9rem 1rem; border-radius: 14px; background: #F4F7FB; }
.niveis h3 { margin: 0 0 .5rem; font-size: 1rem; }
.niveis ul { list-style: none; margin: 0; padding: 0; display: grid; gap: .45rem; }
.niveis li { padding: .45rem .65rem; border-radius: 10px; font-size: .86rem; line-height: 1.45; color: #3A4654; }
.niveis li strong { color: #16304D; }
.niveis li.nivel-atual { background: #fff; box-shadow: 0 0 0 2px #F0C75E; }
.niveis li.nivel-atual::after { content: ' ← você está aqui'; font-weight: 700; font-size: .76rem; color: #8A6A10; }
`;
let estiloPosto = false;
function estilo() {
  if (estiloPosto) return;
  estiloPosto = true;
  const s = document.createElement('style');
  s.textContent = css;
  document.head.append(s);
}

const ponto = (f) => {
  const a = Math.PI * (1 - f);
  return [(60 + 50 * Math.cos(a)).toFixed(2), (60 - 50 * Math.sin(a)).toFixed(2)];
};

// pontos: número ou null quando ainda não há valor; ideal: os pontos que enchem o arco; situacao: chave de ROTA
export function medidorHTML({ id, rotulo, pontos, ideal, situacao, href, dica = '', ordem = 0 }) {
  estilo();
  const rota = NIVEIS[situacao];
  const f = pontos == null ? 0 : Math.max(0, Math.min(1, pontos / ideal));
  const [x, y] = ponto(f);
  const arco = f > 0 ? `<path d="M10 60 A50 50 0 0 1 ${x} ${y}" fill="none" stroke="${rota?.cor || '#A9C6E8'}" stroke-width="10" stroke-linecap="round"/>` : '';
  const valor = pontos == null ? '-' : Number(pontos).toLocaleString('pt-BR');
  const de = pontos > ideal ? `pontos (o ideal é ${ideal})` : `de ${ideal} pontos`;
  return `<a class="medidor" data-ind="${id}" href="${href}" style="order:${ordem}" aria-label="${rotulo}: ${valor} ${de}${rota ? `, ${rota.nome}` : ''}. Ver detalhes">
    <svg viewBox="0 0 120 66" aria-hidden="true">
      <path d="M10 60 A50 50 0 0 1 110 60" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="10" stroke-linecap="round"/>
      ${arco}
      <text class="medidor-valor" x="60" y="58" text-anchor="middle">${valor}</text>
    </svg>
    <span class="medidor-dica">${de}</span>
    <span class="medidor-nome">${rotulo}</span>
    ${rota ? `<span class="medidor-rota" style="color:${rota.cor}">${rota.icone} ${rota.nome}</span>` : ''}
    ${dica ? `<span class="medidor-dica">${dica}</span>` : ''}
  </a>`;
}

// "Na rota" começa em 90% do ideal (225 de 250): dá uma folga, e o Sintonia sozinho (até 200) não chega lá.
// É o único lugar desta régua: Minha área, Minha Jornada e Painel leem daqui.
export const NA_ROTA = 90;

// As cores da Jornada sobre fundo claro (barra e lista de níveis)
export const COR_CLARA = { 'na-rota': '#2F8F6B', voltando: '#E0A93B', fora: '#D65F52' };

// O que significa cada nível, do mais alto ao mais baixo, com o da pessoa marcado
const SIGNIFICADO = {
  'em-sintonia': ['180 pontos ou mais', 'Você se reconhece no jeito como age no dia a dia. Agora é aprofundar e brilhar ainda mais.'],
  ajustando: ['de 120 a 179 pontos', 'Você já se conhece em muitas áreas; algumas ainda pedem um ajuste fino. É aí que mora a parte de você que pode se revelar.'],
  buscando: ['menos de 120 pontos', 'Tem muito de você esperando para ser descoberto. E esse é o começo mais bonito da jornada.'],
  'na-rota': ['{rota} pontos ou mais', 'você está em movimento na comunidade, no ritmo certo. Continue assim: a jornada não para.'],
  voltando: ['de {corte} a {antes} pontos', 'você já está se movimentando. Cada passo deste mês aproxima você da rota.'],
  fora: ['menos de {corte} pontos', 'a jornada é contínua, e sempre dá para retomar. Comece por um dos passos abaixo, no seu ritmo. Ficar fora da rota por muito tempo não é sobre pontos: é sobre o risco de seguir num caminho que não é o seu e só perceber depois.']
};
// corte: a partir de quantos % do ideal a pessoa está "Voltando para a rota" (pontos_regras, _perto_percentual)
export function niveisHTML(tipo, atual, corte = 50, ideal = 250) {
  estilo();
  const emPontos = (pc) => Math.ceil(ideal * pc / 100);
  const chaves = tipo === 'sintonia' ? ['em-sintonia', 'ajustando', 'buscando'] : ['na-rota', 'voltando', 'fora'];
  return `<div class="niveis"><h3>O que significa cada nível ${tipo === 'sintonia' ? 'do Sintonia' : 'da Jornada'}</h3><ul>${chaves.map((k) => {
    const n = NIVEIS[k], [faixa, texto] = SIGNIFICADO[k];
    return `<li${k === atual ? ' class="nivel-atual"' : ''}${COR_CLARA[k] ? ` style="border-left:6px solid ${COR_CLARA[k]}"` : ''}><strong>${n.icone} ${n.nome}</strong> (${faixa.replace('{corte}', emPontos(corte)).replace('{rota}', emPontos(NA_ROTA)).replace('{antes}', emPontos(NA_ROTA) - 1)}): ${texto}</li>`;
  }).join('')}</ul></div>`;
}

// Foto que ilustra o nível. Sintonia: as cenas da pessoa com fone (images/sintonia/, as mesmas da avaliação).
// Jornada: images/jornada/<nível>.jpg; se a foto ainda não existir, não aparece nada.
const FOTO = {
  'em-sintonia': ['sintonia/pessoa-em-paz', 'Pessoa de olhos fechados, com fones de ouvido, em paz'],
  ajustando: ['sintonia/pessoa-ajustando', 'Pessoa com fones de ouvido, ajustando o som com a mão'],
  buscando: ['sintonia/pessoa-buscando', 'Pessoa com fones de ouvido, buscando a estação certa'],
  'na-rota': ['jornada/na-rota', 'Carro na estrada, em cima da linha do GPS, indo para a estrela'],
  voltando: ['jornada/voltando-para-a-rota', 'Carro saindo da estrada de terra e voltando para a linha do GPS'],
  fora: ['jornada/fora-da-rota', 'Carro parado numa estrada de terra, longe da linha do GPS; a motorista, perdida, olha o mapa']
};
export function fotoNivelHTML(nivel) {
  const f = FOTO[nivel];
  if (!f) return '';
  // Sintonia tem duas versões de cada cena: sorteia uma (se a 2ª faltar, usa a 1ª)
  const versao = f[0].startsWith('sintonia/') && Math.random() < .5 ? '-2' : '';
  const base = `images/${f[0]}`;
  // Fica escondida até carregar: foto que não existe não deixa espaço vazio
  const erro = versao ? `if(this.dataset.t){this.remove()}else{this.dataset.t=1;this.src='${base}.jpg'}` : 'this.remove()';
  return `<img class="nivel-foto" src="${base}${versao}.jpg" alt="${f[1]}" width="1200" height="800" style="display:none"
    onload="this.style.display=''" onerror="${erro}">`;
}

// Põe (ou troca) o medidor dentro de um lugar (ex.: #ma-indicadores)
export function mostrarMedidor(lugar, opcoes) {
  if (!lugar) return;
  lugar.querySelector(`[data-ind="${opcoes.id}"]`)?.remove();
  lugar.insertAdjacentHTML('beforeend', medidorHTML(opcoes));
}
