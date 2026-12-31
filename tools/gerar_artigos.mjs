// Faz uma página para cada artigo publicado, com o texto já dentro do HTML, para o Google e as IAs lerem.
// Só entra a leitura "Para todos" (aprovada pela dona), das especialistas com página no ar.
// Do original (Para astrólogos) sai só o cartão do WhatsApp: mara/<nome>/index.html, que abre o artigo na página da dona, e mara/lista.json (id → nome).
// Escreve: o cartão do endereço curto (mara/index.html), artigos/<nome>/index.html, artigos/lista.json (id → nome, para o endereço nunca mudar) e sitemap.xml.
// Usa só o que já é público no site. Roda sozinho de hora em hora: .github/workflows/artigos.yml
//   node tools/gerar_artigos.mjs [pasta de saída]
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { textoFormatado } from '../js/texto-formatado.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../js/supabase-config.js';

const SITE = 'https://entreestrelas.com/';
const RAIZ = process.argv[2] ? `${process.argv[2].replace(/[\\/]$/, '')}/` : new URL('../', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');
const PAGINAS = ['comunidade/', 'nova', 'inspiracao/', 'hoje/', 'sintonia/', 'empresas/', 'mara/'];

const escapar = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const limpo = (t) => t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/^#+ .*$/gm, '').replace(/[*]/g, '').replace(/^- /gm, '').replace(/\s+/g, ' ').trim();
const cortar = (t, n) => (t.length > n ? `${t.slice(0, n).replace(/\s\S*$/, '').replace(/[.,;:!?]+$/, '')}…` : t);
const paraNome = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70).replace(/-[^-]*$/, (f) => (t.length > 70 ? '' : f)) || 'artigo';
const dia = (iso) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'long', year: 'numeric' });

async function rpc(nome, dados = {}) {
  const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${nome}`, { method: 'POST', signal: AbortSignal.timeout(20000),
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(dados) });
  if (!r.ok) throw new Error(`${nome}: resposta ${r.status}`);
  return r.json();
}
const ler = (arquivo) => readFile(RAIZ + arquivo, 'utf8').then((t) => t.replace(/\r\n/g, '\n'), () => null);
let mudou = 0;
async function escrever(arquivo, texto) {
  if (await ler(arquivo) === texto) return;
  await mkdir((RAIZ + arquivo).replace(/\/[^/]*$/, ''), { recursive: true });
  await writeFile(RAIZ + arquivo, texto);
  mudou += 1;
  console.log('escrito:', arquivo);
}

// Se o banco falhar, para aqui e não mexe em nada
const pessoas = await rpc('paginas_das_especialistas');
const textos = new Map(await Promise.all(pessoas.map(async (pessoa) => [pessoa, (await rpc('textos_da_pagina', { p_endereco: pessoa.endereco }) || []).filter((t) => t.publicado_em)])));
const artigos = pessoas.flatMap((pessoa) => textos.get(pessoa)
  .filter((t) => t.texto_dia)
  .map((t) => ({ id: t.id, pessoa, data: t.publicado_em, titulo: t.titulo_dia || t.titulo, texto: t.texto_dia, tema: t.tema, temOriginal: t.texto_dia !== t.texto,
    imagem: t.imagem_dia_url || (t.imagem_no_dia ? t.imagem_url : null) })))
  .sort((a, b) => b.data.localeCompare(a.data) || a.id.localeCompare(b.id));

const lista = JSON.parse(await ler('artigos/lista.json') || '{}');
if (!artigos.length && Object.keys(lista).length) throw new Error('O banco não devolveu nenhum artigo: nada foi mudado.');
// Dá nome a quem ainda não tem, do mais antigo para o mais novo. O nome dado não muda mais, mesmo que o título mude
function darNomes(nomes, itens, ocupados = []) {
  const usados = new Set([...Object.values(nomes), ...ocupados]);
  for (const a of itens) {
    if (nomes[a.id]) continue;
    const base = paraNome(a.titulo);
    let nome = base;
    for (let n = 2; usados.has(nome); n++) nome = `${base}-${n}`;
    usados.add(nome);
    nomes[a.id] = nome;
  }
}
darNomes(lista, [...artigos].reverse());
const urlDe = (a) => `${SITE}artigos/${lista[a.id]}/`;

const cabeca = (titulo, extra) => `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="color-scheme" content="only light">
  <meta name="theme-color" content="#16304D">
  <title>${escapar(titulo)} | Entre Estrelas</title>
  <!-- Feita por tools/gerar_artigos.mjs: não edite aqui. O texto se muda na Biblioteca. -->
${extra}`;

const cartao = (a) => `<a class="n-cartao" data-cor="${escapar(a.pessoa.endereco)}" href="../${lista[a.id]}/">
          <span class="n-foto">${a.imagem ? `<img src="${escapar(a.imagem)}" alt="" loading="lazy">` : ''}</span>
          <span class="n-info"><time class="n-data" datetime="${a.data}">${dia(a.data)}</time><h2>${escapar(a.titulo)}</h2><p>${escapar(cortar(limpo(a.texto), 130))}</p>
            <span class="n-quem"><span>${escapar(a.pessoa.nome)}</span><span>Ler →</span></span></span></a>`;

function pagina(a) {
  const p = a.pessoa, url = urlDe(a), resumo = cortar(limpo(a.texto), 155);
  const daPessoa = p.endereco === 'mara' ? 'mara/' : `especialista.html?e=${encodeURIComponent(p.endereco)}`;
  const imagem = a.imagem || `${SITE}images/compartilhar/hoje-publico.jpg`;
  const outros = artigos.filter((x) => x !== a).slice(0, 3);
  const dados = { '@context': 'https://schema.org', '@type': 'Article', headline: a.titulo, description: resumo, image: [imagem], datePublished: a.data, inLanguage: 'pt-BR',
    mainEntityOfPage: url, author: { '@type': 'Person', name: p.nome, url: SITE + daPessoa }, publisher: { '@type': 'Organization', name: 'Entre Estrelas', url: SITE } };
  return `${cabeca(a.titulo, `  <meta name="description" content="${escapar(resumo)}">
  <meta name="author" content="${escapar(p.nome)}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Entre Estrelas">
  <meta property="og:title" content="${escapar(a.titulo)}">
  <meta property="og:description" content="${escapar(resumo)}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${escapar(imagem)}">
  <meta property="article:published_time" content="${a.data}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="canonical" href="${url}">
  <script type="application/ld+json">${JSON.stringify(dados).replace(/</g, '\\u003c')}</script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=Playfair+Display:wght@700;800&family=Lora:wght@400;500&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../../css/portal.css?v=20261126-presente-enviado">
  <link rel="stylesheet" href="../../css/vitrine.css?v=20261206-menu">
  <link rel="stylesheet" href="../../css/publicacoes.css?v=20261231-leituras">
  <script src="../../js/pixel.js?v=20261125-pixel"></script>
</head>`)}
<body data-cor="${escapar(p.endereco)}">
  <header class="v-topo">
    <div class="v-barra">
      <a href="../../comunidade/" aria-label="Entre Estrelas, início"><img src="../../fonts/Logo%20Estrelas%20Novo%20Horizontal.png" alt="Entre Estrelas"></a>
      <nav class="menu-site" aria-label="Navegação principal" data-menu-site></nav><script src="../../js/menu-site.js?v=20261206-menu" data-base="../../" data-atual="nova"></script>
    </div>
  </header>

  <main class="v-corpo"><div class="n-corpo">
    <div class="n-artigo" data-artigo="${escapar(a.id)}" data-endereco="${escapar(p.endereco)}"><a class="n-voltar" href="../../nova.html">← Voltar para a NOVA</a>${a.temOriginal ? `
      <nav class="n-leituras" aria-label="Como você quer ler"><a href="../../especialista.html?e=${encodeURIComponent(p.endereco)}#texto-${a.id}">Para astrólogos</a><span aria-current="true">Para todos</span></nav>` : ''}
      <article class="n-folha">${a.imagem ? `<img src="${escapar(a.imagem)}" alt="Imagem do artigo ${escapar(a.titulo)}">` : ''}
        <div class="n-texto"><time class="n-data" datetime="${a.data}">${dia(a.data)}</time><h1>${escapar(a.titulo)}</h1>
          ${textoFormatado(a.texto).replace(/<(\/?)h3>/g, '<$1h2>')}
          <div class="n-autoria">${p.foto_url ? `<img src="${escapar(p.foto_url)}" alt="Foto de ${escapar(p.nome)}">` : ''}<div><strong>${escapar(p.nome)}</strong>${p.cargo ? `<small>${escapar(p.cargo)}</small>` : ''}</div>
            <a class="botao botao-pequeno" href="../../${daPessoa}">Conhecer a página</a></div>
          <button class="botao botao-dourado" type="button" data-compartilhar><span role="status">Compartilhar</span></button>
          <div class="n-conversa" hidden><p>O que este artigo despertou em você?</p><div class="n-reacoes" role="group" aria-label="Curtir este artigo"></div><p class="n-dica" role="status" hidden></p>
            <div data-comentarios="artigo-${escapar(a.id)}" data-aberto data-convite="Escreva para ${escapar(p.nome.split(' ')[0])}"></div></div>
        </div></article></div>
    ${outros.length ? `<section class="n-outros"><h2>Leia também</h2><div class="n-grade">
        ${outros.map(cartao).join('\n        ')}</div></section>` : ''}
  </div></main>
  <script type="module" src="../../js/artigo.js?v=20261230-nova"></script>
</body>
</html>
`;
}

for (const a of artigos) await escrever(`artigos/${lista[a.id]}/index.html`, pagina(a));

// Endereço curto (entreestrelas.com/mara): o cartão do WhatsApp mostra o artigo mais novo da pessoa (Felipe, 31/12/2026).
// Só troca as linhas og: do arquivo que já existe. Artigo sem imagem: fica a foto do cartão anterior.
for (const pessoa of pessoas) {
  const novo = artigos.find((a) => a.pessoa === pessoa), arquivo = `${pessoa.endereco}/index.html`;
  const antes = novo && /^[a-z0-9-]+$/.test(pessoa.endereco) && await ler(arquivo);
  if (!antes || !antes.includes('property="og:title"')) continue;
  const trocas = { 'og:title': novo.titulo, 'og:description': cortar(`Artigo de ${pessoa.nome}. ${novo.texto.split(/\n\s*\n/).map(limpo).find((x) => x.length > 60) || ''}`.trim(), 155), ...(novo.imagem && { 'og:image': novo.imagem }) };
  await escrever(arquivo, Object.entries(trocas).reduce((t, [chave, valor]) =>
    t.replace(new RegExp(`(<meta property="${chave}" content=")[^"]*`), (_, inicio) => inicio + escapar(valor)), antes));
}

// Um link para cada artigo original (entreestrelas.com/mara/<nome>/): o cartão do WhatsApp mostra o título e a imagem dele (Felipe, 31/12/2026).
// Só para quem tem endereço curto. Artigo sem imagem: vai a foto da pessoa.
for (const pessoa of pessoas) {
  const { endereco } = pessoa;
  if (!/^[a-z0-9-]+$/.test(endereco) || !await ler(`${endereco}/index.html`)) continue;
  const nomes = JSON.parse(await ler(`${endereco}/lista.json`) || '{}');
  const originais = [...textos.get(pessoa)].sort((a, b) => a.publicado_em.localeCompare(b.publicado_em) || a.id.localeCompare(b.id));
  darNomes(nomes, originais, ['convite']); // mara/convite/ é outra página
  const abrir = (titulo, destino, cartao) => `${cabeca(titulo, `  <meta name="robots" content="noindex">
${cartao}  <script>location.replace(${JSON.stringify(destino)});</script>
  <noscript><meta http-equiv="refresh" content="0; url=${destino}"></noscript>
</head>`)}
<body><p><a href="${destino}">Abrir a página de ${escapar(pessoa.nome)}</a></p></body>
</html>
`;
  for (const t of originais) {
    const resumo = cortar(`Artigo de ${pessoa.nome}. ${t.texto.split(/\n\s*\n/).map(limpo).find((x) => x.length > 60) || ''}`.trim(), 155);
    await escrever(`${endereco}/${nomes[t.id]}/index.html`, abrir(t.titulo, `/especialista.html?e=${endereco}#texto-${t.id}`, `  <meta property="og:type" content="article">
  <meta property="og:site_name" content="Entre Estrelas">
  <meta property="og:title" content="${escapar(t.titulo)}">
  <meta property="og:description" content="${escapar(resumo)}">
  <meta property="og:url" content="${SITE}${endereco}/${nomes[t.id]}/">
  <meta property="og:image" content="${escapar(t.imagem_url || t.imagem_dia_url || pessoa.foto_url || `${SITE}images/compartilhar/hoje-publico.jpg`)}">
`));
  }
  const publicados = new Set(originais.map((t) => t.id));
  for (const [id, nome] of Object.entries(nomes)) if (!publicados.has(id)) await escrever(`${endereco}/${nome}/index.html`, abrir(pessoa.nome, `/especialista.html?e=${endereco}`, ''));
  await escrever(`${endereco}/lista.json`, `${JSON.stringify(nomes, null, 2)}\n`);
}

// Artigo que saiu do ar (apagado, ou a versão voltou para aprovação): o texto sai daqui também, e o link antigo leva para a Nova
const noAr = new Set(artigos.map((a) => a.id));
for (const [id, nome] of Object.entries(lista)) {
  if (!noAr.has(id)) await escrever(`artigos/${nome}/index.html`, `${cabeca('NOVA', `  <meta name="robots" content="noindex">
  <meta http-equiv="refresh" content="0; url=../../nova.html">
</head>`)}
<body><p><a href="../../nova.html">Abrir a NOVA, o nosso jornal</a></p></body>
</html>
`);
}
// A lista guarda também os que saíram: o nome deles não é usado de novo
await escrever('artigos/lista.json', `${JSON.stringify(lista, null, 2)}\n`);
await escrever('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...PAGINAS.map((x) => `  <url><loc>${SITE}${x}</loc></url>`), ...artigos.map((a) => `  <url><loc>${urlDe(a)}</loc><lastmod>${a.data.slice(0, 10)}</lastmod></url>`)].join('\n')}
</urlset>
`);
console.log(`${artigos.length} artigos no ar, ${mudou} arquivos mudaram`);
