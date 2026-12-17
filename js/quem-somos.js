// Quem somos (index.html#quem-somos): monta os participantes a partir do perfil público de cada pessoa
// (supabase/087, editado no Painel → Editar cadastro). Se o banco não responder, fica o que está escrito
// no index.html (a versão de reserva).
import { supabase } from './portal.js';

const escapar = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// *itálico* e [texto](https://link), sobre o texto já protegido
const comMarcas = (t) => escapar(t)
  .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
  .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
const slug = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const ICONE = { 'instagram.com': 'instagram', 'linkedin.com': 'linkedin', 'tiktok.com': 'tiktok' };
const iconeDe = (url) => Object.entries(ICONE).find(([dominio]) => url.includes(dominio))?.[1];
const REDE = { instagram: 'Instagram', linkedin: 'LinkedIn', tiktok: 'TikTok' };

const cartaoTopo = (p) => `<article class="home-participant-card">
  <img src="${escapar(p.foto_url)}" alt="Foto de ${escapar(p.nome)}" loading="lazy">
  <div><h2>${escapar(p.nome)}</h2><p>${escapar(p.selo || p.cargo || '')}</p></div>
</article>`;

function cartao(p) {
  const id = `participant-${slug(p.nome)}-title`;
  const redes = (p.redes || []).filter((r) => /^https:\/\//.test(r?.url || ''));
  return `<article class="participant-card" aria-labelledby="${id}">
  <header class="participant-card-header">
    <img class="participant-photo" src="${escapar(p.foto_url)}" alt="Foto de ${escapar(p.nome)}" loading="lazy">
    <div class="participant-card-heading">
      <h3 id="${id}">${escapar(p.nome)}</h3>
      ${p.cargo ? `<p class="participant-role">${escapar(p.cargo)}</p>` : ''}
      ${p.selo && p.selo !== p.cargo ? `<p class="participant-tag">${escapar(p.selo)}</p>` : ''}
    </div>
  </header>
  <div class="participant-bio">${String(p.sobre || '').split(/\n\s*\n/).filter((x) => x.trim()).map((x) => `<p>${comMarcas(x.trim())}</p>`).join('')}</div>
  ${p.frase ? `<blockquote class="participant-quote">“${escapar(p.frase)}”${p.frase_autor ? `<cite>${escapar(p.frase_autor)}</cite>` : ''}</blockquote>` : ''}
  ${redes.length ? `<nav class="participant-socials" aria-label="Redes sociais de ${escapar(p.nome)}">${redes.map((r) => {
    const icone = iconeDe(r.url);
    return `<a href="${escapar(r.url)}" target="_blank" rel="noopener noreferrer" aria-label="${escapar(icone ? `${REDE[icone]} de ${p.nome}` : r.texto || r.url)}">
      ${icone ? `<svg aria-hidden="true"><use href="#social-${icone}"></use></svg>` : ''}<span>${escapar(r.texto || r.url)}</span></a>`;
  }).join('')}</nav>` : ''}
</article>`;
}

async function montar() {
  const topo = document.querySelector('.about-top-participants');
  const cartoes = document.querySelector('.participant-cards');
  if (!topo || !cartoes || !supabase) return;
  const { data, error } = await supabase.rpc('perfis_do_quem_somos');
  if (error || !data?.length) return; // fica a versão escrita no index.html
  topo.innerHTML = data.map(cartaoTopo).join('');
  cartoes.innerHTML = data.map(cartao).join('');
}
montar().catch(() => {});
