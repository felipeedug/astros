// Menu do site: o MESMO em todas as páginas públicas (index, produto, hoje, inspiracao).
// Para mudar o menu, mude só aqui.
// Três partes: ★ Comunidade (a página inicial; no lugar de Para você, que saiu em 31/12/2026) | o institucional | Entrar (quem já é da comunidade).
//
// Uso: logo depois de <nav ... data-menu-site></nav>, coloque
//   <script src="js/menu-site.js?v=..." data-base="" data-atual="servicos" data-inicial="sim"></script>
//   data-base: '' na raiz, '../' nas subpastas
//   data-atual: nova | sintonia | quem-somos | servicos (fica destacado)
//   data-inicial="sim": só na index.html. Os links viram data-view (o app.js troca a seção sem recarregar),
//   por isso este script roda ANTES do app.js.
(function () {
  const script = document.currentScript;
  const nav = script && script.previousElementSibling;
  if (!nav || !nav.matches('[data-menu-site]')) return;
  const base = script.dataset.base || '';
  const atual = script.dataset.atual || '';
  const naInicial = script.dataset.inicial === 'sim';
  const classe = naInicial ? 'nav-link' : '';

  // [id, texto, destino na index (seção) ou página]
  const institucional = [
    // Hoje e Inspira·Ação saíram do menu (Felipe, 31/12/2026): as duas estão dentro da Nova
    ['nova', 'Nova, o jornal', 'nova.html'],
    ['sintonia', 'Sintonia', 'sintonia/'],
    ['quem-somos', 'Quem somos', '#quem-somos'],
    ['servicos', 'O que oferecemos', '#servicos']
  ];
  const href = (destino) => (destino.startsWith('#') ? (naInicial ? destino : `${base}index.html${destino}`) : base + destino);
  const view = (destino) => (naInicial && destino.startsWith('#') ? ` data-view="${destino.slice(1)}"` : '');
  const marca = (id) => (id === atual ? ' aria-current="page"' : '');
  const a = (id, texto, destino, extra = '') =>
    `<a class="${[classe, extra].filter(Boolean).join(' ')}" href="${href(destino)}"${view(destino)}${marca(id)}>${texto}</a>`;

  // Quem já entrou vê "Minha área" no lugar de "Entrar" (a sessão do login fica guardada no navegador)
  const logado = (() => { try { return Object.keys(localStorage).some((k) => /^sb-.+-auth-token$/.test(k)); } catch { return false; } })();
  nav.innerHTML = [
    a('comunidade', '<span aria-hidden="true">★</span> Comunidade', 'comunidade/', 'menu-para-voce'),
    `<span class="menu-institucional">${institucional.map(([id, texto, destino]) => a(id, texto, destino)).join('')}</span>`,
    a('entrar', logado ? 'Minha área' : 'Entrar', 'minha-area.html', naInicial ? 'nav-link--entrar' : 'menu-site-entrar')
  ].join('');
})();
