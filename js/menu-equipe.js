// Menu do topo para as telas da equipe: Site · Equipe ▾ · Minha área.
// O "Equipe ▾" só aparece para quem é da equipe e mostra só os grupos que a pessoa pode usar:
// Mapas e Ferramentas (administração e astrólogas), Conteúdo (administração e parceiras) e Novidades (toda a equipe e as especialistas).
// Uso: <script type="module" src="js/menu-equipe.js"></script> numa página com <header class="portal-topo"><nav>…</nav>.
import { meuCadastro, sessaoAtual, supabase } from './portal.js?v=20261130-filtros';

const css = `
.menu-equipe { position: relative; }
.menu-equipe summary { cursor: pointer; list-style: none; }
.menu-equipe summary::-webkit-details-marker { display: none; }
.menu-equipe-painel { position: absolute; right: 0; top: calc(100% + .6rem); z-index: 50; width: min(320px, 86vw); padding: 1rem; border-radius: 14px;
  background: #FFFDF8; box-shadow: 0 14px 40px rgba(13,27,42,.25); display: grid; gap: 1rem; }
.menu-equipe-painel h3 { margin: 0 0 .4rem; font: 700 .78rem Montserrat, sans-serif; letter-spacing: .08em; text-transform: uppercase; color: #8A7A55; }
.menu-equipe-painel ul { list-style: none; margin: 0; padding: 0; border-top: 1px solid rgba(44,62,80,.18); }
.menu-equipe-painel li a { display: block; padding: .5rem .2rem; border-bottom: 1px solid rgba(44,62,80,.18); color: #1E3A5F !important; font-weight: 600; text-decoration: none; }
.menu-equipe-painel li a:hover { color: #B8902A !important; }
.menu-equipe-painel li a[aria-current="page"] { color: #B8902A !important; }
`;

// temBiblioteca: só Felipe e Mara (lista no banco, supabase/057). O link é um atalho: quem protege é o banco.
// atendeAcompanhamento: quem tem a marcação "atende acompanhamento" (supabase/085), ligada só pela administração.
// vePlanejamento: administração, sócios do Entre Estrelas e parceiras (supabase/118).
// temPagina: quem tem página própria de especialista (supabase/104), também ligada só pela administração.
export function gruposDaEquipe(cliente, temBiblioteca = false, atendeAcompanhamento = false, temPagina = false, vePlanejamento = false) {
  const veMapas = ['admin', 'astrologa'].includes(cliente?.papel);
  const veConteudo = cliente?.papel === 'admin' || Boolean(cliente?.parceiro);
  return [
    veMapas && ['🗺️ Mapas', [['index.html?acesso-mapas=1#mapa', 'Gerar Mapa da Vida'], ['index.html?acesso-mapas=1&modo=ano#mapa', 'Mapa do Ano'], ['sinastria.html', 'Sinastria · comparar mapas']]],
    veMapas && ['🧭 Ferramentas', [['index.html?acesso-mapas=1#efemerides', 'Caminhar dos Planetas'], ['index.html?acesso-mapas=1#lua', 'Janelas de Pausa']]],
    cliente?.papel === 'admin' && ['💬 Vendas', [['contatos.html', 'Contatos do dia']]],
    vePlanejamento && ['🧭 Planejamento', [['planejamento.html', 'Aonde vamos e com o quê']]],
    atendeAcompanhamento && ['🗓️ Acompanhamento', [['agenda-especialista.html', 'Minha agenda de acompanhamento']]],
    temPagina && ['✨ Especialista', [['minha-pagina.html', 'Minha página']]],
    (veMapas || veConteudo || atendeAcompanhamento || temPagina) && ['📣 Novidades', [['novidades-equipe.html', 'O que mudou para a equipe']]],
    (veConteudo || temBiblioteca) && ['🎬 Conteúdo', [...(temBiblioteca ? [['biblioteca.html', 'Biblioteca da Mara']] : []), ...(veConteudo ? [['gravacoes.html', 'Vídeos e textos'], ['filtros.html', 'Textos dos filtros'], ['posts.html', 'Artigo em posts'], ...(cliente?.papel === 'admin' ? [['colunas.html', 'Publicar nas colunas']] : [])] : [])]]
  ].filter(Boolean)
    .map(([titulo, itens]) => [titulo, itens.sort((x, y) => x[1].localeCompare(y[1], 'pt-BR'))])
    .sort((x, y) => x[0].replace(/^\S+\s/, '').localeCompare(y[0].replace(/^\S+\s/, ''), 'pt-BR'));
}

async function montar() {
  const nav = document.querySelector('.portal-topo nav');
  if (!nav || document.querySelector('#menu-equipe')) return;
  // "Site" sempre no começo
  if (![...nav.querySelectorAll('a')].some((a) => /^(index\.html|\.\/|\/)$/.test(a.getAttribute('href') || '') && a.textContent.trim() === 'Site')) {
    nav.insertAdjacentHTML('afterbegin', '<a href="index.html">Site</a>');
  }
  if (!(await sessaoAtual().catch(() => null))) return;
  const [cliente, acesso, especialista, pagina, planejamento] = await Promise.all([
    meuCadastro().catch(() => null),
    Promise.resolve(supabase.rpc('tenho_biblioteca')).catch(() => null),
    Promise.resolve(supabase.rpc('sou_especialista')).catch(() => null),
    Promise.resolve(supabase.rpc('tenho_pagina')).catch(() => null),
    Promise.resolve(supabase.rpc('vejo_planejamento')).catch(() => null)
  ]);
  const grupos = gruposDaEquipe(cliente, acesso?.data === true, especialista?.data === true, pagina?.data === true, planejamento?.data === true);
  if (!grupos.length) return;
  const estilo = document.createElement('style');
  estilo.textContent = css;
  document.head.append(estilo);
  const aqui = location.pathname.split('/').pop() || 'index.html';
  const menu = document.createElement('details');
  menu.className = 'menu-equipe';
  menu.id = 'menu-equipe';
  menu.innerHTML = `<summary>Equipe ▾</summary><div class="menu-equipe-painel">${grupos.map(([titulo, itens]) => `<div><h3>${titulo}</h3><ul>${itens.map(([href, nome]) =>
    `<li><a href="${href}"${href.split('?')[0] === aqui ? ' aria-current="page"' : ''}>${nome}</a></li>`).join('')}</ul></div>`).join('')}</div>`;
  const minhaArea = [...nav.querySelectorAll('a')].find((a) => (a.getAttribute('href') || '').startsWith('minha-area'));
  nav.insertBefore(menu, minhaArea || null);
  document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
}
montar();
