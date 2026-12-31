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
const participantesProntos = montar().catch(() => {});

// "Nossas especialistas": cartões que levam para a página de cada uma (supabase/104).
// Só aparece quando houver alguma página no ar.
const cssEspecialistas = `
.especialistas-cartoes { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr)); gap:16px; }
.especialista-cartao { display:grid; justify-items:center; align-content:start; gap:6px; padding:22px 16px; border:1px solid #E0DDD8; border-radius:14px; background:#FFFDFB; text-align:center; text-decoration:none; }
.especialista-cartao:hover,.especialista-cartao:focus-visible { border-color:#C9A227; box-shadow:0 8px 24px rgba(26,31,46,.09); }
.especialista-cartao img { width:104px; height:104px; margin-bottom:6px; border-radius:50%; object-fit:cover; border:3px solid #F0C75E; }
.especialista-cartao h3 { margin:0; color:#1E3A5F; font:700 19px/1.3 var(--fonte-titulo); }
.especialista-cartao p { margin:0; color:#5A6270; font:500 13px/1.5 var(--fonte-corpo); }
.especialista-cartao span { margin-top:6px; color:#1E3A5F; font:700 13px/1.4 var(--fonte-corpo); }`;

async function montarEspecialistas() {
  const participantes = document.querySelector('.participants-section');
  if (!participantes || !supabase) return;
  const { data: todas, error } = await supabase.rpc('paginas_das_especialistas');
  const data = (todas || []).filter((p) => !['ju', 'maria-de-fatima'].includes(p.endereco)); // colunistas da NOVA, não são especialistas
  if (error || !data?.length) return;
  document.head.append(Object.assign(document.createElement('style'), { textContent: cssEspecialistas }));
  participantes.insertAdjacentHTML('beforebegin', `<section class="participants-section" aria-labelledby="especialistas-titulo">
    <h2 class="editorial-section-title" id="especialistas-titulo">Nossas especialistas</h2>
    <p class="participants-intro">Cada uma tem a sua página, com o seu trabalho e o seu jeito de olhar.</p>
    <div class="especialistas-cartoes">${data.map((p) => `<a class="especialista-cartao" href="especialista.html?e=${encodeURIComponent(p.endereco)}">
      <img src="${escapar(p.foto_url)}" alt="" loading="lazy"><h3>${escapar(p.nome)}</h3>${p.cargo ? `<p>${escapar(p.cargo)}</p>` : ''}<span>Ver a página →</span></a>`).join('')}</div>
  </section>`);
}
const especialistasProntas = montarEspecialistas().catch(() => {});

// ?pessoa=Nome#quem-somos (vem da página da comunidade): vai direto ao cartão da pessoa
Promise.all([participantesProntos, especialistasProntas]).then(() => {
  const nome = new URLSearchParams(location.search).get('pessoa');
  const titulo = nome && location.hash === '#quem-somos' && document.getElementById(`participant-${slug(nome)}-title`);
  if (!titulo) return;
  const cartaoDela = titulo.closest('article');
  cartaoDela.style.scrollMarginTop = '110px';
  cartaoDela.scrollIntoView({ block: 'start' });
});
