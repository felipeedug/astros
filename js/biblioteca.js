// Biblioteca da Mara: leitura e gravação (página biblioteca.html, supabase/057).
// Quem protege é o banco: só entra quem está em biblioteca_acessos.
import { supabase, avisarAprovacao } from './portal.js?v=20261130-foto';

export const TIPOS = {
  vivencia: '🌿 Vivência', analise: '🔎 Análise', cartao: '💌 Cartão', publicacao: '📣 Publicação',
  aula: '🎓 Aula', livro: '📖 Livro', exercicio: '🧘 Exercício', outro: '📁 Outro'
};
export const SITUACOES = { guardado: 'Guardado', revisar: 'Para revisar', pronto: 'Revisado', usado: 'Publicado', arquivado: 'Arquivado' };

// O tipo vem da extensão: nem todo computador informa o tipo de um .doc, por exemplo
export const ARQUIVOS = {
  pdf: 'application/pdf', doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  txt: 'text/plain', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  mp3: 'audio/mpeg', m4a: 'audio/mp4', ogg: 'audio/ogg'
};
export const LIMITE_MB = 25;
const extensao = (nome) => (String(nome).split('.').pop() || '').toLowerCase();

// true, false ou null (o SQL 057 ainda não foi rodado)
export async function tenhoBiblioteca() {
  const { data, error } = await supabase.rpc('tenho_biblioteca');
  if (error) {
    if (/tenho_biblioteca|schema cache|does not exist/i.test(error.message || '')) return null;
    throw new Error('Não foi possível conferir o seu acesso. Confira a internet e tente de novo.');
  }
  return data === true;
}

// O banco devolve no máximo 1.000 por vez: busca em partes até o fim
export async function listarItens() {
  const tudo = [], parte = 500;
  for (let de = 0; ; de += parte) {
    const { data, error } = await supabase.from('biblioteca_itens').select('*')
      .order('criado_em', { ascending: false }).order('id', { ascending: true }).range(de, de + parte - 1);
    if (error) throw new Error('Não foi possível carregar a biblioteca. Tente de novo.');
    tudo.push(...data);
    if (data.length < parte) return tudo;
  }
}

export async function criarItem(campos) {
  const { data, error } = await supabase.from('biblioteca_itens').insert(campos).select().single();
  if (error) { console.error(error); throw new Error('Não foi possível salvar. O seu texto continua na tela: tente de novo.'); }
  return data;
}

// Só salva se ninguém mudou o item desde que ele foi aberto
export async function atualizarItem(id, versao, campos) {
  const { data, error } = await supabase.from('biblioteca_itens').update(campos).eq('id', id).eq('atualizado_em', versao).select();
  if (error) { console.error(error); if (error.code === 'P0001') throw new Error(error.message); throw new Error('Não foi possível salvar. O seu texto continua na tela: tente de novo.'); }
  if (!data?.length) throw new Error('Este item foi alterado por outra pessoa depois que você abriu. Copie o que você escreveu, recarregue a página e tente de novo.');
  return data[0];
}

export function conferirArquivo(arquivo) {
  if (!ARQUIVOS[extensao(arquivo.name)]) return 'Este tipo de arquivo não é aceito. Use PDF, Word (.doc ou .docx), PowerPoint (.pptx), TXT, imagem (JPG, PNG ou WebP) ou áudio (MP3, M4A ou OGG).';
  if (arquivo.size > LIMITE_MB * 1024 * 1024) return `O arquivo é maior que ${LIMITE_MB} MB. Guarde no OneDrive e coloque o link aqui.`;
  if (!arquivo.size) return 'O arquivo está vazio.';
  return '';
}

// Envia o novo, grava no item e só então tira o antigo
export async function enviarArquivo(item, arquivo) {
  const problema = conferirArquivo(arquivo);
  if (problema) throw new Error(problema);
  const ext = extensao(arquivo.name);
  const caminho = `${item.id}/${crypto.randomUUID()}.${ext}`;
  const pasta = supabase.storage.from('biblioteca');
  const { error } = await pasta.upload(caminho, arquivo, { contentType: ARQUIVOS[ext], upsert: false });
  if (error) { console.error(error); throw new Error('O arquivo não foi enviado. Confira a internet e tente de novo.'); }
  let salvo;
  try {
    salvo = await atualizarItem(item.id, item.atualizado_em, { arquivo_caminho: caminho, arquivo_nome: arquivo.name.slice(-255) });
  } catch (erro) {
    await pasta.remove([caminho]).catch(() => {}); // não deixa arquivo solto
    throw erro;
  }
  if (item.arquivo_caminho) await pasta.remove([item.arquivo_caminho]).catch((e) => console.error(e));
  return salvo;
}

// Link de download que vale por 5 minutos
export async function linkDoItem(item) {
  const { data, error } = await supabase.storage.from('biblioteca').createSignedUrl(item.arquivo_caminho, 300, { download: item.arquivo_nome || true });
  if (error) throw new Error('Não foi possível baixar o arquivo. Tente de novo.');
  return data.signedUrl;
}

// ---------- Fotos e filtros (supabase/142)
export const MARCAS = {
  planetas: ['Sol', 'Lua', 'Mercúrio', 'Vênus', 'Marte', 'Júpiter', 'Saturno', 'Urano', 'Netuno', 'Plutão', 'Quíron', 'Lilith', 'Asteroides', 'Nodos Lunares', 'Ascendente', 'Roda da Fortuna'],
  signos: ['Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem', 'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes'],
  casas: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
  aspectos: ['Conjunção', 'Sextil', 'Quadratura', 'Trígono', 'Oposição', 'Quincúncio', 'Yod']
};
export const TEMAS = ['Fundamentos da Astrologia', 'Signos', 'Planetas', 'Planetas nos signos', 'Casas', 'Lua', 'Previsões e técnicas', 'Amor e família',
  'Trabalho e dinheiro', 'Autoconhecimento', 'Espiritualidade', 'Saúde e bem-estar', 'Datas e festas', 'Mitos e deuses', 'Cultura e curiosidades'];
const IMAGENS = ['jpg', 'jpeg', 'png', 'webp'];
const pastaFotos = () => supabase.storage.from('biblioteca');

export function conferirFoto(arquivo) {
  return IMAGENS.includes(extensao(arquivo.name)) ? conferirArquivo(arquivo) : `“${arquivo.name}” não é uma foto aceita. Use JPG, PNG ou WebP.`;
}

// Endereços que valem por 1 hora, para mostrar na página: { caminho: endereço }
export async function linksDasFotos(caminhos) {
  if (!caminhos.length) return {};
  const { data, error } = await pastaFotos().createSignedUrls(caminhos, 3600);
  if (error) { console.error(error); return {}; }
  return Object.fromEntries(data.filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
}

// Envia as novas, grava a lista no item e só então apaga as que foram tiradas
export async function salvarFotos(item, ficam, novas) {
  const subiram = [];
  try {
    for (const arquivo of novas) {
      const ext = extensao(arquivo.name), caminho = `${item.id}/${crypto.randomUUID()}.${ext}`;
      const { error } = await pastaFotos().upload(caminho, arquivo, { contentType: ARQUIVOS[ext], upsert: false });
      if (error) { console.error(error); throw new Error('A foto não foi enviada. Confira a internet e tente de novo.'); }
      subiram.push(caminho);
    }
    const salvo = await atualizarItem(item.id, item.atualizado_em, { fotos: [...ficam, ...subiram] });
    const sairam = (item.fotos || []).filter((c) => !ficam.includes(c));
    if (sairam.length) await pastaFotos().remove(sairam).catch((e) => console.error(e));
    return salvo;
  } catch (erro) {
    if (subiram.length) await pastaFotos().remove(subiram).catch(() => {});
    throw erro;
  }
}

// ---------- Trazer um arquivo com muitos textos e fotos de uma vez
export function lerPacote(texto) {
  let p;
  try { p = JSON.parse(texto); } catch { throw new Error('Não consegui ler este arquivo. Confira se é o arquivo da coletânea.'); }
  if (p?.formato !== 'biblioteca-entre-estrelas' || !Array.isArray(p.itens) || !p.itens.length) throw new Error('Este não é o arquivo da coletânea.');
  return p;
}
const paraFoto = (b64) => new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], { type: 'image/jpeg' });

// Quem já está na biblioteca não muda. Se parar no meio, é só repetir: continua de onde parou
export async function trazerPacote(pacote, existentes, aoAndar = () => {}) {
  const jaTem = new Map(existentes.filter((i) => i.origem).map((i) => [i.origem, i]));
  const fila = [...pacote.itens], conta = { novos: 0, repetidos: 0, fotos: 0, falhas: [] };
  let feitos = 0;
  async function um({ fotos = [], ...campos }) {
    let item = jaTem.get(campos.origem);
    if (item && (item.fotos?.length || !fotos.length)) { conta.repetidos++; return; }
    if (!item) { item = await criarItem(campos); conta.novos++; } else conta.repetidos++;
    if (!fotos.length) return;
    const caminhos = [];
    for (const [n, f] of fotos.entries()) {
      const caminho = `${item.id}/livro-${n + 1}.jpg`;
      const { error } = await pastaFotos().upload(caminho, paraFoto(f), { contentType: 'image/jpeg', upsert: false });
      if (error && !/exists|duplicate/i.test(`${error.message} ${error.error || ''}`)) throw new Error(error.message);
      caminhos.push(caminho);
    }
    await atualizarItem(item.id, item.atualizado_em, { fotos: caminhos });
    conta.fotos += caminhos.length;
  }
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let item; (item = fila.shift());) {
      try { await um(item); } catch (e) { console.error(item.origem, e); conta.falhas.push(item.nome); }
      aoAndar(++feitos, pacote.itens.length);
    }
  }));
  return conta;
}

// ---------- Biblioteca única: ligação com os artigos das páginas (supabase/144)
// { paginas: onde esta pessoa pode publicar, artigos: Map(id do artigo → onde está, versão para todos e imagens) }; null = falta o SQL 144
export async function ligacoes() {
  const { data, error } = await supabase.rpc('biblioteca_ligacoes');
  if (error) {
    if (/biblioteca_ligacoes|schema cache|does not exist/i.test(error.message || '')) return null;
    throw new Error('Não foi possível conferir o que já está publicado. Tente de novo.');
  }
  return { paginas: data?.paginas || [], artigos: new Map((data?.artigos || []).map((a) => [a.id, a])) };
}

// Põe o texto na página escolhida. Devolve { pedido, avisada }, como em Minha página
export async function publicarItem(item, cliente, dados) {
  const { data, error } = await supabase.rpc('biblioteca_publicar', { p_item: item, p_cliente: cliente, p_dados: dados });
  if (error) { console.error(error); throw new Error(error.code === 'P0001' ? error.message : 'Não foi possível publicar. O que você escreveu continua na tela: tente de novo.'); }
  const pedido = data?.pedido_id || null;
  return { pedido, avisada: !!pedido && !!(await avisarAprovacao(pedido, 'enviado'))?.enviado };
}
export async function buscarItem(id) {
  const { data, error } = await supabase.from('biblioteca_itens').select('*').eq('id', id).single();
  if (error) throw new Error('Recarregue a página para ver a mudança.');
  return data;
}
export async function baixarFoto(caminho) {
  const { data, error } = await supabase.storage.from('biblioteca').download(caminho);
  if (error) throw new Error('Não foi possível preparar a foto. Tente de novo.');
  return data;
}
