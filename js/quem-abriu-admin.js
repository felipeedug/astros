// Painel (admin.html), Indicadores: quem abriu cada leitura ou guia já entregue (supabase/146 e 148).
// A lista de produtos vem do banco: produto novo com link de acesso aparece sozinho.
// O percentual é: quem abriu ÷ quem já pode abrir. Tocar num quadro mostra os nomes.
import { supabase, escapar } from './portal.js?v=20261130-foto';

const cartao = document.querySelector('#cartao-quem-abriu');
const lugar = cartao?.querySelector('#qa-quadros'), detalhe = cartao?.querySelector('#qa-pessoas');
const pct = (a, b) => (b ? Math.round((a * 100) / b) : 0);
const zap = (t) => { const n = String(t || '').replace(/\D/g, ''); return n.length === 10 || n.length === 11 ? `55${n}` : n; };
const contato = (p) => [
  zap(p.whatsapp) ? `<a href="https://wa.me/${zap(p.whatsapp)}" target="_blank" rel="noopener">WhatsApp</a>` : '',
  p.email ? `<a href="mailto:${escapar(p.email)}">${escapar(p.email)}</a>` : ''
].filter(Boolean).join(' · ') || '-';
let linhas = [], aberto = '';

function desenhar() {
  const produtos = [...new Map(linhas.map((l) => [l.slug, l])).values()];
  const quadros = (lista) => `<div class="resumo-blocos">${lista.map(({ slug, produto: nome }) => {
    const todos = linhas.filter((l) => l.slug === slug), abriram = todos.filter((l) => l.abriu_em).length;
    return `<button type="button" class="resumo-bloco${aberto === slug ? ' ativo' : ''}" data-abriu="${slug}" aria-expanded="${aberto === slug}">
      <span class="resumo-rotulo">${escapar(nome)}</span>
      <strong class="resumo-numero">${todos.length ? `${pct(abriram, todos.length)}%` : '-'}</strong>
      <span class="resumo-progresso" aria-hidden="true"><span style="width:${pct(abriram, todos.length)}%"></span></span>
      <span class="resumo-detalhe">${todos.length ? `${abriram} de ${todos.length} ${todos.length === 1 ? 'pessoa abriu' : 'pessoas abriram'} · ver quem` : 'ninguém com acesso ainda'}</span>
    </button>`;
  }).join('')}</div>`;
  const pagos = produtos.filter((p) => !p.aberto), abertos = produtos.filter((p) => p.aberto);
  lugar.innerHTML = (pagos.length ? quadros(pagos) : '<p class="suave">Ninguém com acesso ainda.</p>')
    + (abertos.length ? `<h3 style="margin:1.2rem 0 .6rem">Abertos para quem tem cadastro</h3>${quadros(abertos)}` : '');
  const doProduto = linhas.filter((l) => l.slug === aberto);
  const tabela = (titulo, lista, comData) => `<h3>${titulo} (${lista.length})</h3>${lista.length
    ? `<div class="tabela-wrap"><table><thead><tr><th>Nome</th>${comData ? '<th>Abriu em</th>' : ''}<th>Contato</th></tr></thead><tbody>${lista.map((l) =>
      `<tr><td>${escapar(l.nome || '-')}</td>${comData ? `<td>${new Date(l.abriu_em).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })}</td>` : ''}<td>${contato(l)}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="suave">Ninguém nesta lista.</p>'}`;
  detalhe.innerHTML = doProduto.length
    ? `<h3 style="margin-top:1.4rem">${escapar(doProduto[0].produto)}</h3>` + tabela('Já abriram', doProduto.filter((l) => l.abriu_em), true) + tabela('Ainda não abriram', doProduto.filter((l) => !l.abriu_em), false) : '';
}

async function iniciar() {
  if (!cartao) return;
  try {
    // De mil em mil: o banco entrega no máximo mil linhas por vez
    for (let de = 0; ; de += 1000) {
      const { data, error } = await supabase.rpc('adm_quem_abriu').range(de, de + 999);
      if (error) throw error;
      linhas.push(...(data || []));
      if ((data || []).length < 1000) break;
    }
    desenhar();
  } catch (e) {
    lugar.innerHTML = /does not exist|schema cache|Could not find the function/i.test(e?.message || '')
      ? '<p class="aviso aviso-erro">Falta um passo no banco: rode o arquivo <code>supabase/146_quem_abriu.sql</code> no SQL Editor do Supabase.</p>'
      : '<p class="suave">Não foi possível carregar agora. Atualize a página para tentar de novo.</p>';
  }
}
cartao?.addEventListener('click', (evento) => {
  const b = evento.target.closest('[data-abriu]');
  if (!b) return;
  aberto = aberto === b.dataset.abriu ? '' : b.dataset.abriu;
  desenhar();
});
iniciar();
