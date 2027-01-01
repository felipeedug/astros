// Menu de quem entrou: o MESMO em todas as páginas internas. Para mudar o menu, mude só aqui.
//   Site · Equipe ▾ · Minha área · Sair      (sem login: Site · Entrar)
// O "Equipe ▾" só aparece para quem é da equipe e mostra só os grupos que a pessoa pode usar.
// Página pública usa o outro menu, js/menu-site.js. Nenhuma página escreve menu próprio.
// Uso, no topo:   <nav data-menu-membro aria-label="Navegação"></nav>
//      no fim:    <script type="module" src="js/menu-equipe.js?v=..."></script>   (em subpasta, ../js/)
// Nas ferramentas de mapa (index.html?acesso-mapas=1), o "Equipe ▾" entra dentro do menu do site.

const css = `
nav[data-menu-membro] { position: relative; display: flex; flex-wrap: wrap; justify-content: flex-end; align-items: center; gap: .4rem 1.2rem; min-height: 1.6rem; margin: 0; font: 500 .9rem/1.5 Montserrat, sans-serif; }
nav[data-menu-membro] > a, nav[data-menu-membro] summary { color: #F5F1EA; opacity: 1; font: inherit; text-decoration: none; white-space: nowrap; }
nav[data-menu-membro] > a:hover, nav[data-menu-membro] > a[aria-current="page"], nav[data-menu-membro] summary:hover { color: #F0C75E; }
nav[data-menu-site]:has(.menu-equipe) { position: relative; }
nav[data-menu-site] .menu-equipe summary { padding: 8px 10px; color: #F5F1EA; font: 700 .8rem/1.5 Montserrat, sans-serif; white-space: nowrap; }
nav[data-menu-site] .menu-equipe summary:hover { color: #F0C75E; }
.menu-equipe summary { cursor: pointer; list-style: none; }
.menu-equipe summary::-webkit-details-marker { display: none; }
.menu-equipe-painel { position: absolute; right: 0; top: calc(100% + .6rem); z-index: 60; width: min(320px, 90vw); max-height: calc(100vh - 110px); overflow-y: auto; box-sizing: border-box; padding: 1rem; border-radius: 14px;
  background: #FFFDF8; box-shadow: 0 14px 40px rgba(13,27,42,.25); text-align: left; }
.menu-equipe-painel > div { break-inside: avoid; margin-bottom: 1rem; }
.menu-equipe-painel h3 { margin: 0 0 .4rem; font: 700 .78rem Montserrat, sans-serif; letter-spacing: .08em; text-transform: uppercase; color: #8A7A55; }
.menu-equipe-painel ul { list-style: none; margin: 0; padding: 0; border-top: 1px solid rgba(44,62,80,.18); }
.menu-equipe-painel li a { display: block; padding: .5rem .2rem; border-bottom: 1px solid rgba(44,62,80,.18); color: #1E3A5F !important; font: 600 .9rem/1.4 Montserrat, sans-serif; text-decoration: none; }
.menu-equipe-painel li a:hover, .menu-equipe-painel li a[aria-current="page"] { color: #8F6A12 !important; }
@media (min-width: 760px) { .menu-equipe-painel { width: 600px; columns: 2; column-gap: 1.6rem; } }
@media (max-width: 480px) { nav[data-menu-membro] { gap: .4rem .85rem; font-size: .84rem; } }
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
    cliente?.papel === 'admin' && ['⚙️ Administração', [['admin.html', 'Painel'], ['metas.html', 'Metas das parceiras']]],
    cliente?.parceiro && ['🤝 Indicações', [['parceria.html', 'Minhas indicações e repasses']]],
    vePlanejamento && ['🧭 Planejamento', [['planejamento.html', 'Aonde vamos e com o quê']]],
    atendeAcompanhamento && ['🗓️ Acompanhamento', [['agenda-especialista.html', 'Minha agenda de acompanhamento']]],
    temPagina && ['✨ Especialista', [['minha-pagina.html', 'Minha página']]],
    (veMapas || veConteudo || atendeAcompanhamento || temPagina) && ['📣 Novidades', [['novidades-equipe.html', 'O que mudou para a equipe']]],
    (veConteudo || temBiblioteca) && ['🎬 Conteúdo', [...(temBiblioteca ? [['biblioteca.html', 'Biblioteca da Mara']] : []), ...(veConteudo ? [['gravacoes.html', 'Vídeos e textos'], ['filtros.html', 'Textos dos filtros'], ['posts.html', 'Artigo em posts'], ...(cliente?.papel === 'admin' ? [['colunas.html', 'Publicar nas colunas']] : [])] : [])]]
  ].filter(Boolean)
    .map(([titulo, itens]) => [titulo, itens.sort((x, y) => x[1].localeCompare(y[1], 'pt-BR'))])
    .sort((x, y) => x[0].replace(/^\S+\s/, '').localeCompare(y[0].replace(/^\S+\s/, ''), 'pt-BR'));
}

const portal = import('./portal.js?v=20261130-foto');

// Os grupos de quem está logado (uma busca só, também para o cartão "Área da equipe" da Minha área)
let busca;
export function meusGrupos() {
  return busca ??= (async () => {
    const { meuCadastro, sessaoAtual, supabase } = await portal;
    if (!(await sessaoAtual().catch(() => null))) return [];
    const pode = (funcao) => Promise.resolve(supabase.rpc(funcao)).then((r) => r.data === true).catch(() => false);
    const [cliente, biblioteca, especialista, pagina, planejamento] = await Promise.all([
      meuCadastro().catch(() => null), pode('tenho_biblioteca'), pode('sou_especialista'), pode('tenho_pagina'), pode('vejo_planejamento')]);
    return gruposDaEquipe(cliente, biblioteca, especialista, pagina, planejamento);
  })();
}

const raiz = new URL('../', import.meta.url);
const link = (href) => { const u = new URL(href, raiz); return u.pathname + u.search + u.hash; };
const pagina = (caminho) => caminho.replace(/\.html$/, '').replace(/\/index$/, '/');
const aqui = (href) => {
  const u = new URL(href, raiz);
  return pagina(u.pathname) === pagina(location.pathname) && (!u.search || (u.search === location.search && u.hash === location.hash));
};
const a = (href, nome) => `<a href="${link(href)}"${aqui(href) ? ' aria-current="page"' : ''}>${nome}</a>`;

async function montar() {
  const nav = document.querySelector('nav[data-menu-membro]');
  // Nas ferramentas de mapa, a página é a do site: só entra o "Equipe ▾"
  const doSite = !nav && new URLSearchParams(location.search).has('acesso-mapas') && document.querySelector('nav[data-menu-site]');
  if (!nav && !doSite) return;
  document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
  // A sessão fica guardada no navegador: o menu aparece na hora, sem esperar a internet
  let logado = false;
  try { logado = Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k)); } catch { /* sem acesso: mostra Entrar */ }
  if (nav) {
    nav.innerHTML = a('index.html', 'Site') + (logado ? `${a('minha-area.html', 'Minha área')}<a href="#" data-sair>Sair</a>` : a('minha-area.html', 'Entrar'));
    nav.querySelector('[data-sair]')?.addEventListener('click', async (e) => {
      e.preventDefault();
      await (await portal).sair();
      location.replace(link('index.html'));
    });
  }
  const grupos = await meusGrupos();
  if (!grupos.length) return;
  const menu = document.createElement('details');
  menu.className = 'menu-equipe';
  menu.id = 'menu-equipe';
  menu.innerHTML = `<summary>Equipe ▾</summary><div class="menu-equipe-painel">${grupos.map(([titulo, itens]) =>
    `<div><h3>${titulo}</h3><ul>${itens.map(([href, nome]) => `<li>${a(href, nome)}</li>`).join('')}</ul></div>`).join('')}</div>`;
  (nav || doSite).insertBefore(menu, (nav || doSite).querySelector(':scope > a[href*="minha-area"]'));
  document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
  // De uma ferramenta para outra, na mesma página, só muda o fim do endereço: recarrega para abrir a certa
  menu.addEventListener('click', (e) => {
    const alvo = e.target.closest('a');
    if (alvo && alvo.hash && alvo.pathname === location.pathname && alvo.search === location.search) { e.preventDefault(); location.hash = alvo.hash; location.reload(); }
  });
}
montar();
