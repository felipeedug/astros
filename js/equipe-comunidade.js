// Página da comunidade, "Quem acompanha você": as mesmas pessoas, fotos e ordem do Quem somos.
// Vem do perfil público (Painel → Editar cadastro, "Aparece no Quem somos"): não editar pessoas na página.
// Embaixo do nome, só o cargo, para saber o que a pessoa faz (ou o selo, para quem não tem cargo). O clique leva para a página da pessoa;
// quem ainda não tem página no ar vai para o cartão dela no Quem somos.
// Se o banco não responder, fica a lista escrita na página (reserva), como no Quem somos.
import { supabase } from './portal.js';

const escapar = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const css = `
.equipe a { display: block; height: 100%; color: inherit; text-decoration: none; }
.equipe a:hover strong, .equipe a:focus-visible strong { text-decoration: underline; text-underline-offset: 4px; }
.equipe a:focus-visible { outline: 3px solid var(--ouro); outline-offset: 6px; border-radius: 12px; }`;

function pessoa(p, paginas) {
  const endereco = paginas.get(p.nome);
  const link = endereco ? `../especialista.html?e=${encodeURIComponent(endereco)}` : `../index.html?pessoa=${encodeURIComponent(p.nome)}#quem-somos`;
  return `<li><a href="${escapar(link)}"><img src="${escapar(p.foto_url)}" alt="" loading="lazy" width="132" height="132"><strong>${escapar(p.nome)}</strong><span>${escapar(p.cargo || p.selo || '')}</span></a></li>`;
}

async function montar() {
  const lista = document.querySelector('#time .equipe');
  if (!lista || !supabase) return;
  const [{ data, error }, noAr] = await Promise.all([
    supabase.rpc('perfis_do_quem_somos'),
    Promise.resolve(supabase.rpc('paginas_das_especialistas')).catch(() => null)
  ]);
  if (error || !data?.length) return;
  const paginas = new Map((noAr?.data || []).map((p) => [p.nome, p.endereco]));
  document.head.append(Object.assign(document.createElement('style'), { textContent: css }));
  lista.innerHTML = data.map((p) => pessoa(p, paginas)).join('');
}
montar().catch(() => {});
