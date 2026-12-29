// Vídeos na Minha área, lado a lado, na ordem do nome Inspira·Ação (Inspira à esquerda, Ação à direita):
// - "Ação do dia": o vídeo de Ação mais recente, de hoje ou de até 5 dias atrás
//   (quem entra no fim de semana ou num feriado ainda vê a última ação);
// - "Inspira": o último vídeo do Inspira publicado, de qualquer data (nunca uma data futura).
// Os anteriores continuam no Inspira·Ação (inspiracao/).
// Qualquer colunista pode gravar as duas: quem diz o que é cada vídeo é o js/inspira-acao.js
import { MODELOS, grupoDoVideo } from './inspira-acao.js?v=20261229-cores';
const ordemAcao = (v) => (MODELOS.acao.includes(v.modelo) ? MODELOS.acao.indexOf(v.modelo) : 9); // sem modelo, por último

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
    .filter((v) => grupoDoVideo(v) === 'acao' && /^\d{4}-\d{2}-\d{2}$/.test(v.dia || '')
      && diasEntre(v.dia, hoje) >= 0 && diasEntre(v.dia, hoje) <= DIAS_NA_MINHA_AREA
      && (idYoutube(v.youtube) || linkSeguro(v.instagram) || linkSeguro(v.tiktok)))
    .sort((a, b) => b.dia.localeCompare(a.dia) || ordemAcao(a) - ordemAcao(b))[0] || null;
}

// O último Inspira publicado, com data de hoje ou anterior
export function escolherInspira(videos, hoje = hojeEmBrasilia()) {
  return (videos || [])
    .filter((v) => grupoDoVideo(v) === 'inspira' && /^\d{4}-\d{2}-\d{2}$/.test(v.dia || '') && diasEntre(v.dia, hoje) >= 0
      && (idYoutube(v.youtube) || linkSeguro(v.instagram) || linkSeguro(v.tiktok)))
    .sort((a, b) => b.dia.localeCompare(a.dia))[0] || null;
}

const dataCurta = (dia) => new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });

function painel(v, hoje, { rotulo, padrao, prefixo, sub, aba }) {
  const deitado = videoDeitado(v.youtube);
  const yt = idYoutube(v.youtube);
  const [rede, link] = yt ? ['YouTube', deitado ? `https://www.youtube.com/watch?v=${yt}` : `https://www.youtube.com/shorts/${yt}`]
    : linkSeguro(v.instagram) ? ['Instagram', v.instagram] : ['TikTok', v.tiktok];
  // Sem a data no fim, sem o nome da série e sem repetir o rótulo, que já aparece em cima
  const semRotulo = String(v.titulo || '').replace(/ · .*$/, '').replace(/\s*\|\s*inspira.*$/i, '').replace(prefixo, '').trim();
  const titulo = !semRotulo || prefixo.test(`${semRotulo}:`) ? padrao : semRotulo.charAt(0).toUpperCase() + semRotulo.slice(1);
  return { yt, titulo, html: `
    <div class="video-painel${deitado ? ' video-painel--deitado' : ''}">
      ${yt ? `<button type="button" class="acao-dia-video" aria-label="Assistir: ${escapar(titulo)}">
          <img src="https://i.ytimg.com/vi/${yt}/${deitado ? 'mqdefault' : 'hqdefault'}.jpg" alt=""><span aria-hidden="true">▶</span></button>`
        : `<a class="acao-dia-video" href="${escapar(link)}" target="_blank" rel="noopener noreferrer" aria-label="Assistir no ${rede}"><span aria-hidden="true">▶</span></a>`}
      <div class="acao-dia-texto">
        <p class="acao-dia-rotulo">${rotulo}${v.dia === hoje ? '' : ` · ${dataCurta(v.dia)}`}</p>
        <h2>${escapar(titulo)}</h2>
        <p>${sub}</p>
        <p class="acao-dia-links">
          <a class="botao botao-dourado botao-pequeno" href="${escapar(link)}" target="_blank" rel="noopener noreferrer">Assistir no ${rede}</a>
          <a href="inspiracao/?aba=${aba}">Ver os anteriores no Inspira·Ação</a>
        </p>
      </div>
    </div>` };
}

export function mostrarAcaoDoDia(cartao, videos, hoje = hojeEmBrasilia()) {
  const acao = escolherAcao(videos, hoje);
  const inspira = escolherInspira(videos, hoje);
  const paineis = [
    inspira && painel(inspira, hoje, { rotulo: '✨ Inspira', padrao: 'Um convite para você', prefixo: /^inspira\s*:\s*/i, sub: inspira.autor ? `Com ${escapar(inspira.autor)}, um convite para olhar para dentro.` : 'Um convite para olhar para dentro.', aba: 'inspira' }),
    acao && painel(acao, hoje, { rotulo: '✅ Ação do dia', padrao: 'O recado de hoje', prefixo: /^ação do dia\s*:\s*/i, sub: acao.autor ? `Com ${escapar(acao.autor)}, para você não ficar de fora.` : 'Para você não ficar de fora.', aba: 'acao' })
  ].filter(Boolean);
  cartao.hidden = !paineis.length;
  cartao.classList.toggle('acao-dia--dois', paineis.length > 1);
  cartao.setAttribute('aria-label', paineis.length > 1 ? 'Ação do dia e Inspira' : acao ? 'Ação do dia' : 'Inspira');
  cartao.innerHTML = paineis.map((p) => p.html).join('');
  // O vídeo só carrega quando a pessoa clica: a página continua leve
  cartao.querySelectorAll('.video-painel').forEach((el, i) => {
    const { yt, titulo } = paineis[i];
    el.querySelector('button.acao-dia-video')?.addEventListener('click', (e) => {
      const quadro = document.createElement('div');
      quadro.className = 'acao-dia-video';
      quadro.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0&playsinline=1" title="${escapar(titulo)}" allow="autoplay; encrypted-media; picture-in-picture; web-share" allowfullscreen></iframe>`;
      e.currentTarget.replaceWith(quadro);
      el.classList.add('video-painel--tocando'); // o painel abre grande para assistir
    });
  });
}
