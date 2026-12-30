// Ajuste da foto de perfil: a pessoa arrasta para posicionar e aproxima ou afasta, vendo o círculo como no site.
// ajustarFoto(arquivo, posicao?) → { blob, posicao } ou null (cancelou).
// "posicao" guarda o enquadramento, para reabrir o ajuste de onde parou.
// Usado no Painel → Editar cadastro (js/perfil-admin.js).
const LADO = 640;       // tamanho da foto salva (quadrada)
const ZOOM_MAX = 5;

const css = `
#ajustar-foto { width: min(92vw, 380px); box-sizing: border-box; text-align: center; }
#ajustar-foto h2 { margin: 0 0 .3rem; }
#ajustar-foto p { margin: 0 0 .8rem; font-size: .88rem; }
#ajustar-foto .af-palco { position: relative; width: min(100%, 300px); aspect-ratio: 1; margin: 0 auto; overflow: hidden; border-radius: 12px; background: #0F2238; cursor: grab; touch-action: none; user-select: none; }
#ajustar-foto .af-palco:active { cursor: grabbing; }
#ajustar-foto .af-palco:focus-visible { outline: 3px solid #F0C75E; outline-offset: 2px; }
#ajustar-foto canvas { display: block; width: 100%; height: 100%; }
#ajustar-foto .af-palco::after { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 2px solid #F0C75E; box-shadow: 0 0 0 300px rgba(15, 34, 56, .62); pointer-events: none; }
#ajustar-foto .af-zoom { display: flex; align-items: center; gap: .6rem; margin: .9rem auto; max-width: 300px; }
#ajustar-foto .af-zoom input { flex: 1; min-width: 0; margin: 0; padding: 0; }
#ajustar-foto .af-zoom button { width: 44px; height: 44px; flex: none; padding: 0; font-size: 1.3rem; line-height: 1; }
#ajustar-foto .af-botoes { display: flex; gap: .5rem; justify-content: flex-end; }
`;

const limitar = (v, min, max) => Math.min(max, Math.max(min, v));

function montar() {
  let d = document.querySelector('#ajustar-foto');
  if (d) return d;
  const estilo = document.createElement('style');
  estilo.textContent = css;
  document.head.append(estilo);
  d = document.createElement('dialog');
  d.id = 'ajustar-foto';
  d.className = 'cartao';
  d.setAttribute('aria-labelledby', 'af-titulo');
  d.innerHTML = `
    <h2 id="af-titulo">Ajeitar a foto</h2>
    <p class="suave">Arraste a foto para posicionar. O que está dentro do círculo é o que aparece no site.</p>
    <div class="af-palco" tabindex="0" role="group" aria-label="Foto. Use as setas do teclado para mover."><canvas width="${LADO}" height="${LADO}"></canvas></div>
    <div class="af-zoom">
      <button type="button" class="botao botao-leve" data-zoom="-1" aria-label="Afastar">−</button>
      <input type="range" min="0" max="100" step="1" aria-label="Aproximar ou afastar">
      <button type="button" class="botao botao-leve" data-zoom="1" aria-label="Aproximar">+</button>
    </div>
    <div class="af-botoes">
      <button type="button" class="botao botao-leve" data-fechar>Cancelar</button>
      <button type="button" class="botao" data-usar>Usar esta foto</button>
    </div>`;
  document.body.append(d);
  return d;
}

const paraBlob = (canvas, tipo) => new Promise((ok) => canvas.toBlob(ok, tipo, 0.88));

export async function ajustarFoto(arquivo, posicao = null) {
  const imagem = await createImageBitmap(arquivo);
  const d = montar();
  const palco = d.querySelector('.af-palco');
  const canvas = d.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const barra = d.querySelector('input');
  const menor = Math.min(imagem.width, imagem.height);

  // Centro do enquadramento em pixels da imagem. Em retrato, começa um pouco acima do meio, onde costuma estar o rosto
  let { x, y, zoom } = posicao || {
    x: imagem.width / 2,
    y: imagem.height > imagem.width ? (imagem.height - menor) * 0.3 + menor / 2 : imagem.height / 2,
    zoom: 1
  };
  const recorte = () => menor / zoom;   // lado do quadrado, em pixels da imagem
  function desenhar() {
    zoom = limitar(zoom, 1, ZOOM_MAX);
    const r = recorte();
    x = limitar(x, r / 2, imagem.width - r / 2);    // nunca sobra borda vazia
    y = limitar(y, r / 2, imagem.height - r / 2);
    ctx.fillStyle = '#fff';                          // imagem com fundo transparente
    ctx.fillRect(0, 0, LADO, LADO);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(imagem, x - r / 2, y - r / 2, r, r, 0, 0, LADO, LADO);
    barra.value = Math.round(100 * Math.log(zoom) / Math.log(ZOOM_MAX));
  }
  const mover = (dx, dy) => { const escala = recorte() / palco.clientWidth; x -= dx * escala; y -= dy * escala; desenhar(); };

  const dedos = new Map();
  const distancia = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const fim = new AbortController();
  const ouvir = (el, tipo, fn, op = {}) => el.addEventListener(tipo, fn, { ...op, signal: fim.signal });

  ouvir(palco, 'pointerdown', (ev) => {
    if (dedos.size === 2) return;
    dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    try { palco.setPointerCapture(ev.pointerId); } catch { /* sem captura, ainda dá para arrastar dentro do quadro */ }
  });
  ouvir(palco, 'pointermove', (ev) => {
    const antes = dedos.get(ev.pointerId);
    if (!antes) return;
    const abertura = dedos.size === 2 ? distancia() : 0;
    dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (abertura) zoom = limitar(zoom * distancia() / abertura, 1, ZOOM_MAX);   // pinça, com dois dedos
    mover((ev.clientX - antes.x) / dedos.size, (ev.clientY - antes.y) / dedos.size);
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => ouvir(palco, t, (ev) => dedos.delete(ev.pointerId)));
  ouvir(palco, 'wheel', (ev) => { ev.preventDefault(); zoom *= Math.exp(-ev.deltaY * 0.0015); desenhar(); }, { passive: false });
  ouvir(palco, 'keydown', (ev) => {
    const passo = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }[ev.key];
    if (passo) { ev.preventDefault(); mover(...passo); }
  });
  ouvir(barra, 'input', () => { zoom = ZOOM_MAX ** (barra.value / 100); desenhar(); });
  d.querySelectorAll('[data-zoom]').forEach((b) => ouvir(b, 'click', () => { zoom *= b.dataset.zoom === '1' ? 1.15 : 1 / 1.15; desenhar(); }));

  desenhar();
  d.showModal();
  palco.focus({ preventScroll: true });
  const usar = await new Promise((ok) => {
    ouvir(d.querySelector('[data-usar]'), 'click', () => { ok(true); d.close(); });
    ouvir(d.querySelector('[data-fechar]'), 'click', () => { ok(false); d.close(); });
    // Esc. O aviso de fechar pode chegar atrasado, com o ajuste já aberto de novo: aí não vale
    ouvir(d, 'close', () => { if (!d.open) ok(false); });
  });
  fim.abort();
  try {
    if (!usar) return null;
    let blob = await paraBlob(canvas, 'image/webp');
    // O Safari não grava webp e devolve png, que passa do limite de 400 KB do banco
    if (blob?.type !== 'image/webp') blob = await paraBlob(canvas, 'image/jpeg');
    if (!blob) throw new Error('Não foi possível preparar a foto.');
    return { blob, posicao: { x, y, zoom } };
  } finally { imagem.close?.(); }
}
