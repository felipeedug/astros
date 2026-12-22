// Painel (admin.html), parte Clientes: assinantes da comunidade (supabase/115).
// O site cobra o 1º mês do mensal e libera na hora. As próximas mensalidades a equipe
// cadastra no app da InfinitePay, com os dados do botão "Copiar dados".
// • Falta cadastrar: o acesso acaba sozinho 1 mês e 5 dias depois do pagamento.
// • Já cadastrei a cobrança: o acesso passa a valer sem data de fim.
// • Cada cadastro no app vale 11 cobranças (o 1º mês foi pago no site). Depois da última,
//   a pessoa volta para o alto da lista, para cadastrar de novo.
// • Encerrar: parou de pagar ou cancelou; o acesso vale até o dia escolhido.
import { supabase, escapar, formatarPreco } from './portal.js';

const cartao = document.querySelector('#cartao-assinantes');
const $ = (s) => cartao.querySelector(s);
const dia = (d) => new Date(d).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
const isoBrasilia = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
let lista = [];

// Mesmo dia nos meses seguintes (31 vira o último dia do mês)
export function somarMeses(iso, n) {
  const [a, m, d] = iso.split('-').map(Number);
  const ultimo = new Date(Date.UTC(a, m - 1 + n + 1, 0)).getUTCDate();
  return new Date(Date.UTC(a, m - 1 + n, Math.min(d, ultimo))).toISOString().slice(0, 10);
}
export function proximoVencimento(inicioISO, hojeISO) {
  let n = 1;
  while (somarMeses(inicioISO, n) < hojeISO) n += 1;
  return somarMeses(inicioISO, n);
}
const COBRANCAS = 11;
// Dia da última das 11 cobranças cadastradas no app
export const ultimaCobranca = (inicioISO, cadastroISO) => {
  let n = 1;
  while (somarMeses(inicioISO, n) < cadastroISO) n += 1;
  return somarMeses(inicioISO, n + COBRANCAS - 1);
};
const br = (iso) => iso.split('-').reverse().join('/');

export function situacaoDe(a, agora = Date.now()) {
  if (a.fim && new Date(a.fim).getTime() <= agora) return 'terminou';
  if (a.tipo === 'anual') return 'anual';
  if (a.tipo !== 'mensal') return 'outro';
  if (!a.cobranca_cadastrada_em) return 'falta';
  if (a.fim) return 'encerrando';
  return isoBrasilia(agora) > ultimaCobranca(isoBrasilia(a.inicio), isoBrasilia(a.cobranca_cadastrada_em)) ? 'recadastrar' : 'ok';
}

async function buscar() {
  const { data, error } = await supabase.from('assinaturas')
    .select('id, inicio, fim, status, referencia_externa, cobranca_cadastrada_em, clientes(nome, email, whatsapp)')
    .eq('plano_id', 'comunidade').eq('status', 'ativa').order('inicio', { ascending: false });
  if (error) {
    if (/cobranca_cadastrada_em/.test(error.message)) return null; // falta rodar o supabase/115
    throw new Error('Não foi possível carregar os assinantes. Confira a internet e recarregue a página.');
  }
  const ids = data.map((a) => a.referencia_externa).filter((x) => /^[0-9a-f-]{36}$/i.test(x || ''));
  const pedidos = ids.length ? await supabase.from('pedidos').select('id, itens').in('id', ids) : { data: [] };
  if (pedidos.error) throw new Error('Não foi possível carregar os pedidos dos assinantes. Recarregue a página.');
  return data.map((a) => {
    const item = (pedidos.data.find((p) => p.id === a.referencia_externa)?.itens || []).find((i) => /^comunidade-/.test(i.slug || ''));
    return { ...a, tipo: item?.slug === 'comunidade-anual' ? 'anual' : item ? 'mensal' : '', preco: item?.preco_centavos };
  });
}

const ROTULO = {
  falta: (a) => `<strong style="color:#A33A2B">Falta cadastrar a cobrança</strong><br><small class="suave">sem isso, o acesso acaba em ${dia(a.fim)}</small>`,
  recadastrar: () => '<strong style="color:#A33A2B">As 11 cobranças terminaram</strong><br><small class="suave">cadastre de novo, ou encerre</small>',
  ok: (a) => `✅ Cobrança cadastrada<br><small class="suave">em ${dia(a.cobranca_cadastrada_em)}</small>`,
  encerrando: (a) => `Acesso até ${dia(a.fim)}`,
  anual: (a) => `Acesso até ${dia(a.fim)}`,
  outro: (a) => (a.fim ? `Acesso até ${dia(a.fim)}` : 'Liberado pela equipe'),
  terminou: (a) => `<span class="suave">Terminou em ${dia(a.fim)}</span>`
};

function desenhar() {
  const hoje = isoBrasilia(Date.now());
  const comSituacao = lista.map((a) => ({ ...a, situacao: situacaoDe(a) }));
  const ordem = ['falta', 'recadastrar', 'ok', 'encerrando', 'anual', 'outro', 'terminou'];
  comSituacao.sort((a, b) => ordem.indexOf(a.situacao) - ordem.indexOf(b.situacao));
  const faltam = comSituacao.filter((a) => ['falta', 'recadastrar'].includes(a.situacao)).length;
  $('#as-resumo').textContent = faltam
    ? `${faltam === 1 ? 'Falta cadastrar a cobrança de 1 pessoa' : `Falta cadastrar a cobrança de ${faltam} pessoas`} no app da InfinitePay.`
    : 'Nenhuma cobrança para cadastrar.';
  $('#as-lista').innerHTML = comSituacao.length ? `<div class="tabela-wrap"><table>
    <thead><tr><th>Quem</th><th>Plano</th><th>Entrou</th><th>Próximo vencimento</th><th>Situação</th><th></th></tr></thead>
    <tbody>${comSituacao.map((a) => {
      const c = a.clientes || {};
      const mensal = a.tipo === 'mensal';
      const botoes = [
        ['falta', 'recadastrar'].includes(a.situacao) ? `<button class="botao botao-leve botao-pequeno" type="button" data-copiar="${a.id}">Copiar dados</button>
          <button class="botao botao-dourado botao-pequeno" type="button" data-cadastrei="${a.id}">Já cadastrei a cobrança</button>` : '',
        ['ok', 'recadastrar'].includes(a.situacao) ? `<button class="botao botao-leve botao-pequeno" type="button" data-encerrar="${a.id}">Encerrar</button>` : '',
        a.situacao === 'encerrando' ? `<button class="botao botao-leve botao-pequeno" type="button" data-reabrir="${a.id}">Voltou a pagar</button>` : ''
      ].join('');
      return `<tr><td><strong>${escapar(c.nome || '-')}</strong><br><small class="suave">${escapar(c.email || '')}${c.whatsapp ? `<br>${escapar(c.whatsapp)}` : ''}</small></td>
        <td>${mensal ? 'Mensal' : a.tipo === 'anual' ? 'Anual' : '-'}${a.preco ? `<br><small class="suave">${formatarPreco(a.preco)}</small>` : ''}</td>
        <td>${dia(a.inicio)}</td>
        <td>${mensal && ['falta', 'recadastrar', 'ok'].includes(a.situacao) ? br(proximoVencimento(isoBrasilia(a.inicio), hoje)) : '-'}</td>
        <td>${ROTULO[a.situacao](a)}</td><td><div class="acoes">${botoes}</div></td></tr>`;
    }).join('')}</tbody></table></div>` : '<p class="suave">Ninguém assinou ainda.</p>';
}

async function carregar() {
  lista = await buscar();
  cartao.hidden = !lista;
  if (lista) desenhar();
}

async function gravar(id, campos) {
  const { data, error } = await supabase.from('assinaturas').update(campos).eq('id', id).select('id');
  if (error || !data?.length) throw new Error('Não foi possível salvar. Recarregue a página e tente de novo.');
  await carregar();
}

const avisar = (texto, tipo = 'ok') => { const el = $('#as-aviso'); el.textContent = texto; el.className = `aviso aviso-${tipo}`; el.hidden = false; };

async function aoClicar(ev) {
  const b = ev.target.closest('button');
  if (!b) return;
  const id = b.dataset.copiar || b.dataset.cadastrei || b.dataset.encerrar || b.dataset.reabrir;
  const a = lista.find((x) => x.id === id);
  if (!a) return;
  const nome = a.clientes?.nome || a.clientes?.email || 'esta pessoa';
  const vence = proximoVencimento(isoBrasilia(a.inicio), isoBrasilia(Date.now()));
  try {
    if (b.dataset.copiar) {
      await navigator.clipboard.writeText([
        `Nome: ${a.clientes?.nome || ''}`, `WhatsApp: ${a.clientes?.whatsapp || ''}`, `E-mail: ${a.clientes?.email || ''}`,
        `Valor: ${formatarPreco(a.preco)}, todo mês`, `Primeiro vencimento: ${br(vence)}`, `Quantas vezes: ${COBRANCAS}`].join('\n'));
      avisar(`Dados de ${nome} copiados.`);
    } else if (b.dataset.cadastrei) {
      if (!confirm(`Você já criou a cobrança de ${nome} no app da InfinitePay?\n\nO acesso passa a valer sem data de fim, até você clicar em Encerrar.`)) return;
      b.disabled = true;
      await gravar(id, { cobranca_cadastrada_em: new Date().toISOString(), fim: null });
      avisar(`Cobrança de ${nome} marcada como cadastrada.`);
    } else if (b.dataset.encerrar) {
      const r = prompt(`Encerrar a assinatura de ${nome}.\n\nATÉ QUE DIA o acesso vale? Se a pessoa já pagou este mês, deixe como está.\n(Cancele também a cobrança no app da InfinitePay.)`, br(vence));
      if (r === null) return;
      const m = r.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
      const fim = m && new Date(`${m[3]}-${m[2]}-${m[1]}T23:59:59-03:00`);
      if (!fim || Number.isNaN(fim.getTime()) || dia(fim) !== r.trim()) { avisar('Escreva a data assim: 21/01/2027.', 'erro'); return; }
      b.disabled = true;
      await gravar(id, { fim: fim.toISOString() });
      avisar(`O acesso de ${nome} vale até ${r.trim()}.`);
    } else if (b.dataset.reabrir) {
      if (!confirm(`Deixar o acesso de ${nome} sem data de fim de novo?`)) return;
      b.disabled = true;
      await gravar(id, { fim: null });
      avisar(`O acesso de ${nome} continua.`);
    }
  } catch (e) { b.disabled = false; avisar(e.message || 'Não deu certo. Tente de novo.', 'erro'); }
}

function iniciar() {
  cartao.addEventListener('click', aoClicar);
  carregar().catch((e) => { cartao.hidden = false; avisar(e.message, 'erro'); });
}

// O Painel só aparece para a administração: espera ele abrir
const painel = document.querySelector('#painel');
if (cartao && painel?.hidden) {
  const o = new MutationObserver(() => { if (!painel.hidden) { o.disconnect(); iniciar(); } });
  o.observe(painel, { attributes: true, attributeFilter: ['hidden'] });
} else if (cartao) iniciar();
