// Sintonia da pessoa (supabase/072): o índice mais recente e as áreas que ela pode explorar.
// Usado na Minha área (só o medidor) e na página Minha Jornada (o cartão completo).
import { supabase, escapar } from './portal.js?v=20261130-foto';
import { situacaoSintonia, SINTONIA, niveisHTML, fotoNivelHTML } from './medidor.js?v=20261220-bussolas';

// Devolve { lista, ultima, anterior, pc, dias } ou null (banco sem a função); lista vazia = nunca fez
export async function minhaSintonia() {
  const { data, error } = await supabase.rpc('minhas_sintonias');
  if (error) return null;
  const lista = data || [];
  const [ultima, anterior] = lista;
  if (!ultima) return { lista, ultima: null };
  const pc = (x) => Math.round((x.pontos / (x.total || 200)) * 100);
  const dias = Math.floor((Date.now() - new Date(ultima.criado_em)) / 86400000);
  return { lista, ultima, anterior, pc: pc(ultima), pcAnterior: anterior ? pc(anterior) : null, dias };
}

// O cartão completo: índice, áreas a explorar (sem entregar o gabarito), evolução e quando refazer
export async function desenharSintonia(cartao, s) {
  if (!cartao || !s) return;
  if (!s.ultima) {
    cartao.innerHTML = `<h2>✨ Sintonia</h2>
      <p>Já fez a sua <strong>avaliação completa de autoconhecimento</strong>? São 12 situações do dia a dia e, no fim, você descobre o seu Índice de Sintonia.</p>
      <a class="botao" href="sintonia/">Fazer a minha avaliação</a>`;
    cartao.hidden = false;
    return;
  }
  const { ultima, anterior } = s;
  const banco = await fetch('data/sintonia.json').then((r) => r.json()).catch(() => null);
  const grupos = [];
  for (const q of banco?.perguntas || []) {
    let g = grupos.find((x) => x.planeta === q.planeta);
    if (!g) grupos.push(g = { planeta: q.planeta, area: q.area, pontos: 0, max: 0 });
    g.max += q.pontos; const r = ultima.respostas?.[q.id]; g.pontos += typeof r?.pontos === 'number' ? r.pontos : r?.sintonia ? q.pontos : 0;
  }
  const faltam = 90 - s.dias;
  const data1 = new Date(ultima.criado_em).toLocaleDateString('pt-BR');
  const total = ultima.total || 200;
  const explorar = grupos.filter((g) => g.pontos < g.max);
  const nivel = situacaoSintonia(s.pc);
  cartao.innerHTML = `<h2>✨ Sua Sintonia: ${SINTONIA[nivel].icone} ${SINTONIA[nivel].nome}</h2>
    <div class="s-linha">${fotoNivelHTML(nivel)}
      <div class="s-indice"><small>Índice de Sintonia</small><b>${s.pc}%</b></div>
      <div class="s-areas">${explorar.length ? `<small class="suave" style="display:flex;justify-content:space-between;gap:.5rem;margin-bottom:.3rem"><span>O que você pode explorar</span><span>sintonia nesta área</span></small>${explorar.map((g) => { const p = Math.round((g.pontos / g.max) * 100);
        return `<div class="s-area"><span>${escapar(g.area)}</span><strong>${p}%</strong><i><span style="width:${p}%"></span></i></div>`; }).join('')}`
        : '<p style="margin:0">Você está em sintonia em todas as áreas da avaliação. ✨</p>'}</div>
    </div>
    <p class="suave" style="margin:.9rem 0 .6rem">Avaliação feita em ${data1}${anterior ? ` · antes: ${s.pcAnterior}%, agora: ${s.pc}%` : ''}.${anterior && ultima.pontos > anterior.pontos ? ' Você cresceu! ✨' : ''}
      ${ultima.pontos < total ? `Faltam <strong>${100 - s.pc}%</strong> para a sintonia plena.` : 'Sintonia plena!'}</p>
    ${faltam > 0 ? `<p class="suave" style="margin:0">Refaça daqui a ${faltam} ${faltam === 1 ? 'dia' : 'dias'} para ver a sua evolução.</p>`
      : '<a class="botao" href="sintonia/">Refazer a avaliação e ver a minha evolução</a>'}
    ${niveisHTML('sintonia', nivel)}`;
  cartao.hidden = false;
}
