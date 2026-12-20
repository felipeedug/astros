// Painel (admin.html): Pontos da comunidade (supabase/091).
// • Ganhadores de cada mês fechado (as 3 maiores médias; quem ganhou passa a vez por 3 meses)
// • Ranking de agora (média dos últimos 3 meses fechados)
// • Quem está abaixo do ideal (inclui quem não fez o Sintonia nos últimos 90 dias)
import { supabase, escapar } from './portal.js?v=20261130-foto';
import { NA_ROTA } from './medidor.js?v=20261220-rota90';

const cartao = document.querySelector('#cartao-pontos-admin');
const $ = (s) => cartao.querySelector(s);
const num = (v) => Math.round(Number(v) || 0).toLocaleString('pt-BR');
const mesAno = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
const zap = (t) => { let n = String(t || '').replace(/\D/g, ''); if (n.length === 10 || n.length === 11) n = '55' + n; return n; };
const contato = (p) => [
  zap(p.whatsapp) ? `<a href="https://wa.me/${zap(p.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>` : '',
  p.email ? `<a href="mailto:${escapar(p.email)}">${escapar(p.email)}</a>` : ''
].filter(Boolean).join(' · ');
const sintonia = (p) => (p.sintonia_indice == null ? '<span class="selo selo-cinza">sem Sintonia</span>'
  : `${num(p.sintonia_indice)}%${p.sintonia_valida ? '' : ' <span class="selo selo-cinza">vencido</span>'}`);

const tabela = (cabecalho, linhas) => `<div class="tabela-wrap"><table class="pc-tabela"><thead><tr>${cabecalho.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${linhas.join('')}</tbody></table></div>`;

async function rpc(nome) {
  const { data, error } = await supabase.rpc(nome);
  if (error) throw error;
  return data || [];
}

// Prêmios de cada mês, um por posição (tabela pontos_premios, supabase/093). Sem a tabela: segue sem a coluna.
let premios = [];
async function carregarPremios() {
  try { const { data, error } = await supabase.from('pontos_premios').select('mes, posicao, premio'); premios = error ? [] : (data || []); }
  catch { premios = []; }
}
const premioDe = (mes, posicao) => premios.find((p) => p.mes === mes && Number(p.posicao) === Number(posicao))?.premio || '';

function desenharGanhadores(lista) {
  if (!lista.length) {
    $('#pt-ganhadores').innerHTML = '<p class="suave">Ainda nenhum mês fechado. Os primeiros ganhadores saem quando dezembro de 2026 fechar (1º de janeiro).</p>';
    return;
  }
  const meses = [...new Set(lista.map((g) => g.mes))];
  $('#pt-ganhadores').innerHTML = meses.map((m) => `<h4 style="margin:.8rem 0 .3rem;text-transform:capitalize">${escapar(mesAno(m))}</h4>`
    + tabela(['', 'Nome', 'Média', 'Prêmio', 'Contato'], lista.filter((g) => g.mes === m).map((g) =>
      `<tr><td>${['🥇', '🥈', '🥉'][g.posicao - 1] || `${g.posicao}º`}</td><td>${escapar(g.nome)}</td><td><strong>${num(g.media)}</strong></td><td>${escapar(premioDe(g.mes, g.posicao)) || '<span class="suave">a definir</span>'}</td><td>${contato(g)}</td></tr>`))).join('');
}

// Jornada em %: média ÷ ideal, igual à Minha área. O ideal vem do próprio ranking (média + o que falta).
// 50 = _perto_percentual da tabela pontos_regras: se mudar lá, mudar aqui também.
const PERTO = 50;
const idealDe = (lista) => { const p = lista.find((x) => Number(x.falta) > 0); return p ? Math.round(Number(p.media) + Number(p.falta)) : 250; };
const nivelDe = (pc) => (pc >= NA_ROTA ? 'Na rota' : pc >= PERTO ? 'Voltando para a rota' : 'Fora da rota');
let rankingAtual = [];

function desenharRanking(lista) {
  rankingAtual = lista;
  $('#pt-baixar').hidden = !lista.length;
  if (!lista.length) { $('#pt-ranking').innerHTML = '<p class="suave">Nenhum membro participando ainda.</p>'; return; }
  const ideal = idealDe(lista), pc = (p) => Number(p.media) * 100 / ideal;
  const media = lista.reduce((s, p) => s + Number(p.media), 0) / lista.length;
  const quantos = (nivel) => lista.filter((p) => nivelDe(pc(p)) === nivel).length;
  $('#pt-ranking').innerHTML = `<p style="margin:.2rem 0 .4rem">Jornada média: <strong>${Math.floor(media * 100 / ideal)}% do ideal</strong> · ${num(media)} de ${num(ideal)} pontos · ${lista.length} ${lista.length === 1 ? 'membro' : 'membros'}</p>
    <p class="suave" style="margin:0 0 .7rem;font-size:.88rem">★ Na rota: <strong>${quantos('Na rota')}</strong> · ↗ Voltando para a rota: <strong>${quantos('Voltando para a rota')}</strong> · 🧭 Fora da rota: <strong>${quantos('Fora da rota')}</strong></p>`
    + tabela(['#', 'Nome', 'Jornada', 'Média', 'Mês atual (parcial)', 'Sintonia', 'Falta para o ideal'], lista.map((p) =>
    `<tr><td>${p.posicao}º</td><td>${escapar(p.nome)}</td><td><strong>${Math.floor(pc(p))}%</strong><br><span class="suave">${nivelDe(pc(p))}</span></td><td>${num(p.media)}</td><td>${num(p.mes_atual)}</td><td>${sintonia(p)}</td><td>${Number(p.falta) > 0 ? num(p.falta) : '✓ no ideal'}</td></tr>`));
}

// Planilha do ranking (abre no Excel: ponto e vírgula e acentos certos)
function planilhaRanking(lista) {
  const ideal = idealDe(lista);
  // Nome ou telefone que comece com = + - @ viraria fórmula no Excel: o apóstrofo evita
  const cel = (v) => `"${String(v ?? '').replace(/^(?=[=+\-@])/, "'").replace(/"/g, '""')}"`;
  const pcDe = (p) => Number(p.media) * 100 / ideal;
  return '\ufeff' + [['Posição', 'Nome', 'E-mail', 'WhatsApp', 'Jornada (%)', 'Nível', 'Média (pontos)', 'Mês atual, parcial (pontos)', 'Falta para o ideal (pontos)', 'Sintonia (%)', 'Sintonia feito em', 'Sintonia vale'],
    ...lista.map((p) => [p.posicao, p.nome, p.email, p.whatsapp, Math.floor(pcDe(p)), nivelDe(pcDe(p)), Math.round(p.media), Math.round(p.mes_atual), Math.round(p.falta),
      p.sintonia_indice == null ? '' : Math.round(p.sintonia_indice), p.sintonia_em ? new Date(p.sintonia_em).toLocaleDateString('pt-BR') : '',
      p.sintonia_indice == null ? 'não fez' : p.sintonia_valida ? 'sim' : 'vencido'])].map((l) => l.map(cel).join(';')).join('\n');
}
cartao?.querySelector('#pt-baixar')?.addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([planilhaRanking(rankingAtual)], { type: 'text/csv;charset=utf-8' }));
  link.download = `jornada-${new Date().toLocaleDateString('sv-SE')}.csv`; link.click();
});

function desenharAbaixo(lista) {
  if (!lista.length) { $('#pt-abaixo').innerHTML = '<p class="suave">Todo mundo está no ideal. 🌟</p>'; return; }
  $('#pt-abaixo').innerHTML = `<p class="suave" style="font-size:.85rem">${lista.length} ${lista.length === 1 ? 'pessoa' : 'pessoas'}.</p>`
    + tabela(['Nome', 'Média', 'Falta', 'Sintonia', 'Contato'], lista.map((p) =>
      `<tr><td>${escapar(p.nome)}</td><td>${num(p.media)}</td><td>${num(p.falta)}</td><td>${sintonia(p)}</td><td>${contato(p)}</td></tr>`));
}

async function iniciar() {
  if (!cartao) return;
  try {
    const [ganhadores, ranking, abaixo] = await Promise.all([
      rpc('adm_ganhadores_pontos'), rpc('adm_ranking_pontos'), rpc('adm_abaixo_do_ideal'), carregarPremios()
    ]);
    cartao.hidden = false;
    desenharGanhadores(ganhadores);
    desenharRanking(ranking);
    desenharAbaixo(abaixo);
  } catch (e) {
    // Sem o SQL 091 no banco: mostra o aviso só para quem é da administração
    if (/does not exist|schema cache|Could not find the function/i.test(e?.message || '')) {
      cartao.hidden = false;
      cartao.querySelectorAll('#pt-ganhadores, #pt-ranking, #pt-abaixo').forEach((el) => { el.innerHTML = ''; });
      $('#pt-ganhadores').innerHTML = '<p class="aviso aviso-erro">Falta um passo no banco: rode o arquivo <code>supabase/091_pontos_da_comunidade.sql</code> no SQL Editor do Supabase.</p>';
    }
  }
}
iniciar();
