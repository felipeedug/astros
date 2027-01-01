// "O que oferecemos" (index.html#servicos): o que já está disponível e o calendário
// do que vem pela frente, com votação aberta para priorizar (contagem pública).
// Os dados vêm da tabela produtos (a mesma de "O que vem pela frente" na Minha área).
import {
  configurado, sessaoAtual, meuCadastro, produtosAVenda, contagemVotos, meusVotos, votar, tirarVoto,
  escapar, formatarPreco, iconeProduto, imagemProduto, supabase
} from './portal.js';
// Funções novas do portal.js vêm por aqui: se o navegador ainda tiver a cópia antiga
// do portal.js guardada (até 10 min), a página não quebra, só espera a próxima visita.
import * as portal from './portal.js';

// Nomes das categorias no site (troque aqui se quiser outros nomes)
const CATEGORIAS = { produto: 'Análises', vivencia: 'Vivências', live: 'Vivências', aula: 'Vivências', formacao: 'Para profissionais', ferramenta: 'Comece agora', acompanhamento: 'Acompanhamento' };
const categoria = (p) => CATEGORIAS[p.tipo] || 'Análises';

const raiz = document.querySelector('[data-oferecemos]');
const jornadas = [...document.querySelectorAll('[data-jornada]')]; // linhas do tempo (Início e Membro Fundador)
let itens = [];      // a jornada: análises e vivências
let formacoes = [];  // para profissionais: formações e o software
let gratuitos = [];  // para começar: análises e ferramentas abertas
let acompanhamentos = []; // horas de acompanhamento (para ir além, na Constelação)
// Abre mostrando as trilhas lado a lado (aba vazia); a pessoa escolhe uma e vê os detalhes.
// Link direto para uma trilha: ?aba=gratuitos | comunidade | vivencias | avulsos | profissionais#servicos
let aba = new URLSearchParams(location.search).get('aba') || '';
// Quem veio da página da comunidade (&de=comunidade) ganha um caminho de volta, no ponto em que estava
const VOLTAR_COMUNIDADE = (() => {
  if (new URLSearchParams(location.search).get('de') !== 'comunidade') return '';
  let destino = 'comunidade/';
  try {
    const veio = new URL(document.referrer);
    if (veio.origin === location.origin && veio.pathname.includes('/comunidade/')) destino = veio.pathname;
  } catch { /* sem referência: usa o endereço padrão */ }
  return `<p style="margin:0 0 6px"><a class="trilhas-voltar" style="display:inline-block;padding:12px 0" href="${escapar(destino)}#trilhas">← Voltar para a comunidade</a></p>`;
})();
// Na Constelação: tudo, só análises ou só vivências (link direto: ?aba=comunidade&filtro=vivencias#servicos)
let filtro = ['analises', 'vivencias'].includes(new URLSearchParams(location.search).get('filtro')) ? new URLSearchParams(location.search).get('filtro') : 'tudo';
const passaFiltro = (p) => filtro === 'tudo' || (filtro === 'vivencias' ? categoria(p) === 'Vivências' : categoria(p) === 'Análises');
let votos = {};
let meus = new Set();
let cliente = null;
let ordem = 'data';

// Todo item tem a sua página "Conhecer" (produto.html?p=slug), com o texto da coluna pagina
const paginaDe = (p) => `produto.html?p=${encodeURIComponent(p.slug)}`;
// Data marcada = já está à venda (tem preço) ou a data está próxima: é hora de participar, não de votar
const dataMarcada = (p) => Boolean(p.preco_centavos)
  || Boolean(p.previsao && (new Date(`${p.previsao}T00:00:00`) - new Date()) / 864e5 < 45);
const entrarPara = (destino) => `entrar.html?voltar=${encodeURIComponent(destino)}`;
// Ilustração da oferta (ou nada, quando ainda não houver)
// Versão leve da ilustração (320 px, images/ofertas/mini/), para listas e cards
const miniaturaProduto = (slug) => imagemProduto(slug).replace('/ofertas/', '/ofertas/mini/').replace(/\.webp$/, '.jpg');
// Com ilustração, o nome já está na imagem: o título fica só para leitores de tela e buscadores
const titulo = (p) => `<h3${imagemProduto(p.slug) ? ' class="visualmente-oculto"' : ''}>${escapar(p.nome)}</h3>`;
const figura = (p) => (imagemProduto(p.slug)
  ? `<img class="oferta-imagem" src="${miniaturaProduto(p.slug)}" alt="" decoding="async" onerror="this.closest('article')?.querySelector('h3')?.classList.remove('visualmente-oculto');this.remove()">` : '');

function quando(p) {
  if (!p.previsao) return 'Em breve';
  const data = new Date(`${p.previsao}T00:00:00`);
  const dias = (data - new Date()) / 864e5;
  // Perto: dia e mês. Longe: só o mês (a data exata ainda pode mudar).
  const texto = dias < 45
    ? data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })
    : data.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// Membros Fundadores testam antes de abrir para todos
const antesFundadores = (p) => (p.previsao_fundadores
  ? `<small class="oferta-fundadores">⭐ Membros Fundadores: ${escapar(quando({ previsao: p.previsao_fundadores }))}</small>`
  : '');

function cartaoDisponivel(p) {
  const link = paginaDe(p) || 'minha-area.html';
  return `<article class="oferta oferta--disponivel${figura(p) ? ' oferta--com-imagem' : ''}">
    <div class="oferta-icone">${figura(p) || iconeProduto(p.icone || 'estrela')}</div>
    <div class="oferta-corpo">
      <p class="oferta-categoria">${escapar(categoria(p))} · disponível</p>
      ${titulo(p)}
      <p>${escapar(p.descricao || '')}</p>
      <div class="oferta-acoes">
        <a class="editorial-button" href="${link}">Conhecer</a>
        ${p.preco_centavos ? `<span class="oferta-preco">${formatarPreco(p.preco_centavos)} · incluído para Membros Fundadores</span>` : ''}
      </div>
    </div>
  </article>`;
}

function cartaoEmBreve(p, maximo, rotuloVoto = '★ Quero que venha primeiro') {
  const n = votos[p.id] || 0;
  const votei = meus.has(p.id);
  const pagina = paginaDe(p);
  // Data marcada (ex.: Árvore de Natal): é hora de participar, não de votar
  if (dataMarcada(p)) {
    return `<article class="oferta oferta--marcada">
    <div class="oferta-quando">${figura(p)}<span>${escapar(quando(p))}</span>${antesFundadores(p)}</div>
    <div class="oferta-corpo">
      <p class="oferta-categoria">${escapar(categoria(p))} · data marcada</p>
      ${titulo(p)}
      <p>${escapar(p.descricao || '')}</p>
      <div class="oferta-acoes"><a class="oferta-voto" href="${pagina}">★ Quero participar</a><a class="oferta-link" href="${pagina}">Conhecer →</a></div>
    </div>
  </article>`;
  }
  // Vivência não tem votação: sem data, a pessoa pede para ser avisada
  if (p.tipo === 'vivencia') {
    return `<article class="oferta">
    <div class="oferta-quando">${figura(p)}<span>${escapar(quando(p))}</span>${antesFundadores(p)}</div>
    <div class="oferta-corpo">
      <p class="oferta-categoria">${escapar(categoria(p))}</p>
      ${titulo(p)}
      <p>${escapar(p.descricao || '')}</p>
      <div class="oferta-acoes"><a class="oferta-voto" href="${pagina}">★ Quero ser avisado(a)</a><a class="oferta-link" href="${pagina}">Conhecer →</a></div>
    </div>
  </article>`;
  }
  const botaoVoto = votei
    ? `<button type="button" class="oferta-voto oferta-voto--feito" data-tirar-voto="${p.id}" title="Clique para tirar seu voto">✓ Você votou</button>`
    : cliente
      ? `<button type="button" class="oferta-voto" data-votar="${p.id}">${rotuloVoto}</button>`
      : `<a class="oferta-voto" href="${entrarPara(`index.html?votar=${p.slug}&aba=${aba}#servicos`)}">${rotuloVoto}</a>`;
  return `<article class="oferta">
    <div class="oferta-quando">${figura(p)}<span>${escapar(periodo(p)[1])}</span>${antesFundadores(p)}</div>
    <div class="oferta-corpo">
      <p class="oferta-categoria">${escapar(categoria(p))}</p>
      ${titulo(p)}
      <p>${escapar(p.descricao || '')}</p>
      <div class="oferta-votos" aria-label="${n} ${n === 1 ? 'voto' : 'votos'}">
        <span class="oferta-votos-barra"><span style="width:${maximo ? Math.max(4, Math.round((n / maximo) * 100)) : 0}%"></span></span>
        <strong>${n}</strong> ${n === 1 ? 'voto' : 'votos'}
      </div>
      <div class="oferta-acoes">
        ${botaoVoto}
        <a class="oferta-link" href="${pagina}">Conhecer →</a>
      </div>
    </div>
  </article>`;
}

// A mesma jornada, de quatro jeitos (troque os textos aqui)
const ABAS = {
  gratuitos: {
    nome: 'Comece agora',
    resumo: '<strong>Comece agora, sem pagar nada.</strong> Amostras do Mapa da Vida e ferramentas abertas a todos. É só entrar com o seu e-mail.'
  },
  comunidade: {
    nome: 'Constelação',
    resumo: '<strong>Venha fazer parte desta constelação você também.</strong> A Constelação é a comunidade do Entre Estrelas: a jornada completa, com todas as análises e vivências incluídas, um novo passo por mês, e você recebe cada um antes. E você não recebe sozinho: em cada passo, a gente coloca textos, leituras e explicações para você aplicar na sua vida, e a comunidade caminha junto. É o jeito mais completo e o que sai mais em conta. Você pode entrar pelo <strong>plano mensal ou anual</strong>.<span class="oferecemos-aviso"><strong>Na Constelação, a orientação é para toda a comunidade:</strong> ela acontece pelos textos, leituras e explicações que a gente coloca para todos, a cada passo. É sempre a mesma para todos: não é um atendimento individual nem personalizado. Para um olhar só para você, existem as Horas de Acompanhamento, contratadas à parte.</span>'
  },
  vivencias: {
    nome: 'Vivências',
    resumo: '<strong>Encontros ao vivo para viver o autoconhecimento junto.</strong> Lives, aulas e vivências com data marcada, conduzidas pela nossa equipe. Para quem é da Constelação, as vivências já estão incluídas.'
  },
  avulsos: {
    nome: 'Passo a passo',
    resumo: '<strong>Monte do seu jeito.</strong> Escolha só o que faz sentido agora, de qualquer catálogo, e misture como quiser: uma análise, uma vivência, uma formação... Você paga por cada passo, na hora que quiser. Os textos, leituras e orientações para a comunidade são da Constelação.'
  },
  profissionais: {
    nome: 'Para profissionais',
    resumo: 'Para astrólogas, terapeutas e quem atende pessoas: ofereça as análises do Entre Estrelas aos seus clientes, junto com o seu próprio atendimento, use o software no dia a dia e faça as formações. <em>Em construção: marque o que te interessa.</em>'
  }
};

const porData = (a, b) => String(a.previsao || '9999').localeCompare(String(b.previsao || '9999'));

function cartaoAvulso(p) {
  const disponivel = p.status !== 'em_breve';
  const pagina = paginaDe(p);
  const comprar = `minha-area.html?comprar=${encodeURIComponent(p.slug)}`;
  const acao = p.escolherHoras
    ? `<a class="oferta-voto" href="${pagina}">Escolher as horas · a partir de ${formatarPreco(p.preco_centavos)}</a>`
    : disponivel && p.preco_centavos
    ? `<a class="oferta-voto" href="${cliente ? comprar : entrarPara(comprar)}">Quero este · ${formatarPreco(p.preco_centavos)}</a>`
    : p.preco_centavos && pagina
      ? `<a class="oferta-voto" href="${pagina}">Quero participar · ${formatarPreco(p.preco_centavos)}</a>`
      : (disponivel ? '' : '<span class="oferta-preco">Valor avulso divulgado no lançamento</span>');
  return `<article class="oferta${disponivel ? ' oferta--destaque' : ''}">
    <div class="oferta-quando">${figura(p)}<span>${disponivel || (p.preco_centavos && (!p.previsao || new Date(`${p.previsao}T00:00:00`) < new Date())) ? 'Disponível agora' : escapar(quando(p))}</span></div>
    <div class="oferta-corpo">
      <p class="oferta-categoria">${escapar(categoria(p))}</p>
      ${titulo(p)}
      <p>${escapar(p.descricao || '')}</p>
      <div class="oferta-acoes">${acao}<a class="oferta-link" href="${pagina}">Conhecer →</a></div>
    </div>
  </article>`;
}

function cartaoGratuito(p, rotulo = 'Comece agora') {
  const disponivel = p.status !== 'em_breve' && p.link_acesso;
  // Aberto a todos (ex.: Sintonia): vai direto, sem pedir login
  const destino = disponivel ? (cliente || p.nivel === 'aberto' ? p.link_acesso : entrarPara(p.link_acesso)) : '';
  return `<article class="oferta oferta--gratuita${figura(p) ? ' oferta--com-imagem' : ''}">
    <div class="oferta-icone">${figura(p) || iconeProduto(p.icone || 'estrela')}</div>
    <div class="oferta-corpo">
      <p class="oferta-categoria">${rotulo}${disponivel ? '' : ' · em breve'}</p>
      ${titulo(p)}
      <p>${escapar(p.descricao || '')}</p>
      <div class="oferta-acoes">${disponivel ? `<a class="oferta-voto" href="${destino}"${cliente ? ` data-acesso="${escapar(p.slug)}"` : ''}>${p.slug === 'nova' ? 'Ler agora' : 'Experimentar'}</a>` : ''}${rotulo === 'Comece agora' && p.nivel !== 'aberto' ? `<a class="oferta-link" href="${paginaDe(p)}&presentear=1">🎁 Presentear</a>` : ''}<a class="oferta-link" href="${paginaDe(p)}">Conhecer →</a></div>
    </div>
  </article>`;
}

function conteudoComunidade() {
  const lista = itens.filter(passaFiltro);
  const disponiveis = lista.filter((p) => p.status !== 'em_breve');
  const hojeISO = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const emBreve = lista.filter((p) => p.status === 'em_breve' && !(p.previsao && p.previsao < hojeISO)).sort((a, b) => (ordem === 'votos'
    ? (votos[b.id] || 0) - (votos[a.id] || 0) || porData(a, b)
    : porData(a, b)));
  const maximo = Math.max(0, ...emBreve.map((p) => votos[p.id] || 0));
  return `
    ${!disponiveis.length && !emBreve.length ? `<p class="oferecemos-nota">Em breve, novas ${filtro === 'vivencias' ? 'vivências' : 'análises'} aqui.</p>` : ''}
    <div class="oferecemos-cta"><a class="editorial-button" href="comunidade/">⭐ Conheça a comunidade</a></div>
    ${disponiveis.length ? `<section class="oferecemos-bloco" aria-labelledby="oferecemos-agora">
      <h2 class="editorial-section-title" id="oferecemos-agora">Disponível agora</h2>
      <div class="ofertas">${disponiveis.map(cartaoDisponivel).join('')}</div>
    </section>` : ''}
    ${acompanhamentos.length ? `<section class="oferecemos-bloco" aria-labelledby="oferecemos-alem">
      <h2 class="editorial-section-title" id="oferecemos-alem">Para ir além</h2>
      <p class="oferecemos-nota">Quer um olhar só para você? Além das orientações para toda a comunidade, você pode ter horas de acompanhamento individual com uma especialista do Entre Estrelas.</p>
      <div class="ofertas">${acompanhamentos.map(cartaoAvulso).join('')}</div>
    </section>` : ''}
    ${emBreve.length ? `<section class="oferecemos-bloco" aria-labelledby="oferecemos-proximos">
      <div class="oferecemos-cabecalho">
        <h2 class="editorial-section-title" id="oferecemos-proximos">Os próximos passos</h2>
        <div class="oferecemos-ordem" role="group" aria-label="Ordenar">
          <button type="button" data-ordem="data" aria-pressed="${ordem === 'data'}">Por data</button>
          <button type="button" data-ordem="votos" aria-pressed="${ordem === 'votos'}">Mais votados</button>
        </div>
      </div>
      <p class="oferecemos-nota">As datas são uma previsão. <strong>Vote no que você quer primeiro:</strong> os mais votados podem chegar antes.</p>
      <div class="ofertas ofertas--calendario">${emBreve.map((p) => cartaoEmBreve(p, maximo)).join('')}</div>
    </section>` : ''}`;
}

// Os próximos passos agrupados por período (no lugar da linha do tempo)
function periodo(p) {
  if (!p.previsao) return ['9999', 'Ainda sem data'];
  const d = new Date(`${p.previsao}T00:00:00`);
  const agora = new Date();
  const chave = p.previsao.slice(0, 7);
  if (d.getFullYear() === agora.getFullYear() && d.getMonth() === agora.getMonth()) return [chave, 'Ainda este mês'];
  const mes = d.toLocaleDateString('pt-BR', { month: 'long' });
  return [chave, `Em ${mes}${d.getFullYear() !== agora.getFullYear() ? ` de ${d.getFullYear()}` : ''}`];
}
function porPeriodo(lista, cartao) {
  const grupos = new Map();
  [...lista].sort(porData).forEach((p) => {
    const [chave, nome] = periodo(p);
    if (!grupos.has(chave)) grupos.set(chave, { nome, itens: [] });
    grupos.get(chave).itens.push(p);
  });
  return [...grupos.values()].map((g) => `<div class="periodo">
      <h3 class="periodo-titulo">${escapar(g.nome)}</h3>
      <div class="ofertas ofertas--calendario">${g.itens.map(cartao).join('')}</div>
    </div>`).join('');
}

const ehVivencia = (p) => categoria(p) === 'Vivências';
function conteudoVivencias() {
  const hojeISO = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const lista = itens.filter(ehVivencia).filter((p) => !(p.status === 'em_breve' && p.previsao && p.previsao < hojeISO));
  const disponiveis = lista.filter((p) => p.status !== 'em_breve');
  const emBreve = lista.filter((p) => p.status === 'em_breve');
  const maximo = Math.max(0, ...emBreve.map((p) => votos[p.id] || 0));
  if (!lista.length) return '<p class="oferecemos-nota">Em breve, novas vivências aqui.</p>';
  return `${disponiveis.length ? `<section class="oferecemos-bloco"><h2 class="editorial-section-title">Disponível agora</h2>
      <div class="ofertas">${disponiveis.map(cartaoDisponivel).join('')}</div></section>` : ''}
    ${emBreve.length ? `<section class="oferecemos-bloco"><h2 class="editorial-section-title">As próximas vivências</h2>
      <div class="ofertas ofertas--calendario">${[...emBreve].sort(porData).map((p) => cartaoEmBreve(p, maximo)).join('')}</div></section>` : ''}`;
}

// Passo a passo: só o que já está disponível hoje (a votação do que vem é só para quem é da comunidade)
// (inclui o que já tem preço, como a Reflexão de Natal: quem quiser, compra)
// As Horas de Acompanhamento ficam só na Constelação: aqui a pessoa ainda não tem uma jornada para acompanhar.
const disponivelHoje = (p) => p.status !== 'em_breve' || Boolean(p.preco_centavos);
function conteudoAvulsos() {
  const lista = itens.filter(disponivelHoje).sort(porData);
  return `${lista.length ? `<section class="oferecemos-bloco"><h2 class="editorial-section-title">Disponível agora</h2>
      <div class="ofertas">${lista.map(cartaoAvulso).join('')}</div></section>` : ''}
    <p class="oferecemos-nota trilha-nota">✨ <strong>Em breve, mais passos por aqui.</strong> Conforme cada novo produto for lançado, ele aparece nesta trilha e você monta a sua jornada do seu jeito, escolhendo só o que fizer sentido para você.</p>`;
}

function conteudoProfissionais() {
  // Ferramentas já disponíveis (Experimentar) e, depois, o que está em construção (Tenho interesse)
  const prontas = formacoes.filter((p) => p.status !== 'em_breve');
  const emBreve = formacoes.filter((p) => p.status === 'em_breve').sort(porData);
  const maximo = Math.max(0, ...emBreve.map((p) => votos[p.id] || 0));
  const html = prontas.map((p) => cartaoGratuito(p, 'Para profissionais')).join('')
    + emBreve.map((p) => cartaoEmBreve(p, maximo, '★ Tenho interesse')).join('');
  return html ? `<div class="ofertas ofertas--calendario">${html}</div>` : '<p class="oferecemos-nota">Em construção. Em breve, aqui.</p>';
}

function conteudoGratuitos() {
  const lista = [...gratuitos].sort((a, b) => (a.status === 'em_breve') - (b.status === 'em_breve') || (a.ordem || 0) - (b.ordem || 0));
  return lista.length
    ? `<div class="ofertas ofertas--gratuitas">${lista.map((p) => cartaoGratuito(p)).join('')}</div>`
    : '<p class="oferecemos-nota">Em breve, aqui.</p>';
}

// Abertura: as trilhas lado a lado, cada uma com a lista do que tem dentro. A pessoa escolhe uma.
const TRILHAS = [
  ['gratuitos', 'comecar', 'Comece agora', 'Para dar o primeiro passo, sem pagar nada'],
  ['comunidade', 'constelacao', 'Constelação', 'A comunidade: tudo incluído, caminhando junto'],
  ['vivencias', 'vivencias', 'Vivências', 'Encontros ao vivo, com data marcada'],
  ['avulsos', 'jornada', 'Passo a passo', 'Escolha só o que faz sentido agora'],
  ['profissionais', 'profissionais', 'Para profissionais', 'Formações e ferramentas de trabalho']
];
function itensDaTrilha(chave) {
  const jornada = [...itens].sort((a, b) => (a.status === 'em_breve') - (b.status === 'em_breve') || porData(a, b));
  return {
    gratuitos: [...gratuitos].sort((a, b) => (a.status === 'em_breve') - (b.status === 'em_breve') || (a.ordem || 0) - (b.ordem || 0)),
    comunidade: [...jornada.filter((p) => !ehVivencia(p)), ...acompanhamentos],
    vivencias: jornada.filter(ehVivencia),
    avulsos: jornada.filter(disponivelHoje),
    profissionais: formacoes
  }[chave] || [];
}
function htmlTrilhas() {
  const MOSTRA = 6;
  const linha = (p) => {
    const imagem = imagemProduto(p.slug) ? miniaturaProduto(p.slug) : '';
    return `<li><a href="${paginaDe(p)}">${imagem ? `<img src="${imagem}" alt="" decoding="async" loading="lazy">` : '<span class="trilha-ponto" aria-hidden="true">✦</span>'}<span>${escapar(p.nome)}</span></a></li>`;
  };
  const coluna = ([chave, classe, nome, sub]) => {
    const lista = itensDaTrilha(chave);
    const resto = lista.length - MOSTRA;
    return `<article class="trilha trilha--${classe}">
      <button type="button" class="trilha-cabecalho" data-aba="${chave}" data-subir><strong>${nome}</strong><span>${sub}</span></button>
      <ul class="trilha-lista">${lista.slice(0, MOSTRA).map(linha).join('')}${lista.length ? '' : '<li class="trilha-vazia">Em breve</li>'}</ul>
      <button type="button" class="trilha-ver" data-aba="${chave}" data-subir>${resto > 0 ? `Ver tudo (+${resto}) →` : 'Ver a trilha →'}</button>
    </article>`;
  };
  return `<section class="trilhas" aria-labelledby="trilhas-titulo">
      <p class="trilhas-intro" id="trilhas-titulo">Escolha a sua trilha. Em cada uma, você vê tudo o que oferecemos para aquele momento da sua jornada.</p>
      <div class="trilhas-grade">${TRILHAS.map(coluna).join('')}</div>
    </section>`;
}

function desenhar() {
  if (!ABAS[aba]) {
    aba = '';
    delete raiz.dataset.catalogo;
    raiz.innerHTML = VOLTAR_COMUNIDADE + htmlTrilhas();
    return;
  }
  const conteudo = { comunidade: conteudoComunidade, vivencias: conteudoVivencias, avulsos: conteudoAvulsos, profissionais: conteudoProfissionais, gratuitos: conteudoGratuitos }[aba]();
  // A cor de cada trilha diz para quem é: dourado (comece agora), azul-água (Constelação),
  // goiaba (vivências), areia (passo a passo), lilás (profissionais). Azul-noite com dourado fica para a marca.
  raiz.dataset.catalogo = { comunidade: 'constelacao', vivencias: 'vivencias', avulsos: 'jornada', profissionais: 'profissionais', gratuitos: 'comecar' }[aba];
  const imagem = aba === 'comunidade' && imagemProduto('constelacao')
    ? `<img class="trilha-capa-imagem" src="${miniaturaProduto('constelacao')}" alt="Comunidade Constelação">` : '';
  const atual = TRILHAS.find(([chave]) => chave === aba);
  const outras = TRILHAS.filter(([chave]) => chave !== aba).map(([chave, classe, nome, sub]) =>
    `<button type="button" class="trilha-outra trilha--${classe}" data-aba="${chave}" data-subir><strong>${nome}</strong><span>${sub}</span></button>`).join('');
  raiz.innerHTML = `<div class="trilha-pagina">
    ${VOLTAR_COMUNIDADE}
    <button type="button" class="trilhas-voltar" data-aba="" data-subir>← Ver todas as trilhas</button>
    <header class="trilha-capa trilha--${atual[1]}">
      <div class="trilha-capa-texto"><p class="trilha-capa-rotulo">Trilha</p><h2>${ABAS[aba].nome}</h2><p>${ABAS[aba].resumo}</p></div>
      ${imagem}
    </header>
    ${conteudo}
    <nav class="trilhas-outras" aria-label="Outras trilhas"><p>Conheça também</p><div>${outras}</div></nav>
  </div>`;
}

// Início: a jornada em linha do tempo (o que já está disponível + os próximos, com datas)
function htmlJornada(quantos = 7) {
  const agora = itens.filter((p) => p.status !== 'em_breve');
  const proximos = itens.filter((p) => p.status === 'em_breve')
    .sort((a, b) => String(a.previsao || '9999').localeCompare(String(b.previsao || '9999')))
    .slice(0, quantos);
  const passo = (p, disponivel) => {
    const destino = paginaDe(p);
    const atributos = destino ? `href="${destino}"` : 'href="#servicos" data-abrir-oferecemos';
    return `<a class="jornada-passo${disponivel ? ' jornada-passo--agora' : ''}" ${atributos}>
      <span class="jornada-texto">
        <span class="jornada-quando">${disponivel ? 'Disponível agora' : escapar(quando(p))}</span>
        <span class="jornada-nome">${escapar(p.nome)}</span>
        <span class="jornada-cat">${escapar(categoria(p))}</span>
        ${!disponivel && p.previsao_fundadores ? `<span class="jornada-fund">⭐ Fundadores: ${escapar(quando({ previsao: p.previsao_fundadores }))}</span>` : ''}
      </span>
    </a>`;
  };
  return [...agora.map((p) => passo(p, true)), ...proximos.map((p) => passo(p, false))].join('');
}
// Início e Membro Fundador: no lugar da linha do tempo, os próximos passos por período
function htmlPeriodos(quantos = 7) {
  const agora = itens.filter((p) => p.status !== 'em_breve');
  const hojeISO = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  const proximos = itens.filter((p) => p.status === 'em_breve' && !(p.previsao && p.previsao < hojeISO)).sort(porData).slice(0, quantos);
  const grupos = new Map();
  if (agora.length) grupos.set('0', { nome: 'Disponível agora', itens: agora });
  proximos.forEach((p) => {
    const [chave, nome] = periodo(p);
    if (!grupos.has(chave)) grupos.set(chave, { nome, itens: [] });
    grupos.get(chave).itens.push(p);
  });
  return [...grupos.values()].map((g) => `<div class="periodo-curto">
      <h3>${escapar(g.nome)}</h3>
      <ul>${g.itens.map((p) => `<li><a href="${paginaDe(p)}">${escapar(p.nome)}</a><span>${escapar(categoria(p))}</span></li>`).join('')}</ul>
    </div>`).join('');
}
function desenharJornada() {
  if (!jornadas.length) return;
  const html = htmlPeriodos();
  jornadas.forEach((j) => { j.innerHTML = html; j.hidden = !html; j.classList.add('jornada-periodos'); });
}

// Links da linha do tempo que levam para "O que oferecemos" (a navegação do site é feita pelo menu)
// Links que abrem outra página do site (a navegação do site é feita pelo menu)
document.addEventListener('click', (evento) => {
  const acesso = evento.target.closest('[data-acesso]');
  if (acesso) { // registra o que a pessoa abriu (vai para a Minha jornada) e só então abre
    const href = acesso.getAttribute('href');
    const registro = supabase ? supabase.rpc('registrar_acesso', { p_slug: acesso.dataset.acesso }).then(() => {}, () => {}) : Promise.resolve();
    if (evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.button) return;
    evento.preventDefault();
    Promise.race([registro, new Promise((r) => setTimeout(r, 800))]).then(() => { window.location.href = href; });
    return;
  }
  const link = evento.target.closest('[data-abrir-oferecemos], [data-abrir]');
  if (!link) return;
  evento.preventDefault();
  document.querySelector(`.nav-link[data-view="${link.dataset.abrir || 'servicos'}"]`)?.click();
});

async function carregar() {
  if (!raiz && !jornadas.length) return;
  if (!configurado) { if (raiz) raiz.innerHTML = ''; return; }
  try {
    const sessao = await sessaoAtual();
    if (sessao) cliente = await meuCadastro().catch(() => null);
    const [todos, contagem, meusSet] = await Promise.all([
      produtosAVenda(),
      contagemVotos().catch(() => ({})),
      cliente ? meusVotos(cliente.id).catch(() => new Set()) : Promise.resolve(new Set())
    ]);
    // Só o que é oferecido às pessoas (fora ferramentas gratuitas e o próprio plano de Fundador)
    const oferecidos = todos.filter((p) => !p.concede_plano);
    // Para profissionais vem primeiro: inclui ferramentas de trabalho abertas (ex.: Caminhar dos Planetas)
    formacoes = oferecidos.filter((p) => p.tipo === 'formacao');
    gratuitos = oferecidos.filter((p) => !formacoes.includes(p) && ['aberto', 'cadastro'].includes(p.nivel));
    // 1, 4 e 8 horas são o mesmo produto, em quantidades diferentes: um cartão só, e a escolha fica na página dele (Felipe, 01/01/2027)
    acompanhamentos = oferecidos.filter((p) => p.tipo === 'acompanhamento' && !/^horas-de-acompanhamento-\d+h$/.test(p.slug))
      .map((p) => (p.slug === 'horas-de-acompanhamento' ? { ...p, nome: 'Horas de Acompanhamento', escolherHoras: true,
        descricao: 'Encontros individuais, por vídeo, para olhar com calma para o seu momento. Você escolhe: 1, 4 ou 8 horas.' } : p))
      .sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
    itens = oferecidos.filter((p) => !gratuitos.includes(p) && !formacoes.includes(p) && p.tipo !== 'acompanhamento' && p.tipo !== 'ferramenta');
    votos = contagem;
    meus = meusSet;

    // Voltou do login depois de clicar em votar: registra o voto
    const params = new URLSearchParams(location.search);
    const pedido = params.get('votar');
    if (pedido && cliente) {
      const alvo = [...itens, ...formacoes].find((p) => p.slug === pedido && p.status === 'em_breve');
      if (alvo && !meus.has(alvo.id)) {
        await votar(cliente.id, alvo.id).then(() => { meus.add(alvo.id); votos[alvo.id] = (votos[alvo.id] || 0) + 1; }).catch(() => {});
      }
      params.delete('votar');
      history.replaceState(null, '', `${location.pathname}${params.toString() ? `?${params}` : ''}${location.hash}`);
    }
    if (raiz) desenhar();
    desenharJornada();
  } catch (erro) {
    console.warn('O que oferecemos indisponível.', erro);
    if (raiz) raiz.innerHTML = '';
  }
}

raiz?.addEventListener('click', async (evento) => {
  const ordemBotao = evento.target.closest('[data-ordem]');
  if (ordemBotao) { ordem = ordemBotao.dataset.ordem; desenhar(); return; }
  const filtroBotao = evento.target.closest('[data-filtro]');
  if (filtroBotao) { filtro = filtroBotao.dataset.filtro; desenhar(); return; }
  const abaBotao = evento.target.closest('[data-aba]');
  if (abaBotao) {
    aba = abaBotao.dataset.aba;
    desenhar();
    if (abaBotao.hasAttribute('data-subir')) raiz.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  const b = evento.target.closest('[data-votar], [data-tirar-voto]');
  if (!b || !cliente) return;
  b.disabled = true;
  try {
    if (b.dataset.votar) {
      await votar(cliente.id, b.dataset.votar);
      meus.add(b.dataset.votar);
      votos[b.dataset.votar] = (votos[b.dataset.votar] || 0) + 1;
    } else {
      await tirarVoto(cliente.id, b.dataset.tirarVoto);
      meus.delete(b.dataset.tirarVoto);
      votos[b.dataset.tirarVoto] = Math.max(0, (votos[b.dataset.tirarVoto] || 1) - 1);
    }
    desenhar();
  } catch (erro) {
    b.disabled = false;
    alert(erro.message);
  }
});

carregar();

// Quem somos: nomes dos Membros Fundadores numa nuvem em forma de base de pirâmide,
// logo abaixo das fotos: cada linha um pouco mais larga que a de cima.
// O bloco só aparece se houver nomes.
let nomesFundadores = [];

function linhasDaPiramide(total, maximo) {
  const inicio = Math.min(6, Math.max(2, maximo - 4));
  const linhas = [];
  let restante = total;
  for (let n = inicio; restante > 0; n = Math.min(n + 1, maximo)) {
    if (restante < n) break;
    linhas.push(n);
    restante -= n;
  }
  // O que sobrar entra nas linhas de baixo (+1 em cada), sem quebrar a forma
  for (let i = linhas.length - 1; restante > 0; i = i > 0 ? i - 1 : linhas.length - 1) { linhas[i] += 1; restante -= 1; }
  if (!linhas.length) linhas.push(total);
  return linhas;
}

function desenharFundadores() {
  const lista = document.querySelector('[data-fundadores-lista]');
  if (!lista || !nomesFundadores.length) return;
  const largura = lista.clientWidth || 1000;
  const mediaLetras = nomesFundadores.reduce((s, n) => s + n.length, 0) / nomesFundadores.length;
  const maximo = Math.max(2, Math.floor(largura / (mediaLetras * 8 + 30)));
  // Tela estreita: sem forma, só a nuvem centralizada
  const linhas = maximo < 5 ? [nomesFundadores.length] : linhasDaPiramide(nomesFundadores.length, maximo);
  lista.classList.toggle('fundadores-site-lista--solta', maximo < 5);
  const maior = Math.max(...linhas);
  let i = 0;
  lista.innerHTML = linhas.map((qtd) => {
    const nomes = nomesFundadores.slice(i, i + qtd).map((nome, j) => {
      const k = i + j;
      const tom = ['a', 'b', 'c'][(k * 7) % 3];
      // Nuvem: cada nome flutua um pouco (sempre igual para o mesmo nome), todos do mesmo tamanho
      const semente = [...nome].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
      const sobe = (semente % 9) - 4;             // -4px a +4px
      const lado = ((semente >> 4) % 9) - 4;      // -4px a +4px
      return `<li class="fundador-nome fundador-nome--${tom}" style="--sobe:${sobe}px;--lado:${lado}px">${escapar(nome)}</li>`;
    }).join('<li class="fundador-estrela" aria-hidden="true">✦</li>');
    i += qtd;
    return `<li class="fundadores-linha" style="--largura:${Math.round((qtd / maior) * 100)}%"><ul>${nomes}</ul></li>`;
  }).join('');
}

// Fundadores que autorizaram a foto (Minha área): rostos acima da nuvem de nomes
async function desenharRostos() {
  const lugar = document.querySelector('[data-fundadores-rostos]');
  if (!lugar || typeof portal.fundadoresComFoto !== 'function') return;
  const comFoto = (await portal.fundadoresComFoto()).filter((f) => f.foto);
  if (!comFoto.length) return;
  lugar.innerHTML = comFoto.map((f) => `<li><img src="${escapar(f.foto)}" alt="" loading="lazy" decoding="async"><span>${escapar(f.nome.split(' ')[0])}</span></li>`).join('');
  lugar.hidden = false;
}

async function carregarFundadores() {
  const bloco = document.querySelector('[data-fundadores-site]');
  if (!bloco || !configurado) return;
  try {
    if (typeof portal.fundadoresPublicos !== 'function') return;
    nomesFundadores = await portal.fundadoresPublicos();
    if (!nomesFundadores.length) return;
    bloco.hidden = false;
    desenharFundadores();
    desenharRostos();
    let espera;
    window.addEventListener('resize', () => { clearTimeout(espera); espera = setTimeout(desenharFundadores, 150); });
    window.addEventListener('hashchange', () => setTimeout(desenharFundadores, 50));
  } catch (erro) {
    console.warn('Membros Fundadores indisponíveis.', erro);
  }
}
carregarFundadores();
