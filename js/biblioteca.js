// Biblioteca da Mara: leitura e gravação (página biblioteca.html, supabase/057).
// Quem protege é o banco: só entra quem está em biblioteca_acessos.
import { supabase } from './portal.js?v=20261130-filtros';

export const TIPOS = {
  vivencia: '🌿 Vivência', analise: '🔎 Análise', cartao: '💌 Cartão', publicacao: '📣 Publicação',
  aula: '🎓 Aula', livro: '📖 Livro', exercicio: '🧘 Exercício', outro: '📁 Outro'
};
export const SITUACOES = { guardado: 'Guardado', revisar: 'Para revisar', pronto: 'Pronto para usar', usado: 'Já usado', arquivado: 'Arquivado' };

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
  if (error) { console.error(error); throw new Error('Não foi possível salvar. O seu texto continua na tela: tente de novo.'); }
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
