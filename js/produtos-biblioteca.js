// Os produtos na Biblioteca (Felipe, 31/12/2026): a página de cada produto também é uma publicação.
// Nada é copiado: o texto vem da tabela "produtos", a mesma que o site lê. Corrigir aqui muda a página na hora.
// Preço, datas e venda não se mexem por aqui.
import { supabase, imagemProduto } from './portal.js?v=20261130-foto';

export const CAMPOS_DO_PRODUTO = { nome: 160, slogan: 200, descricao: 600, pagina: 20000 };
const TIPOS_DO_SITE = { live: 'Live', aula: 'Aula', produto: 'Análise', vivencia: 'Vivência', formacao: 'Para profissionais', ferramenta: 'Comece agora', acompanhamento: 'Acompanhamento' };
// Sem tema aqui, o produto novo aparece como "sem tema"
const TEMA_DE = {
  'Autoconhecimento': ['mapa-da-vida', 'mapa-da-vida-resumido', 'mapa-do-ano', 'quem-voce-e', 'sintonia', 'nova', 'tema-do-ano-2027', 'crianca-interior', 'ciclos-de-amadurecimento', 'mandala', 'ascendente', 'membro-fundador',
    'comunidade-mensal', 'comunidade-anual', 'horas-de-acompanhamento', 'acompanhamento-em-grupo'],
  'Amor e família': ['como-voce-ama', 'compatibilidade', 'libido', 'mapa-infantil'],
  'Trabalho e dinheiro': ['carreira-e-trabalho', 'dinheiro', 'mudancas-no-trabalho', 'periodos-propicios', 'hoje'],
  'Espiritualidade': ['oracao-do-mapa', 'talisma', 'vidas-passadas', 'leitura-de-runas-com-a-mara', 'santa-ceia'],
  'Datas e festas': ['natal-2026', 'arvore-de-natal-com-raizes', 'noites-santas', 'reflexao-de-natal'],
  'Previsões e técnicas': ['efemerides', 'lua-fora-de-curso'],
  'Fundamentos da Astrologia': ['formacao-astrologia', 'software-astrologas'],
  'Saúde e bem-estar': ['livro-mara-digital']
};
const DA_MARA = ['leitura-de-runas-com-a-mara']; // escrito por ela, em primeira pessoa
// Estes têm página própria, desenhada à parte: o texto é lido de lá e só se corrige lá
const PAGINA_PROPRIA = { 'membro-fundador': 'convite/', 'comunidade-mensal': 'comunidade/', 'comunidade-anual': 'comunidade/' };

const limpar = (t) => String(t || '').replace(/\r\n?/g, '\n').trim();
export function itemDoProduto(p, textoProprio = '') {
  const propria = PAGINA_PROPRIA[p.slug], imagem = imagemProduto(p.slug) || (propria === 'comunidade/' ? 'images/comunidade/constelacao-de-pessoas.webp' : '');
  return {
    id: `produto-${p.id}`, tipo: 'produto', produto: p, propria: !!propria, nome: p.slug === 'horas-de-acompanhamento' ? 'Horas de Acompanhamento' : p.nome,
    texto: [p.slogan, p.descricao, p.pagina, textoProprio].map(limpar).filter(Boolean).join('\n\n'),
    tema: Object.keys(TEMA_DE).find((t) => TEMA_DE[t].includes(p.slug)) || '',
    autoria: DA_MARA.includes(p.slug) ? 'Mara Muniz' : 'Equipe Entre Estrelas',
    situacao: p.ativo ? 'usado' : 'guardado', data: null, criado_em: p.criado_em, link: '', observacao: '',
    imagens: imagem ? [imagem] : [],
    pagina: p.ativo ? propria || `produto.html?p=${encodeURIComponent(p.slug)}` : '',
    rotulo: propria ? 'Acesso à comunidade' : `${TIPOS_DO_SITE[p.tipo] || 'Produto'}${p.status === 'em_breve' ? ' · em breve' : ''}`
  };
}

async function textoDaPaginaPropria(endereco) {
  const r = await fetch(endereco);
  if (!r.ok) return '';
  const h = new DOMParser().parseFromString(await r.text(), 'text/html'), dentro = h.querySelector('main') || h.body;
  const fora = (e) => { const x = e.closest('[hidden],nav,footer,form,template,noscript'); return !!x && x !== dentro && dentro.contains(x); };
  return [...dentro.querySelectorAll('h1,h2,h3,p,li,summary')]
    .filter((e) => !fora(e) && !(/^(H3|P)$/.test(e.tagName) && e.closest('li')))
    .map((e) => { e.querySelectorAll('h3,strong,br').forEach((x) => x.after(' ')); return [e.tagName, e.textContent.replace(/\s+/g, ' ').trim()]; })
    .filter(([, t]) => t).map(([tag, t]) => (/^H|SUMMARY/.test(tag) ? `## ${t}` : tag === 'LI' ? `- ${t}` : t)).join('\n\n');
}

export async function carregarProdutos() {
  const [{ data, error }, admin] = await Promise.all([supabase.from('produtos').select('*').order('ordem'), supabase.rpc('sou_admin')]);
  if (error) throw error;
  const enderecos = [...new Set(data.map((p) => p.ativo && PAGINA_PROPRIA[p.slug]).filter(Boolean))];
  const proprios = Object.fromEntries(await Promise.all(enderecos.map(async (e) => [e, await textoDaPaginaPropria(e).catch(() => '')])));
  return { podeEditar: admin.data === true, // 4 e 8 horas são quantidades do mesmo produto: a Biblioteca mostra só um (a página é uma só)
    itens: data.filter((p) => !/^horas-de-acompanhamento-\d+h$/.test(p.slug)).map((p) => itemDoProduto(p, p.ativo ? proprios[PAGINA_PROPRIA[p.slug]] : '')) };
}

// Só vai o que mudou. Se outra pessoa mexeu no mesmo produto enquanto isso, avisa em vez de apagar
export async function salvarProduto(item, valores) {
  const antes = item.produto, mudou = Object.keys(CAMPOS_DO_PRODUTO).filter((c) => c in valores && limpar(valores[c]) !== limpar(antes[c]));
  if (!mudou.length) return item;
  const { data: agora, error: e1 } = await supabase.from('produtos').select('*').eq('id', antes.id).single();
  if (e1) throw new Error('Não foi possível ler o produto. Confira a internet e tente de novo.');
  if (mudou.some((c) => (agora[c] || '') !== (antes[c] || ''))) throw new Error('Este texto foi mudado por outra pessoa agora há pouco. Copie o que você escreveu e recarregue a Biblioteca.');
  const { data, error } = await supabase.from('produtos').update(Object.fromEntries(mudou.map((c) => [c, limpar(valores[c]) || null]))).eq('id', antes.id).select('*').single();
  if (error || !data) throw new Error('Não foi possível salvar. Só a administração corrige os produtos.');
  const novo = itemDoProduto(data);
  return novo.propria ? { ...novo, texto: item.texto } : novo;
}
