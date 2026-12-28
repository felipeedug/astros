// Páginas das especialistas (supabase/104). Usado por especialista.html (pública), minha-pagina.html (equipe)
// e js/perfil-admin.js (Painel).
import { supabase, escapar, avisarAprovacao } from './portal.js?v=20261130-foto';

export { supabase, escapar };

const rpc = async (nome, args) => {
  const { data, error } = await supabase.rpc(nome, args);
  if (!error) return data;
  const msg = error.message || '';
  if (/does not exist|schema cache|Could not find the function/i.test(msg)) throw new Error('As páginas das especialistas ainda não foram ativadas no banco (falta rodar o SQL 104).');
  throw new Error(msg && !/fetch|JWT/i.test(msg) ? msg : 'Não foi possível conectar. Tente de novo.');
};

// "Meus textos" (supabase/119)
const semTextos = (e) => { throw new Error(/SQL 104/.test(e.message) ? 'Os textos ainda não foram ativados no banco (falta rodar o SQL 119).' : e.message); };
// Versão para o dia a dia, imagem e data: supabase/120. Enquanto ele não for rodado, vale o 119, só com título e texto.
const ou119 = (novo, antigo) => novo.catch((e) => { if (/SQL 104/.test(e.message)) return antigo(); throw e; });
export const textosDaEspecialista = (endereco) => ou119(rpc('textos_da_pagina', { p_endereco: endereco }), () => rpc('textos_da_especialista', { p_endereco: endereco }));
export const meusTextos = (cliente = null) => ou119(rpc('meus_textos_completos', { p_cliente: cliente }).then((textos) => ({ textos, completo: true })),
  async () => ({ textos: await rpc('meus_textos', { p_cliente: cliente }), completo: false })).catch(semTextos);
// Devolve { pedido, avisada }: pedido = a versão do dia a dia foi para a dona da página aprovar (supabase/121);
// avisada = o e-mail saiu.
const guardarTexto = async (args) => {
  const r = await ou119(rpc('guardar_texto_da_pagina', args), () => rpc('guardar_meu_texto', args));
  const pedido = r?.pedido_id || null;
  return { pedido, avisada: !!pedido && !!(await avisarAprovacao(pedido, 'enviado'))?.enviado };
};
export const salvarMeuTexto = ({ id, publicar, ...dados }, cliente = null, completo = true) => (completo
  ? guardarTexto({ p_id: id || null, p_dados: dados, p_publicar: publicar, p_cliente: cliente })
  : rpc('salvar_meu_texto', { p_id: id || null, p_titulo: dados.titulo, p_texto: dados.texto, p_publicar: publicar, p_cliente: cliente })).catch(semTextos);
export const apagarMeuTexto = (id, cliente = null) => rpc('apagar_meu_texto', { p_id: id, p_cliente: cliente }).catch(semTextos);

// Curtir e comentar os artigos (supabase/125). Quem não entrou no site curte com um código sorteado pelo navegador.
export const EMOJIS = [['amei', '❤️', 'Amei'], ['parabens', '👏', 'Parabéns'], ['pensei', '💡', 'Me fez pensar'], ['gratidao', '🙏', 'Gratidão']];
let codigoVisitante = null;
function visitante() {
  try { codigoVisitante = localStorage.getItem('ee-visitante') || codigoVisitante; } catch { /* sem memória no navegador */ }
  if (!/^[0-9a-f-]{36}$/.test(codigoVisitante || '')) {
    codigoVisitante = crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
    try { localStorage.setItem('ee-visitante', codigoVisitante); } catch { /* vale só nesta visita */ }
  }
  return codigoVisitante;
}
export const reacoesDosArtigos = async (endereco) => new Map((await rpc('reacoes_dos_artigos', { p_endereco: endereco, p_visitante: visitante() }) || []).map((r) => [r.id, r]));
export const reagirAoArtigo = (id, emoji) => rpc('reagir_ao_artigo', { p_texto: id, p_emoji: emoji, p_visitante: visitante() });
// "❤️ 3  👏 1  💬 2"
export const resumoDasReacoes = (r) => (r ? [...EMOJIS.filter(([c]) => r.total[c]).map(([c, e]) => `${e} ${r.total[c]}`), r.comentarios ? `💬 ${r.comentarios}` : ''].filter(Boolean).join('  ') : '');

// Link para mandar a alguém: quem tem pasta própria (mara/) usa o endereço curto, que leva o card com a foto
export const linkPublico = (endereco) => new URL(endereco === 'mara' ? '/mara' : enderecoDaPagina(endereco), 'https://entreestrelas.com/');
export const enderecoDaPagina = (endereco) => `especialista.html?e=${encodeURIComponent(endereco)}`;
export const paginaDaEspecialista = (endereco) => rpc('pagina_da_especialista', { p_endereco: endereco });
export const minhaPagina = (cliente = null) => rpc('minha_pagina', { p_cliente: cliente });
export const salvarMinhaPagina = (dados, cliente = null) => rpc('salvar_minha_pagina', { p_dados: dados, p_cliente: cliente });
export const admDefinirPagina = (cliente, situacao, endereco) => rpc('adm_definir_pagina', { p_cliente: cliente, p_situacao: situacao, p_endereco: endereco });

// "Receba uma mensagem minha": links do YouTube (supabase/105), guardados sempre como https://youtu.be/<código>
export const meusExtras = (cliente = null) => rpc('meus_extras', { p_cliente: cliente });
export const salvarMeusExtras = (mensagens, vitrine, cliente = null) => rpc('salvar_meus_extras', { p_mensagens: mensagens, p_vitrine: vitrine, p_cliente: cliente });
export const idYoutube = (link) => String(link || '').match(/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:shorts\/|embed\/|live\/|watch\?(?:.*&)?v=))([\w-]{11})(?![\w-])/)?.[1] || null;
export function textoParaMensagens(texto) {
  const ids = String(texto || '').split(/\s+/).filter(Boolean).map((l) => {
    const id = idYoutube(l);
    if (!id) throw new Error(`Este não parece um link do YouTube: "${l}"`);
    return id;
  });
  return [...new Set(ids)].map((id) => `https://youtu.be/${id}`);
}

// Livros e cursos: "Título | https://link | uma frase (opcional)", um por linha ⇄ [{ titulo, link, texto }]
export const vitrineParaTexto = (lista) => (lista || []).map((o) => [o.titulo, o.link, o.texto].filter(Boolean).join(' | ')).join('\n');
export function textoParaVitrine(texto) {
  return String(texto || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [titulo, link, ...resto] = l.split('|').map((x) => x.trim());
    if (!titulo || !/^https:\/\/\S+$/.test(link || '')) throw new Error(`Confira esta linha: "${l}". O jeito é: Título | https://link | uma frase`);
    return { titulo, link, texto: resto.join(' | ') };
  });
}

// Imagem de um texto: inteira (sem cortar), com até 1400 pontos de lado
export async function prepararImagem(arquivo) {
  const imagem = await createImageBitmap(arquivo);
  const escala = Math.min(1, 1400 / Math.max(imagem.width, imagem.height));
  const canvas = Object.assign(document.createElement('canvas'), { width: Math.round(imagem.width * escala), height: Math.round(imagem.height * escala) });
  canvas.getContext('2d').drawImage(imagem, 0, 0, canvas.width, canvas.height);
  const em = (tipo) => new Promise((ok) => canvas.toBlob(ok, tipo, 0.85));
  const blob = await em('image/webp');
  return blob?.type === 'image/webp' ? blob : em('image/jpeg');
}
export async function enviarFotoDaPagina(blob, cliente) {
  const caminho = `paginas/${cliente}/${Date.now()}.${blob.type === 'image/jpeg' ? 'jpg' : 'webp'}`;
  const { error } = await supabase.storage.from('fotos').upload(caminho, blob, { contentType: blob.type });
  if (error) throw new Error('Não foi possível enviar a foto.');
  return supabase.storage.from('fotos').getPublicUrl(caminho).data.publicUrl;
}

// "Ana Lia Vandoni" → "ana-lia-vandoni"
export const paraEndereco = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Redes: "https://..." ou "@perfil | https://..." (uma por linha) ⇄ [{ url, texto }]
function textoDaRede(url) {
  const m = url.match(/(?:instagram\.com|tiktok\.com)\/(@?[\w.]+)/i);
  if (m) return m[1].startsWith('@') ? m[1] : `@${m[1]}`;
  return url.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '').slice(0, 80);
}
export const redesParaTexto = (redes) => (redes || []).map((r) => (r.texto && r.texto !== textoDaRede(r.url) ? `${r.texto} | ${r.url}` : r.url)).join('\n');
export function textoParaRedes(texto) {
  return String(texto || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [a, b] = l.includes('|') ? l.split('|').map((x) => x.trim()) : [null, l];
    if (!/^https:\/\/\S+$/.test(b)) throw new Error(`Rede inválida: "${l}". O link precisa começar com https://`);
    return { url: b, texto: a || textoDaRede(b) };
  });
}

// Textos da página: "## Título", "- item", **negrito**, *itálico* e [texto](https://link);
// linha em branco separa os parágrafos.
const marcas = (t) => escapar(t)
  .replace(/\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
  .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
  .replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
export function textoFormatado(texto) {
  const saida = [];
  for (const bloco of String(texto || '').replace(/\r/g, '').split(/\n\s*\n/)) {
    let tipo = null, linhas = [];
    const fechar = () => {
      if (linhas.length) saida.push(tipo === 'lista' ? `<ul>${linhas.map((l) => `<li>${l}</li>`).join('')}</ul>` : `<p>${linhas.join('<br>')}</p>`);
      tipo = null; linhas = [];
    };
    for (const linha of bloco.split('\n').map((l) => l.trim()).filter(Boolean)) {
      if (/^#{1,3} /.test(linha)) { fechar(); saida.push(`<h3>${marcas(linha.replace(/^#+ /, ''))}</h3>`); continue; }
      const item = /^[-•] /.test(linha);
      const novo = item ? 'lista' : 'texto';
      if (tipo && tipo !== novo) fechar();
      tipo = novo;
      linhas.push(marcas(item ? linha.slice(2) : linha));
    }
    fechar();
  }
  return saida.join('');
}
