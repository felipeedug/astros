// Nova na página da comunidade (Felipe, 31/12/2026): os três artigos mais novos, logo depois da abertura.
// O HTML já traz três artigos escritos; este arquivo troca pelos mais novos. Se o banco não responder, eles ficam.
// O primeiro é o mais novo de todos; depois, o mais novo de cada outra pessoa, para a capa não ficar com uma só.
import { supabase, escapar, textosDaEspecialista } from './paginas-especialistas.js?v=20261229-artigos';

const lista = document.querySelector('[data-nova-lista]');
const data = (d) => d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: 'numeric', month: 'long' });

async function atualizar() {
  const [{ data: pessoas, error }, paginas] = await Promise.all([
    supabase.rpc('paginas_das_especialistas'),
    fetch('../artigos/lista.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
  ]);
  if (error) return;
  const artigos = (await Promise.all((pessoas || []).map(async (pessoa) => (await textosDaEspecialista(pessoa.endereco).catch(() => []) || [])
    .filter((t) => t.texto_dia)
    .map((t) => ({ id: t.id, pessoa, data: new Date(t.publicado_em), titulo: t.titulo_dia || t.titulo, imagem: t.imagem_dia_url || (t.imagem_no_dia ? t.imagem_url : null) })))))
    .flat().sort((a, b) => b.data - a.data);
  const comImagem = artigos.filter((a) => a.imagem);
  const umPorPessoa = comImagem.filter((a, i) => comImagem.findIndex((x) => x.pessoa === a.pessoa) === i);
  const escolhidos = [...new Set([...umPorPessoa, ...comImagem])].slice(0, 3).sort((a, b) => b.data - a.data);
  if (escolhidos.length < 3) return;
  lista.innerHTML = escolhidos.map((a) => {
    const link = paginas[a.id] ? `../artigos/${paginas[a.id]}/` : `../especialista.html?e=${encodeURIComponent(a.pessoa.endereco)}&leitura=todos#texto-${a.id}`;
    return `<li><a href="${escapar(link)}"><img src="${escapar(a.imagem)}" alt="" loading="lazy"><span><small>${escapar(a.pessoa.nome)} · ${data(a.data)}</small><strong>${escapar(a.titulo)}</strong></span></a></li>`;
  }).join('');
  document.querySelector('[data-nova-titulo]').textContent = artigos[0].titulo;
}
if (lista) atualizar().catch(() => {});
