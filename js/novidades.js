// Novidades (supabase/106): o que é comum à página dos membros (novidades.html), à da equipe
// (novidades-equipe.html), ao cartão da Minha área, a "Vídeos e textos" e ao Painel.
import { supabase, escapar } from './portal.js?v=20261130-foto';

export { supabase, escapar };

export const PUBLICOS = { membros: 'Membros', equipe: 'Equipe e especialistas' };

const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const dataCurta = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
export const mesAno = (iso) => maiuscula(new Date(`${iso.slice(0, 7)}-15T12:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }));
export const hojeISO = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

// Falta rodar o SQL 106 no banco?
export const faltaSQL = (erro) => /does not exist|schema cache|Could not find the (function|table)/i.test(erro?.message || '');

export async function rpcNovidades(nome, parametros) {
  const { data, error } = await supabase.rpc(nome, parametros);
  if (error) throw error;
  return data;
}

// A segurança do banco decide o que cada pessoa recebe; o filtro aqui é só para separar as telas.
export async function listarNovidades({ publico = null, situacao = null } = {}) {
  const lista = [];
  for (let de = 0; ; de += 500) {
    let q = supabase.from('novidades').select('*').order('dia', { ascending: false }).order('criado_em').order('id').range(de, de + 499);
    if (publico) q = q.eq('publico', publico);
    if (situacao) q = q.eq('situacao', situacao);
    const { data, error } = await q;
    if (error) throw error;
    lista.push(...data);
    if (data.length < 500) return lista;
  }
}

export const paragrafos = (texto) => String(texto || '').trim().split(/\n\s*\n/).filter(Boolean)
  .map((p) => `<p>${escapar(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');

export function htmlNovidade(n, { nova = false } = {}) {
  const fora = /^https:\/\//.test(n.link);
  return `<article class="nov${nova ? ' nov--nova' : ''}">
    <p class="nov-data"><time datetime="${escapar(n.dia)}">${escapar(dataCurta(n.dia))}</time>${nova ? ' <span class="nov-selo">Nova</span>' : ''}</p>
    <h3>${escapar(n.titulo)}</h3>
    ${paragrafos(n.texto)}
    ${n.link ? `<p class="nov-link"><a class="botao botao-leve botao-pequeno" href="${escapar(n.link)}"${fora ? ' target="_blank" rel="noopener"' : ''}>${escapar(n.link_texto || 'Ver a página')}</a></p>` : ''}
  </article>`;
}

// Da mais nova para a mais antiga, um bloco por mês
export function htmlPorMes(lista, { desde = null } = {}) {
  const meses = new Map();
  for (const n of lista) {
    const chave = n.dia.slice(0, 7);
    if (!meses.has(chave)) meses.set(chave, []);
    meses.get(chave).push(n);
  }
  return [...meses].map(([mes, itens]) => `<section class="nov-mes" aria-labelledby="mes-${mes}">
    <h2 id="mes-${mes}">${escapar(mesAno(mes))} <span>${itens.length} ${itens.length === 1 ? 'novidade' : 'novidades'}</span></h2>
    <div class="nov-linha">${itens.map((n) => htmlNovidade(n, { nova: Boolean(desde && n.publicada_em && new Date(n.publicada_em) > new Date(desde)) })).join('')}</div>
  </section>`).join('');
}

// Lê o rascunho da semana (conteudo/novidades/AAAA-MM-DD.md). Formato:
//   ## MEMBROS   ou   ## EQUIPE
//   ### Título da novidade
//   Data: 2026-12-18
//   Link: minha-jornada.html
//   Botão: Ver a minha Jornada
//   (linha em branco e o texto)
// Qualquer outro título com ## (ex.: ## ANOTAÇÕES) é ignorado.
// Também aceita o texto copiado do arquivo já formatado, que perde os sinais ## e pode juntar Data, Link e Botão.
function devolverSinais(texto) {
  if (/^#{2,3}\s/m.test(texto)) return texto;
  const linhas = texto.split('\n').flatMap((l) => (/^\s*data\s*:/i.test(l) ? l.trim().split(/\s+(?=(?:link|bot[aã]o)\s*:)/i) : [l.trim()]));
  let anterior = -1; // última linha com texto: antes de "Data:" ela é o título
  linhas.forEach((l, i) => {
    if (/^(membros|equipe|anota[cç][oõ]es)$/i.test(l)) linhas[i] = `## ${l}`;
    else if (/^data\s*:/i.test(l) && anterior >= 0 && !linhas[anterior].startsWith('#')) linhas[anterior] = `### ${linhas[anterior]}`;
    if (l) anterior = i;
  });
  return linhas.join('\n');
}
export function lerRascunho(texto) {
  const itens = [];
  let publico = null, atual = null, noTexto = false;
  for (const linha of devolverSinais(String(texto || '').replace(/\r/g, '')).split('\n')) {
    const secao = linha.match(/^##\s+([^#].*)$/);
    if (secao) { publico = /membros/i.test(secao[1]) ? 'membros' : /equipe/i.test(secao[1]) ? 'equipe' : null; atual = null; continue; }
    if (!publico) continue;
    const titulo = linha.match(/^###\s+(.+)$/);
    if (titulo) { atual = { publico, titulo: titulo[1].trim(), dia: '', link: '', link_texto: '', texto: '' }; noTexto = false; itens.push(atual); continue; }
    if (!atual) continue;
    const campo = noTexto ? null : linha.match(/^(data|link|bot[aã]o)\s*:\s*(.*)$/i);
    if (campo) {
      const nome = campo[1].toLowerCase(), valor = campo[2].trim();
      if (nome === 'data') {
        const br = valor.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
        atual.dia = br ? `${br[3]}-${br[2].padStart(2, '0')}-${br[1].padStart(2, '0')}` : (/^\d{4}-\d{2}-\d{2}$/.test(valor) ? valor : '');
      } else if (nome === 'link') atual.link = valor.replace(/^https?:\/\/(www\.)?entreestrelas\.com\/?/i, '').replace(/^\/+/, '');
      else atual.link_texto = valor;
      continue;
    }
    if (/^\s*---+\s*$/.test(linha)) continue;
    if (linha.trim()) noTexto = true;
    atual.texto += `${linha}\n`;
  }
  return itens.map((i) => ({ ...i, texto: i.texto.trim() }));
}

// Palavras que não entram no texto dos membros (regras da casa). Só avisa, não impede.
const EVITAR = /(?<![\p{L}])(gr[aá]tis|gratuit[oa]s?|gamifica\p{L}*|luas?|signos?|ascendentes?|revolu[cç][aã]o solar|planetas?|hor[oó]scopos?|astrolog\p{L}*|astr[oó]log\p{L}*|mapa astral|supabase|sql|github|deploy|banco de dados)(?![\p{L}])/giu;
export const palavrasAEvitar = (texto) => [...new Set((String(texto || '').match(EVITAR) || []).map((p) => p.toLowerCase()))];
