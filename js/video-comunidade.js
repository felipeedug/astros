// Vídeos da comunidade nas páginas Hoje e Inspira·Ação (supabase/092):
// • Comentários embaixo de cada vídeo, com a foto de quem autorizou mostrar a foto no site.
// • "Assistiu aqui": quando a pessoa logada assiste a maior parte do vídeo dentro da página,
//   o site registra (vale pontos: valor e teto do mês em pontos_regras). Conta só o tempo em que o vídeo esteve tocando.
//
// Como usar na página: o iframe do YouTube leva "enablejsapi=1" no endereço e o atributo
// data-video="<chave>"; o lugar dos comentários é <div data-comentarios="<chave>"></div>.
// Depois de desenhar (e a cada vez que redesenhar), chame ligarVideos(raiz).
// A chave é "hoje-<coluna>-<dia>", "video-<id>" ou "artigo-<id>" (página das especialistas).
// Opcionais no lugar dos comentários: data-convite (o texto do campo), data-voltar (para onde volta depois de entrar) e data-aberto.

let opcoes = { supabase: null, base: '', voltar: '' };
let logado = null;       // Promise<boolean>
let minhaFoto = null;    // Promise<{ foto_url, foto_publica } | null>
let apiYoutube = null;   // Promise<YT>
const registrados = new Set();

const escapar = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const chaveValida = (k) => /^(hoje|video|artigo)-[a-z0-9-]{2,60}$/.test(k || '');

const css = `
.vc-comentarios { margin-top: .8rem; font-size: .92rem; text-align: left; }
.vc-comentarios > summary { cursor: pointer; font-weight: 700; color: #1E3A5F; list-style: none; display: inline-flex; gap: .4rem; align-items: center; padding: .35rem .8rem; border-radius: 999px; background: #FBF3DC; }
.vc-comentarios > summary::-webkit-details-marker { display: none; }
.vc-lista { display: grid; gap: .6rem; margin: .7rem 0; }
.vc-item { display: flex; gap: .6rem; align-items: flex-start; }
.vc-avatar { flex: none; width: 34px; height: 34px; border-radius: 50%; object-fit: cover; border: 2px solid #F0C75E; display: grid; place-items: center; background: #1E3A5F; color: #F0C75E; font: 700 .85rem 'Playfair Display', serif; }
.vc-item p { margin: 0; line-height: 1.45; }
.vc-topo { font-size: .82rem; color: #4A5562; }
.vc-topo strong { color: #1E3A5F; }
.vc-apagar { border: 0; background: none; color: #8A8F98; font-size: .78rem; cursor: pointer; text-decoration: underline; }
.vc-form { display: grid; gap: .4rem; }
.vc-form textarea { width: 100%; box-sizing: border-box; padding: .55rem .7rem; border: 1px solid rgba(44, 62, 80, .25); border-radius: 10px; font: inherit; resize: vertical; }
.vc-form button { justify-self: start; }
.vc-dica { margin: .4rem 0 0; font-size: .8rem; color: #4A5562; }
.vc-aviso { margin: .3rem 0 0; font-size: .84rem; }
.vc-ponto { position: fixed; left: 50%; bottom: 1.2rem; transform: translateX(-50%); z-index: 50; padding: .6rem 1.1rem; border-radius: 999px; background: #1E3A5F; color: #FAF7F0; font-weight: 700; box-shadow: 0 6px 20px rgba(15, 34, 56, .3); }
.vc-ponto b { color: #F0C75E; }
`;

export function configurarVideos({ supabase, base = '', voltar = '' }) {
  opcoes = { supabase, base, voltar };
  logado = supabase ? supabase.auth.getSession().then(({ data }) => Boolean(data?.session)).catch(() => false) : Promise.resolve(false);
  minhaFoto = logado.then((sim) => (sim ? supabase.rpc('minha_foto').then(({ data }) => data?.[0] || null, () => null) : null));
  const estilo = document.createElement('style');
  estilo.textContent = css;
  document.head.append(estilo);
}

// ---------- Comentários ----------
const avatar = (c) => (c.foto_url
  ? `<img class="vc-avatar" src="${escapar(c.foto_url)}" alt="" loading="lazy">`
  : `<span class="vc-avatar" aria-hidden="true">${escapar((c.autor || '?').charAt(0))}</span>`);

async function carregarComentarios(caixa) {
  const chave = caixa.dataset.comentarios;
  const { data, error } = await opcoes.supabase.rpc('comentarios_com_foto', { p_chave: chave });
  if (error) { caixa.hidden = true; return; } // banco ainda sem o SQL 092
  const lista = data || [];
  caixa.querySelector('.vc-total').textContent = lista.length ? `(${lista.length})` : '';
  caixa.querySelector('.vc-lista').innerHTML = lista.length ? lista.slice().reverse().map((c) => `
    <div class="vc-item">${avatar(c)}<div>
      <p class="vc-topo"><strong>${escapar(c.autor)}</strong> · ${new Date(c.criado_em).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' })}
        ${c.posso_apagar ? `<button type="button" class="vc-apagar" data-vc-apagar="${c.id}">apagar</button>` : ''}</p>
      <p>${escapar(c.texto).replace(/\n/g, '<br>')}</p></div></div>`).join('')
    : '<p class="suave" style="margin:0">Seja a primeira pessoa a comentar ✨</p>';
}

async function montarComentarios(caixa) {
  if (caixa.dataset.vcPronto) return;
  caixa.dataset.vcPronto = '1';
  const chave = caixa.dataset.comentarios;
  if (!chaveValida(chave) || !opcoes.supabase) { caixa.hidden = true; return; }
  const sim = await logado;
  const entrar = `${opcoes.base}entrar.html?voltar=${encodeURIComponent(caixa.dataset.voltar || opcoes.voltar || location.pathname.replace(/^\//, ''))}`;
  caixa.innerHTML = `<details class="vc-comentarios"${'aberto' in caixa.dataset ? ' open' : ''}><summary>💬 Comentários <span class="vc-total"></span></summary>
    <div class="vc-lista"><p class="suave" style="margin:0">Carregando…</p></div>
    ${sim ? `<form class="vc-form"><textarea rows="2" maxlength="1000" placeholder="${escapar(caixa.dataset.convite || 'O que esse vídeo despertou em você? 💛')}" aria-label="Seu comentário" required></textarea>
        <button class="botao botao-pequeno" type="submit">Comentar</button><p class="vc-aviso" role="status" hidden></p><p class="vc-dica" hidden></p></form>`
      : `<a class="botao botao-pequeno" href="${entrar}">Entrar para comentar</a>`}
  </details>`;
  const detalhes = caixa.querySelector('details');
  // Carrega quando a pessoa abre; a contagem aparece quando o vídeo chega na tela
  let carregado = false;
  const carregar = () => { if (!carregado) { carregado = true; carregarComentarios(caixa).catch(() => {}); } };
  detalhes.addEventListener('toggle', () => { if (detalhes.open) carregar(); });
  if ('IntersectionObserver' in window) {
    const olho = new IntersectionObserver((itens) => { if (itens.some((i) => i.isIntersecting)) { olho.disconnect(); carregar(); } });
    olho.observe(caixa);
  } else carregar();

  if (sim) {
    const foto = await minhaFoto;
    const dica = caixa.querySelector('.vc-dica');
    if (!foto?.foto_url || !foto?.foto_publica) {
      dica.innerHTML = `Quer que a sua foto apareça nos seus comentários? Coloque a foto e marque a opção na <a href="${opcoes.base}minha-area.html">Minha área</a>: ela também vale pontos todo mês. ✨`;
      dica.hidden = false;
    }
  }

  caixa.addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const campo = form.querySelector('textarea');
    const aviso = form.querySelector('.vc-aviso');
    const botao = form.querySelector('button');
    botao.disabled = true;
    try {
      const { error } = await opcoes.supabase.rpc('comentar', { p_gravacao: chave, p_texto: campo.value });
      if (error) throw error;
      campo.value = '';
      aviso.hidden = true;
      await carregarComentarios(caixa);
    } catch (erro) {
      aviso.textContent = erro?.message && !/fetch|JWT/i.test(erro.message) ? erro.message : 'Não foi possível comentar agora. Tente de novo.';
      aviso.hidden = false;
    } finally { botao.disabled = false; }
  });
  caixa.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-vc-apagar]');
    if (!b || !confirm('Apagar este comentário?')) return;
    const { error } = await opcoes.supabase.rpc('apagar_comentario', { p_id: b.dataset.vcApagar });
    if (!error) carregarComentarios(caixa);
  });
}

// ---------- Assistiu aqui ----------
function carregarApiYoutube() {
  if (apiYoutube) return apiYoutube;
  apiYoutube = new Promise((ok) => {
    if (window.YT?.Player) return ok(window.YT);
    const antes = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { antes?.(); ok(window.YT); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.append(s);
  });
  return apiYoutube;
}

function avisarPonto(pontos) {
  const el = document.createElement('div');
  el.className = 'vc-ponto';
  el.setAttribute('role', 'status');
  el.innerHTML = `Você assistiu aqui: <b>+${pontos} ${Number(pontos) === 1 ? 'ponto' : 'pontos'}</b> na sua Jornada ✨`;
  document.body.append(el);
  setTimeout(() => el.remove(), 4500);
}

async function registrar(chave) {
  if (registrados.has(chave)) return;
  registrados.add(chave);
  const { data } = await opcoes.supabase.rpc('registrar_video_assistido', { p_video: chave }).catch(() => ({}));
  if (data?.ponto_do_dia) avisarPonto(data.pontos ?? 5);
}

async function acompanharVideo(iframe) {
  if (iframe.dataset.vcVideo) return;
  iframe.dataset.vcVideo = '1';
  const chave = iframe.dataset.video;
  if (!chaveValida(chave) || !(await logado)) return;
  if (!/enablejsapi=1/.test(iframe.src)) return;
  const YT = await carregarApiYoutube();
  let segundos = 0, relogio = null;
  const player = new YT.Player(iframe, {
    events: {
      onStateChange: (ev) => {
        clearInterval(relogio);
        if (ev.data !== YT.PlayerState.PLAYING) return;
        relogio = setInterval(() => {
          segundos += 1;
          const duracao = player.getDuration?.() || 0;
          // A maior parte do vídeo: 70% (ou até 5 segundos do fim, nos bem curtos)
          if (duracao > 0 && segundos >= Math.min(duracao * 0.7, Math.max(duracao - 5, 1))) {
            clearInterval(relogio);
            registrar(chave);
          }
        }, 1000);
      }
    }
  });
}

// Liga os vídeos e os comentários que estão dentro de "raiz" (pode chamar de novo depois de redesenhar)
export function ligarVideos(raiz = document) {
  if (!opcoes.supabase) return;
  raiz.querySelectorAll('[data-comentarios]').forEach((c) => montarComentarios(c));
  raiz.querySelectorAll('iframe[data-video]').forEach((f) => acompanharVideo(f));
}
