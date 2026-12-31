// A página Hoje como publicação (Felipe, 31/12/2026): o texto que saiu em cada data, como estava naquela data.
// Os textos se revezam, mas cada troca é uma publicação. As datas vêm do calendário (calendario/lua.json) e os textos,
// das versões guardadas no banco (supabase/147): melhorar um texto vale dali para a frente e não muda o passado.
import { FILTROS, FASES, aplicarAjustes, textosEmVigor, carregarCeu, diaISO } from './hoje.js?v=20261231-versoes';
import { supabase, textosDosFiltros, postsDasColunas } from './portal.js?v=20261130-foto';

const SIGNOS = ['Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem', 'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes'];
const DIA = 86400000;
const blocos = (lista) => lista.filter(([, t]) => t).map(([r, t]) => (r ? `${r}: ${t}` : t)).join('\n');

const textoDoFiltro = (f, quem) => blocos([[quem, `Filtro do ${f.voce}`], ['', f.comoEsta], ['Como fazer', f.dica], ['Espelho', f.espelho],
  ['Versão divertida', f.divertido && `Modo ${f.apelido}. ${f.divertido.comoEsta} ${f.divertido.dica} ${f.divertido.espelho}`]]);
// Cada troca: { chave, desde, ate, item(textos) → { nome, texto } }
function trocas({ mudancas, fases }, agora) {
  const lista = [];
  mudancas.forEach((m, n) => {
    const i = FILTROS.indexOf(m.filtro);
    lista.push({ chave: 'filtro', desde: m.entra, ate: mudancas[n + 1]?.entra, signos: [SIGNOS[i]],
      item: (t) => ({ nome: `Filtro do ${t.filtros[i].voce} (Lua em ${SIGNOS[i]})`, texto: [textoDoFiltro(t.filtros[i], 'Atendimento ao público'), textoDoFiltro(t.sala[i], 'Sala de aula')].join('\n\n') }) });
  });
  fases.forEach((f, n) => {
    lista.push({ chave: 'fase', desde: f.em, ate: fases[n + 1]?.em, signos: [],
      item: (t) => { const x = t.fases[f.tipo], v = t.negociar[f.tipo]; return { nome: x.titulo ? `Fase ${x.titulo} (${FASES[f.tipo].nome})` : `Fase do ciclo (${FASES[f.tipo].nome})`,
        texto: [blocos([['Favorece', x.favorece], ['', x.dica]]), blocos([['Vendas e negociações', v.titulo], ['', v.porque], ['O que fazer', v.dica], ['Espelho', v.espelho],
          ['Versão divertida', v.divertido && `${v.divertido.titulo}. ${v.divertido.dica} ${v.divertido.espelho}`]])].join('\n\n') }; } });
    if (f.tipo === 'nova') lista.push({ chave: 'recarga', desde: f.em, ate: new Date(f.em.getTime() + DIA), signos: [],
      item: (t) => t.recarga && { nome: `${t.recarga.titulo} (Lua nova)`, texto: t.recarga.texto } });
  });
  return lista.filter((x) => x.desde <= agora && x.ate);
}

// versoes: [{ desde, textos }], da mais antiga para a mais nova
export function publicadoEmHoje(ceu, versoes, agora = new Date()) {
  const vs = versoes.map((v) => ({ textos: v.textos, desde: new Date(v.desde) })).sort((a, b) => a.desde - b.desde);
  const itens = [];
  for (const t of trocas(ceu, agora)) {
    // O texto mudou no meio do período: as duas versões aparecem, cada uma na sua data
    const partes = [];
    vs.forEach((v, n) => {
      const de = new Date(Math.max(v.desde, t.desde)), ate = new Date(Math.min(vs[n + 1]?.desde ?? Infinity, t.ate)), x = de < ate && de <= agora && t.item(v.textos);
      if (!x) return;
      const antes = partes.at(-1);
      if (antes && antes.nome === x.nome && antes.texto === x.texto) antes.ate = ate; else partes.push({ ...x, de, ate });
    });
    const atual = t.item(vs.at(-1)?.textos || {}) || {};
    for (const p of partes) itens.push({ id: `hoje-${t.chave}-${p.de.toISOString()}`, nome: p.nome, texto: p.texto, tipo: 'hoje', tema: 'Lua', autoria: 'Equipe Entre Estrelas', situacao: 'usado',
      data: diaISO(p.de), criado_em: p.de.toISOString(), desde: p.de, ate: p.ate, mudouDepois: p.texto !== atual.texto || p.nome !== atual.nome, planetas: ['Lua'], signos: t.signos });
  }
  return itens;
}

// Os vídeos das colunas da página Hoje: cada um é único e tem a sua data
const COLUNISTAS = { publico: 'Ana Lia Vandoni' };
export const videosDeHoje = (posts, agora = new Date()) => (posts || []).filter((p) => (p.status ?? 'publicado') === 'publicado' && p.dia <= diaISO(agora) && (p.youtube || p.instagram || p.tiktok || p.texto))
  .map((p) => ({ id: `hoje-video-${p.coluna}-${p.dia}`, nome: p.titulo || `Vídeo de ${p.dia.split('-').reverse().join('/')}`, texto: p.texto || '', link: p.youtube || p.instagram || p.tiktok || '', video: true,
    tipo: 'hoje', tema: '', autoria: COLUNISTAS[p.coluna] || 'Equipe Entre Estrelas', situacao: 'usado', data: p.dia, criado_em: `${p.dia}T12:00:00.000Z`, planetas: [], signos: [] }));

// Tudo o que já saiu na página Hoje. null = falta rodar o SQL 147
export async function carregarHojePublicado() {
  const ler = () => supabase.from('hoje_versoes').select('desde, textos').order('desde');
  let { data, error } = await ler();
  if (error) return null;
  const [ceu, ajustes, posts] = await Promise.all([carregarCeu(), textosDosFiltros(), postsDasColunas()]);
  // Rede de segurança: se o texto no ar está diferente da última versão, guarda agora (o banco ignora o que é igual)
  if (ajustes) { aplicarAjustes(ajustes); const { data: novo } = await supabase.rpc('guardar_versao_de_hoje', { p_textos: textosEmVigor() }); if (novo) ({ data } = await ler()); }
  return [...publicadoEmHoje(ceu, data || []), ...videosDeHoje(posts)];
}
