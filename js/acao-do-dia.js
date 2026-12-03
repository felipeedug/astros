// "Ação do dia" na Minha área: o vídeo de Ação mais recente, de hoje ou de até 5 dias atrás
// (quem entra no fim de semana ou num feriado ainda vê a última ação). Quando sai daqui, continua no Inspira·Ação (inspiracao/).
const MODELOS_ACAO = ['bom-dia', 'semana']; // os mesmos da aba Ação em inspiracao/index.html

const escapar = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const idYoutube = (v) => (v ? (v.match(/(?:shorts\/|v=|youtu\.be\/|embed\/)([\w-]{11})/)?.[1] || (/^[\w-]{11}$/.test(v) ? v : '')) : '');
// Link de Shorts é vídeo em pé; os outros links do YouTube (youtu.be, watch?v=) são vídeos deitados
export const videoDeitado = (u) => Boolean(idYoutube(u)) && !/shorts\//i.test(u) && !/^[\w-]{11}$/.test(u);
const linkSeguro = (u) => (/^https?:\/\//i.test(u || '') ? u : '');

export const hojeEmBrasilia = (agora = new Date()) => new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit'
}).format(agora);

export const DIAS_NA_MINHA_AREA = 5;
// Dias entre duas datas "AAAA-MM-DD" (sem fuso: as duas são datas de Brasília)
const diasEntre = (de, ate) => Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / 86400000);

// A Ação mais recente com data de hoje ou de até DIAS_NA_MINHA_AREA dias atrás (nunca uma data futura).
// No mesmo dia, o "Bom dia" vem antes do "Semana".
export function escolherAcao(videos, hoje = hojeEmBrasilia()) {
  return (videos || [])
    .filter((v) => MODELOS_ACAO.includes(v.modelo) && /^\d{4}-\d{2}-\d{2}$/.test(v.dia || '')
      && diasEntre(v.dia, hoje) >= 0 && diasEntre(v.dia, hoje) <= DIAS_NA_MINHA_AREA
      && (idYoutube(v.youtube) || linkSeguro(v.instagram) || linkSeguro(v.tiktok)))
    .sort((a, b) => b.dia.localeCompare(a.dia) || MODELOS_ACAO.indexOf(a.modelo) - MODELOS_ACAO.indexOf(b.modelo))[0] || null;
}

export function mostrarAcaoDoDia(cartao, videos, hoje = hojeEmBrasilia()) {
  const v = escolherAcao(videos, hoje);
  cartao.hidden = !v;
  const deitado = Boolean(v) && videoDeitado(v.youtube);
  cartao.classList.toggle('acao-dia--deitado', deitado);
  if (!v) { cartao.innerHTML = ''; return; }
  const yt = idYoutube(v.youtube);
  const [rede, link] = yt ? ['YouTube', deitado ? `https://www.youtube.com/watch?v=${yt}` : `https://www.youtube.com/shorts/${yt}`]
    : linkSeguro(v.instagram) ? ['Instagram', v.instagram] : ['TikTok', v.tiktok];
  // Sem a data no fim e sem repetir "Ação do dia:", que já aparece em cima
  const semRotulo = String(v.titulo || '').replace(/ · .*$/, '').replace(/^ação do dia\s*:\s*/i, '');
  const titulo = /^ação do dia$/i.test(semRotulo.trim()) ? 'O recado de hoje' : semRotulo.charAt(0).toUpperCase() + semRotulo.slice(1);
  cartao.innerHTML = `
    ${yt ? `<button type="button" class="acao-dia-video" aria-label="Assistir: ${escapar(titulo)}">
        <img src="https://i.ytimg.com/vi/${yt}/${deitado ? 'mqdefault' : 'hqdefault'}.jpg" alt=""><span aria-hidden="true">▶</span></button>`
      : `<a class="acao-dia-video" href="${escapar(link)}" target="_blank" rel="noopener noreferrer" aria-label="Assistir no ${rede}"><span aria-hidden="true">▶</span></a>`}
    <div class="acao-dia-texto">
      <p class="acao-dia-rotulo">✅ Ação do dia${v.dia === hoje ? '' : ` · ${new Date(`${v.dia}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })}`}</p>
      <h2>${escapar(titulo)}</h2>
      <p>Com o Felipe, para você não ficar de fora.</p>
      <p class="acao-dia-links">
        <a class="botao botao-dourado botao-pequeno" href="${escapar(link)}" target="_blank" rel="noopener noreferrer">Assistir no ${rede}</a>
        <a href="inspiracao/?aba=acao">Ver os anteriores no Inspira·Ação</a>
      </p>
    </div>`;
  // O vídeo só carrega quando a pessoa clica: a página continua leve
  cartao.querySelector('button.acao-dia-video')?.addEventListener('click', (e) => {
    const quadro = document.createElement('div');
    quadro.className = 'acao-dia-video';
    quadro.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&playsinline=1" title="${escapar(titulo)}" allow="autoplay; encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe>`;
    e.currentTarget.replaceWith(quadro);
  });
}
