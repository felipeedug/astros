// Transforma um artigo (as duas leituras, para todos e para astrólogos, já são públicas) em posts, stories e reels, com legenda.
// Usado por posts.html. Tudo acontece no aparelho da pessoa: nada é enviado para lugar nenhum.

// ------------------------------------------------------------- do texto para os cartões
const semMarcas = (t) => t.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
// Frase que depende da anterior não funciona sozinha num post
const DEPENDE = /^(mas|e|ou|ele|ela|eles|elas|isso|isto|esse|essa|esses|essas|também|por isso|então|assim|é nele|é nela|é o que|nele|nela|a partir|o último|os passos|fala|pede|você também|um cuidado|podemos (?:dizer|aproveitar)|para mim|é|são|o principal|o de|fazer um deles|você faz|use como|não é)(?=[\s,:])/i;
const CONVITE = /(guia que preparei|te espero|hoje quero falar|clique|link|mas temos)/i;

function frasesDoParagrafo(p) {
  const inteiro = semMarcas(p);
  if (CONVITE.test(inteiro) && inteiro.length < 200) return [];
  if (inteiro.length >= 45 && inteiro.length <= 200 && !DEPENDE.test(inteiro) && !inteiro.endsWith(':')) return [inteiro];
  return (inteiro.match(/[^.!?]+[.!?]+/g) || []).map((f) => f.trim())
    .filter((f) => f.length >= 55 && f.length <= 190 && !DEPENDE.test(f) && !CONVITE.test(f)).slice(0, 2);
}

// Devolve grupos: [{ nome, cartoes: [{ tipo: 'capa'|'item'|'frase', secao, titulo, texto }] }]
export function gruposDoArtigo({ titulo, texto }) {
  const frases = [], secoes = [];
  let secao = null;
  for (const bloco of String(texto || '').replace(/\r/g, '').split(/\n\s*\n/)) {
    const linhas = bloco.split('\n').map((l) => l.trim()).filter(Boolean);
    let paragrafo = [];
    const fechar = () => { if (paragrafo.length) frases.push(...frasesDoParagrafo(paragrafo.join(' ')).map((t) => ({ tipo: 'frase', secao: secao?.nome || '', titulo: '', texto: t }))); paragrafo = []; };
    for (const linha of linhas) {
      if (/^#{1,3} /.test(linha)) { fechar(); secao = { nome: semMarcas(linha.replace(/^#+ /, '')), cartoes: [] }; secoes.push(secao); continue; }
      if (/^[-•] /.test(linha)) {
        fechar();
        if (/\]\(https?:/.test(linha)) continue; // convite com link: não vira post
        const m = linha.slice(2).match(/^\*\*(.+?)\*\*\s*[:,]?\s*(.*)$/);
        const cartao = m ? { tipo: 'item', titulo: semMarcas(m[1]).replace(/[:,]$/, ''), texto: maiuscula(semMarcas(m[2])) } : { tipo: 'frase', titulo: '', texto: maiuscula(semMarcas(linha.slice(2))) };
        if (!secao) { secao = { nome: titulo, cartoes: [] }; secoes.push(secao); }
        secao.cartoes.push({ secao: secao.nome, ...cartao });
      } else paragrafo.push(linha);
    }
    fechar();
  }
  // O aviso de que o artigo saiu: um com a capa e um para cada parte do texto (para a coluna da esquerda do feed)
  const avisos = ['', ...secoes.map((s) => s.nome).filter((s) => s !== titulo && !/com intenção$/i.test(s))].map((parte) => ({ tipo: 'aviso', secao: '', titulo, texto: parte }));
  return [{ nome: 'Artigo publicado', cartoes: avisos }, { nome: 'Capa do artigo', cartoes: [{ tipo: 'capa', secao: '', titulo, texto: '' }] },
    ...secoes.filter((s) => s.cartoes.length), { nome: 'Frases', cartoes: frases }].filter((g) => g.cartoes.length);
}

// Texto que liga o corpo a doença pode assustar fora do artigo: a tela pede para reler antes de postar
export const falaDeSaude = (x) => /doenç|sintoma|enxaqueca|úlcera|bronquite|micose|coronari|depress|câncer de|mamas/i.test(`${x.titulo} ${x.texto}`);

const PERGUNTAS = ['O que isto desperta em você?', 'Salve para reler quando precisar.', 'Mande para alguém que vai gostar de ler isto hoje.', 'Conte aqui: isto faz sentido para você agora?'];
export const dataDoArtigo = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'long', year: 'numeric' }) : '');
// artigo.rede 'facebook': o link abre com um toque, então vai o endereço do próprio artigo (artigo.link), sem "link na bio" (Felipe, 31/12/2026)
// artigo.rede 'tiktok': link na legenda não abre com um toque, então vai o endereço curto, para a pessoa escrever; e no máximo 5 hashtags
export function legenda(cartao, artigo, n = 0) {
  const texto = textoDaLegenda(cartao, artigo, n);
  if (artigo.rede !== 'tiktok') return texto;
  let quantas = 0;
  return texto.replace(/ ?#[^\s#]+/g, (h) => (++quantas <= 5 ? h : ''));
}
function textoDaLegenda(cartao, artigo, n) {
  const noFacebook = artigo.rede === 'facebook', noTikTok = artigo.rede === 'tiktok';
  if (cartao.tipo === 'aviso') return `📰 Já está na Nova, o jornal do Entre Estrelas: ${cartao.titulo}\n\n${cartao.texto ? `Neste artigo, ${artigo.autora} fala sobre: ${cartao.texto}.\n\n` : ''}Publicado em ${dataDoArtigo(artigo.data)}, por ${artigo.autora}. Tem versão para todos e versão para astrólogos.\n\n👉 ${noFacebook ? `Leia aqui: ${artigo.link}` : noTikTok ? 'Para ler, escreva no navegador: entreestrelas.com/nova' : 'entreestrelas.com/nova, o link está na bio.'}\n\n#entreestrelas #autoconhecimento ${artigo.leitura === 'astrologos' ? '#astrologia #astrólogos' : '#desenvolvimentopessoal #reflexão'}`;
  const pontuado = (t) => (/[.!?…]$/.test(t) ? t : `${t}.`);
  const corpo = cartao.tipo === 'capa' ? `${cartao.titulo}\n\nUm texto para ler com calma e guardar com carinho.`
    : cartao.tipo === 'item' ? `${cartao.secao}\n\n${cartao.titulo}: ${pontuado(cartao.texto)}` : cartao.texto;
  const ano = (artigo.titulo + cartao.texto).match(/\b20\d\d\b/)?.[0];
  if (artigo.leitura === 'astrologos') return `${corpo}\n\n${['E na sua prática, como você vê isto?', 'Salve para consultar quando precisar.', 'Mande para um colega que estuda astrologia.'][n % 3]}\n\n${noFacebook ? `Leia o artigo completo de ${artigo.autora}: ${artigo.link}` : `O artigo completo de ${artigo.autora} está em entreestrelas.com/${artigo.endereco}, na leitura para astrólogos.${noTikTok ? ' É só escrever o endereço no navegador.' : ''}`}\n\n#astrologia #astrólogos #estudodeastrologia #entreestrelas${ano ? ` #${ano}` : ''}`;
  return `${corpo}\n\n${PERGUNTAS[n % PERGUNTAS.length]}\n\n${noFacebook ? `Leia o artigo completo de ${artigo.autora}: ${artigo.link}` : `O artigo completo de ${artigo.autora} está na Nova, o nosso jornal: entreestrelas.com/nova${noTikTok ? ' (escreva no navegador)' : ''}`}\n\n#autoconhecimento #desenvolvimentopessoal #reflexão #entreestrelas${ano ? ` #${ano} #anonovo` : ''}`;
}

// ------------------------------------------------------------- desenho
// Padrão de cores (Felipe, 30/12/2026): a cor diz para quem é. Dourado = aberto para todos; lilás = para astrólogos;
// azul-noite com dourado = a marca (o aviso de artigo publicado). Cada família tem tons, para o feed não ficar igual.
const CORES = {
  todos: [
    { fundo: ['#F8D875', '#F3C450'], texto: '#1B3A5C', titulo: '#1B3A5C', selo: '#1B3A5C', noSelo: '#F8D875', estrelas: ['#FFFFFF', '#1B3A5C', '#FFF3CF'] },
    { fundo: ['#FFF9EA', '#FBEBC0'], texto: '#1B3A5C', titulo: '#1B3A5C', selo: '#EDBE4F', noSelo: '#1B3A5C', estrelas: ['#EDBE4F', '#F3C450', '#1B3A5C'] },
    { fundo: ['#EDBE4F', '#DFA836'], texto: '#1B3A5C', titulo: '#1B3A5C', selo: '#FFF9EA', noSelo: '#1B3A5C', estrelas: ['#FFF9EA', '#FFFFFF', '#1B3A5C'] }
  ],
  astrologos: [
    { fundo: ['#CDBBEC', '#B9A1DF'], texto: '#1B3A5C', titulo: '#1B3A5C', selo: '#1B3A5C', noSelo: '#E3D8F5', estrelas: ['#FFFFFF', '#1B3A5C', '#F8D875'] },
    { fundo: ['#FAF7FE', '#E9DFF7'], texto: '#1B3A5C', titulo: '#1B3A5C', selo: '#B9A1DF', noSelo: '#1B3A5C', estrelas: ['#B9A1DF', '#EDBE4F', '#1B3A5C'] },
    { fundo: ['#B9A1DF', '#A58AD2'], texto: '#1B3A5C', titulo: '#1B3A5C', selo: '#FAF7FE', noSelo: '#1B3A5C', estrelas: ['#FAF7FE', '#F8D875', '#1B3A5C'] }
  ],
  marca: [{ fundo: ['#1B3A5C', '#0F2238'], texto: '#FFFFFF', titulo: '#F0C75E', selo: '#F0C75E', noSelo: '#0F2238', estrelas: ['#F0C75E', '#FFFFFF', '#6FB3D2'] }]
};
const familia = (x, artigo) => CORES[x.tipo === 'aviso' ? 'marca' : artigo?.leitura === 'astrologos' ? 'astrologos' : 'todos'];
const corDe = (x, n, artigo) => { const f = familia(x, artigo); return f[(x.cor ?? n) % f.length]; };
export const outraCor = (x, n) => { x.cor = (x.cor ?? n) + 1; };
export const TAMANHOS = { post: [1080, 1350], story: [1080, 1920] };
const SERIFA = (t, peso = 700) => `${peso} ${t}px "Playfair Display", Georgia, serif`;
const TEXTO = (t, peso = 500) => `${peso} ${t}px Montserrat, Arial, sans-serif`;
export const carregarFontes = () => Promise.all([SERIFA(60), SERIFA(60, 800), TEXTO(40), TEXTO(40, 700)].map((f) => document.fonts.load(f, 'Áção'))).catch(() => {});

function quebrar(c, texto, largura) {
  const linhas = [];
  let linha = '';
  for (const palavra of texto.split(' ')) {
    const tentativa = linha ? `${linha} ${palavra}` : palavra;
    if (linha && c.measureText(tentativa).width > largura) { linhas.push(linha); linha = palavra; } else linha = tentativa;
  }
  // Uma palavra curta sozinha na última linha fica feia: desce mais uma para acompanhar
  if (linhas.length && !linha.includes(' ') && linha.length < 9) {
    const p = linhas[linhas.length - 1].split(' ');
    if (p.length > 2) { linha = `${p.pop()} ${linha}`; linhas[linhas.length - 1] = p.join(' '); }
  }
  return linhas.concat(linha || []);
}
// Maior letra que cabe na largura e na altura
function caber(c, texto, fonte, max, min, largura, altura, entre) {
  for (let t = max; ; t -= 2) {
    c.font = fonte(t);
    const linhas = quebrar(c, texto, largura);
    if (t <= min || (linhas.length * t * entre <= altura && linhas.every((l) => c.measureText(l).width <= largura))) return { fonte: fonte(t), linhas, passo: t * entre, altura: linhas.length * t * entre };
  }
}
function estrela(c, x, y, r, cor, giro) {
  c.save(); c.translate(x, y); c.rotate(giro); c.fillStyle = cor; c.strokeStyle = cor; c.lineJoin = 'round'; c.lineWidth = r * .22; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, d = i % 2 ? r * .45 : r; c.lineTo(Math.cos(a) * d, Math.sin(a) * d); }
  c.closePath(); c.fill(); c.stroke(); c.restore();
}
function logoNaCor(logo, cor, altura) {
  const q = document.createElement('canvas');
  q.height = altura; q.width = Math.round((logo.naturalWidth / logo.naturalHeight) * altura);
  const d = q.getContext('2d');
  d.drawImage(logo, 0, 0, q.width, q.height); d.globalCompositeOperation = 'source-in'; d.fillStyle = cor; d.fillRect(0, 0, q.width, q.height);
  return q;
}

// momento: null = imagem parada; 0 a 1 = ponto do vídeo
export function desenhar(tela, cartao, artigo, { formato = 'post', n = 0, escala = 1, momento = null } = {}) {
  const [L, A] = TAMANHOS[formato], cor = corDe(cartao, n, artigo), story = formato === 'story';
  if (tela.width !== Math.round(L * escala)) { tela.width = Math.round(L * escala); tela.height = Math.round(A * escala); }
  const c = tela.getContext('2d');
  c.setTransform(escala, 0, 0, escala, 0, 0);
  c.globalAlpha = 1; c.textBaseline = 'alphabetic';
  // No TikTok, os botões ficam por cima do lado direito e a legenda, embaixo: a parte escrita se afasta dos dois
  const noTikTok = story && artigo.rede === 'tiktok';
  const M = 90, direita = noTikTok ? 170 : M, topo = story ? 270 : 100, base = A - (noTikTok ? 430 : story ? 350 : 90), larg = L - M - direita;
  // No vídeo, cada parte entra na sua vez, subindo de leve
  const entrar = (inicio, fazer) => {
    const v = momento === null ? 1 : Math.max(0, Math.min(1, (momento - inicio) / .1)), s = 1 - (1 - v) ** 3;
    if (s <= 0) return;
    c.save(); c.globalAlpha = s; c.translate(0, (1 - s) * 50); fazer(); c.restore();
  };
  const g = c.createLinearGradient(0, 0, 0, A);
  g.addColorStop(0, cor.fundo[0]); g.addColorStop(1, cor.fundo[1]);
  c.fillStyle = g; c.fillRect(0, 0, L, A);

  const comFoto = Boolean(artigo.imagem) && (['capa', 'aviso'].includes(cartao.tipo) || cartao.foto);
  const altFoto = comFoto ? Math.round(A * (cartao.tipo === 'capa' ? .54 : cartao.tipo === 'aviso' ? .45 : .4)) : 0;
  if (comFoto) {
    const i = artigo.imagem, z = 1 + (momento ?? 0) * .08, e = Math.max(L / i.naturalWidth, altFoto / i.naturalHeight) * z;
    c.save(); c.beginPath(); c.rect(0, 0, L, altFoto); c.clip();
    c.drawImage(i, (L - i.naturalWidth * e) / 2, (altFoto - i.naturalHeight * e) * .3, i.naturalWidth * e, i.naturalHeight * e); c.restore();
    c.fillStyle = cor.selo; c.fillRect(0, altFoto, L, 12);
  } else {
    const giro = (momento ?? 0) * 1.2;
    [[L - 120, topo - 10, 44], [L - 225, topo + 75, 20], [L - 60, topo + 130, 24], [L - 95, base - 235, 30], [L - 190, base - 160, 18]]
      .slice(0, cartao.tipo === 'frase' ? 3 : 5).forEach(([x, y, r], k) => estrela(c, x, y, r, cor.estrelas[k % 3], k * .5 + giro));
  }

  // Rodapé: quem escreveu e a marca
  const alturaLogo = 84, logo = logoNaCor(artigo.logo, cor.titulo, alturaLogo * 2);
  c.drawImage(logo, L - direita - (logo.width / 2), base - alturaLogo, logo.width / 2, alturaLogo);
  c.fillStyle = cor.texto; c.textAlign = 'left'; c.font = TEXTO(33, 700); c.fillText(artigo.autora, M, base - 44);
  c.font = TEXTO(28); c.fillText(cartao.tipo === 'aviso' ? (['facebook', 'tiktok'].includes(artigo.rede) ? 'entreestrelas.com/nova' : 'Link na bio') : artigo.leitura === 'astrologos' ? 'Para astrólogos' : 'entreestrelas.com', M, base - 4);
  const fim = base - alturaLogo - 60;

  const selo = (texto, y) => {
    let t = 30; do { c.font = TEXTO(t, 700); t -= 1; } while (c.measureText(texto).width > larg - (comFoto ? 60 : 250) && t > 20);
    const w = c.measureText(texto).width + 60;
    c.fillStyle = cor.selo; c.beginPath(); c.roundRect(M, y, w, 62, 31); c.fill();
    c.fillStyle = cor.noSelo; c.textBaseline = 'middle'; c.fillText(texto, M + 30, y + 33); c.textBaseline = 'alphabetic';
  };
  const linhas = (b, y, tinta) => { c.font = b.fonte; c.fillStyle = tinta; b.linhas.forEach((l, k) => c.fillText(l, M, y + b.passo * (k + .8))); };
  const alto = comFoto ? altFoto + 62 : topo;

  if (cartao.tipo === 'aviso') {
    entrar(.04, () => selo('ARTIGO PUBLICADO', alto));
    const y0 = alto + 92, livre = fim - y0;
    const a = caber(c, cartao.titulo, (t) => SERIFA(t, 800), 88, 46, larg, livre * .55, 1.12);
    const b = caber(c, cartao.texto ? `Neste artigo: ${cartao.texto}` : 'Já está na Nova, o nosso jornal', (t) => TEXTO(t), 42, 30, larg, livre * .28, 1.35);
    const y = y0 + (livre - a.altura - b.altura - 80) / 2;
    entrar(.14, () => linhas(a, y, cor.titulo));
    entrar(.3, () => { linhas(b, y + a.altura + 24, cor.texto); c.font = TEXTO(32, 700); c.fillStyle = cor.titulo; c.fillText(dataDoArtigo(artigo.data), M, y + a.altura + b.altura + 76); });
  } else if (cartao.tipo === 'capa') {
    entrar(.04, () => selo(artigo.leitura === 'astrologos' ? 'PARA ASTRÓLOGOS' : 'PARA LER COM CALMA', alto));
    const b = caber(c, cartao.titulo, (t) => SERIFA(t, 800), 104, 50, larg, fim - alto - 90, 1.12);
    entrar(.14, () => linhas(b, alto + 90 + (fim - alto - 90 - b.altura) / 2, cor.titulo));
  } else if (cartao.tipo === 'item') {
    entrar(.04, () => selo(cartao.secao.toUpperCase(), alto));
    const livre = fim - alto - 112;
    const a = caber(c, cartao.titulo, (t) => SERIFA(t, 800), 150, 60, larg, livre * .5, 1.06);
    const b = caber(c, cartao.texto, (t) => TEXTO(t), 56, 32, larg, livre - a.altura - 110, 1.42);
    const y = alto + 112 + (livre - a.altura - 50 - b.altura) / 2;
    entrar(.14, () => linhas(a, y, cor.titulo));
    entrar(.3, () => linhas(b, y + a.altura + 50, cor.texto));
  } else {
    if (!comFoto) entrar(.02, () => { c.fillStyle = cor.selo; c.font = SERIFA(300, 800); c.fillText('“', M - 14, alto + 215); });
    const inicio = comFoto ? alto : alto + 150;
    const b = caber(c, cartao.texto, (t) => SERIFA(t), 84, 40, larg, fim - inicio, 1.25);
    entrar(.14, () => linhas(b, inicio + (fim - inicio - b.altura) / 2, cor.titulo));
  }
}

export const paraArquivo = (cartao, artigo, opcoes, nome) => new Promise((ok, erro) => {
  const tela = document.createElement('canvas');
  desenhar(tela, cartao, artigo, opcoes);
  tela.toBlob((b) => (b ? ok(new File([b], `${nome}.jpg`, { type: 'image/jpeg' })) : erro(new Error('A imagem não foi criada.'))), 'image/jpeg', .93);
});

// Vídeo em pé, sem som (a música se escolhe no aplicativo). Leva o tempo do próprio vídeo.
export async function paraVideo(cartao, artigo, n, nome, avisar = () => {}) {
  const tipo = ['video/mp4;codecs=avc1.640028', 'video/mp4;codecs=avc1.42E01F', 'video/mp4'].find((t) => window.MediaRecorder?.isTypeSupported(t));
  if (!tipo) throw new Error('Este navegador não grava vídeo em MP4. Use o Chrome atualizado, ou poste a imagem do story como reel.');
  const tela = document.createElement('canvas');
  const segundos = Math.max(7, Math.min(12, 4 + (cartao.titulo.length + cartao.texto.length) / 17));
  const quadro = (m) => desenhar(tela, cartao, artigo, { formato: 'story', n, momento: m });
  quadro(0);
  const gravador = new MediaRecorder(tela.captureStream(30), { mimeType: tipo, videoBitsPerSecond: 8e6 });
  const partes = [];
  gravador.ondataavailable = (e) => { if (e.data.size) partes.push(e.data); };
  const pronto = new Promise((ok, erro) => { gravador.onstop = ok; gravador.onerror = () => erro(new Error('O vídeo não foi gravado.')); });
  gravador.start(500);
  const inicio = performance.now();
  await new Promise((ok) => {
    const passo = setInterval(() => {
      const m = (performance.now() - inicio) / 1000 / segundos;
      quadro(Math.min(1, m)); avisar(Math.min(99, Math.round(m * 100)));
      if (m >= 1) { clearInterval(passo); ok(); }
    }, 33);
  });
  gravador.stop();
  await pronto;
  return new File(partes, `${nome}.mp4`, { type: 'video/mp4' });
}
