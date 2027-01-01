// Sintonia da pessoa (supabase/072): o índice mais recente e as áreas que ela pode explorar.
// Um cartão em pontos (o percentual fica só na avaliação, em sintonia/): resumido na Minha área e completo na Minha Jornada.
import { supabase, escapar } from './portal.js?v=20261130-foto';
import { situacaoSintonia, SINTONIA, niveisHTML, fotoNivelHTML } from './medidor.js?v=20270101-jornada-pc';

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

// Os pontos que contam na Jornada: percentual × 2, a mesma conta do banco (supabase/091)
const pontosDe = (pc) => pc * 2;

// O cartão: pontos, áreas a explorar (sem entregar o gabarito), evolução e quando refazer
export async function desenharSintonia(cartao, s, { resumo = false } = {}) {
  if (!cartao || !s) return;
  if (!s.ultima) {
    cartao.innerHTML = `<h2>✨ Sintonia</h2>
      <p>Já fez a sua <strong>avaliação completa de autoconhecimento</strong>? São 12 situações do dia a dia e, no fim, você descobre o seu Índice de Sintonia. Ele vale até 200 pontos na sua Jornada.</p>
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
  const meus = pontosDe(s.pc), restam = 200 - meus;
  // Primeiro a área em que dá para ganhar mais pontos
  const explorar = grupos.filter((g) => g.pontos < g.max).sort((a, b) => (b.max - b.pontos) - (a.max - a.pontos));
  const nivel = situacaoSintonia(s.pc);
  cartao.innerHTML = `<h2>✨ Sua Sintonia: ${SINTONIA[nivel].icone} ${SINTONIA[nivel].nome}</h2>
    <div class="s-linha">${fotoNivelHTML(nivel)}
      <div class="s-indice"><small>Seus pontos</small><b>${meus}</b><small>de 200</small></div>
      <div class="s-areas">${explorar.length ? `<small class="suave" style="display:flex;justify-content:space-between;gap:.5rem;margin-bottom:.3rem"><span>O que você pode explorar</span><span>seus pontos</span></small>${explorar.map((g) => { const p = Math.round((g.pontos / g.max) * 100);
        return `<div class="s-area"><span>${escapar(g.area)}</span><strong>${Math.round(g.pontos)} de ${g.max}</strong><i><span style="width:${p}%"></span></i></div>`; }).join('')}`
        : '<p style="margin:0">Você está em sintonia em todas as áreas da avaliação. ✨</p>'}</div>
    </div>
    <p class="suave" style="margin:.9rem 0 .6rem">Avaliação feita em ${data1}${anterior ? ` · antes: ${pontosDe(s.pcAnterior)} pontos, agora: ${meus}` : ''}.${anterior && ultima.pontos > anterior.pontos ? ' Você cresceu! ✨' : ''}
      ${restam > 0 ? `Ainda dá para ganhar <strong>${restam} pontos</strong>: observe como você age nessas áreas no dia a dia, começando pela primeira da lista.` : 'Sintonia plena!'}</p>
    ${faltam > 0 ? `<p class="suave" style="margin:0">Refaça daqui a ${faltam} ${faltam === 1 ? 'dia' : 'dias'} para ver a sua evolução. Estes pontos contam na sua Jornada todo mês.</p>`
      : '<p class="suave" style="margin:0 0 .6rem">A avaliação passou dos 90 dias, e por isso estes pontos não estão contando na sua Jornada. Refaça para voltar a contar.</p><a class="botao" href="sintonia/">Refazer a avaliação e ver a minha evolução</a>'}
    ${resumo ? '<p style="margin:.7rem 0 0"><a href="minha-jornada.html#sintonia">Ver o que significa cada nível</a></p>' : niveisHTML('sintonia', nivel)}`;
  cartao.hidden = false;
}
