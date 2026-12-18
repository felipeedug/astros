// Medidor em meia-lua da Minha área e da Minha Jornada (Sintonia e Jornada).
// O arco enche até 100% e muda de cor conforme a situação; o nome da situação vem escrito
// embaixo (com ícone), para não depender só da cor:
//   🧭 Fora da rota (azul claro) · ↗ Voltando para a rota (azul médio) · ★ Na rota (amarelo das estrelas)

export const ROTA = {
  fora: { nome: 'Fora da rota', icone: '🧭', cor: '#A9C6E8' },
  voltando: { nome: 'Voltando para a rota', icone: '↗', cor: '#6F9BD1' },
  'na-rota': { nome: 'Na rota', icone: '★', cor: '#F0C75E' }
};

// Sintonia: na rota a partir de 80%, voltando de 60% a 79%, fora abaixo de 60%
export const situacaoSintonia = (pc) => (pc >= 80 ? 'na-rota' : pc >= 60 ? 'voltando' : 'fora');

const css = `
.medidor { display: grid; justify-items: center; gap: .1rem; width: 150px; text-align: center; line-height: 1.25; padding: .45rem .6rem .55rem; border-radius: 14px; background: rgba(255,255,255,.08);
  color: #F7F3EA; text-decoration: none; font-family: Montserrat, sans-serif; transition: background .15s, transform .15s; }
.medidor:hover, .medidor:focus-visible { background: rgba(255,255,255,.14); transform: translateY(-1px); outline: 2px solid #F0C75E; outline-offset: 2px; }
.medidor svg { display: block; width: 116px; height: 64px; }
.medidor-valor { font: 700 22px Montserrat, sans-serif; fill: #fff; }
.medidor-nome { font-size: .8rem; font-weight: 700; letter-spacing: .04em; }
.medidor-rota { font-size: .72rem; font-weight: 600; }
.medidor-dica { font-size: .66rem; color: #C9D6E6; }
@media (max-width: 560px) { .medidor { width: auto; flex: 1 1 0; min-width: 0; } .medidor svg { width: 100%; max-width: 116px; } }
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

// pc: percentual (número) ou null quando ainda não há valor; situacao: chave de ROTA
export function medidorHTML({ id, rotulo, pc, situacao, href, dica = '', ordem = 0 }) {
  estilo();
  const rota = ROTA[situacao];
  const f = pc == null ? 0 : Math.max(0, Math.min(1, pc / 100));
  const [x, y] = ponto(f);
  const arco = f > 0 ? `<path d="M10 60 A50 50 0 0 1 ${x} ${y}" fill="none" stroke="${rota?.cor || '#A9C6E8'}" stroke-width="10" stroke-linecap="round"/>` : '';
  const valor = pc == null ? '—' : `${Math.round(pc)}%`;
  return `<a class="medidor" data-ind="${id}" href="${href}" style="order:${ordem}" aria-label="${rotulo}: ${valor}${rota ? `, ${rota.nome}` : ''}. Ver detalhes">
    <svg viewBox="0 0 120 66" aria-hidden="true">
      <path d="M10 60 A50 50 0 0 1 110 60" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="10" stroke-linecap="round"/>
      ${arco}
      <text class="medidor-valor" x="60" y="58" text-anchor="middle">${valor}</text>
    </svg>
    <span class="medidor-nome">${rotulo}</span>
    ${rota ? `<span class="medidor-rota" style="color:${rota.cor}">${rota.icone} ${rota.nome}</span>` : ''}
    ${dica ? `<span class="medidor-dica">${dica}</span>` : ''}
  </a>`;
}

// Põe (ou troca) o medidor dentro de um lugar (ex.: #ma-indicadores)
export function mostrarMedidor(lugar, opcoes) {
  if (!lugar) return;
  lugar.querySelector(`[data-ind="${opcoes.id}"]`)?.remove();
  lugar.insertAdjacentHTML('beforeend', medidorHTML(opcoes));
}
