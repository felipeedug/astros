// Painel (admin.html): Horas de Acompanhamento (supabase/085).
// • Especialistas: quem tem o check "Especialista" (também no Editar cadastro). Foto, bio e frase
//   vêm do perfil público (o mesmo do Quem somos), editado no Editar cadastro (js/perfil-admin.js).
// • Horas do mês por especialista (base do repasse: no mínimo R$ 150 por hora atendida).
// • Todos os encontros do mês: quem, com quem, quando, situação.
import {
  escapar, diaCurto, hora, textoHoras, SITUACAO, fotoOuIniciais, deBrasilia,
  admEspecialistas, admMarcarEspecialista, admEncontros, admHorasDoMes,
  desmarcarEncontro, registrarEncontro
} from './acompanhamento.js?v=20261217';

const REPASSE_MINIMO_HORA = 150; // reais (conteudo/produtos/horas-de-acompanhamento.md)
const cartao = document.querySelector('#cartao-acompanhamento');
const $ = (s) => cartao.querySelector(s);
const avisar = (el, texto, tipo = 'ok') => { el.textContent = texto; el.className = `aviso aviso-${tipo}`; el.hidden = false; };
const reais = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
let especialistas = [];
let encontros = [];

const css = `
#cartao-acompanhamento .esp-foto { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; border: 2px solid #F0C75E; display: block; }
#cartao-acompanhamento .esp-foto--iniciais { display: grid; place-items: center; background: #1E3A5F; color: #F0C75E; font: 700 .8rem 'Playfair Display', serif; }
#cartao-acompanhamento h3 { margin: 1.6rem 0 .5rem; }
#cartao-acompanhamento .etiqueta { display: inline-block; padding: .1rem .55rem; border-radius: 999px; font-size: .75rem; font-weight: 700; background: #EEF2F6; color: #1E3A5F; white-space: nowrap; }
#cartao-acompanhamento .etiqueta--aconteceu, #cartao-acompanhamento .etiqueta--sim { background: #e8f4ea; color: #1d5a2c; }
#cartao-acompanhamento .etiqueta--desmarcado, #cartao-acompanhamento .etiqueta--faltou, #cartao-acompanhamento .etiqueta--nao { background: #fbeae6; color: #8a2f1c; }
#cartao-acompanhamento .filtros { display: flex; flex-wrap: wrap; gap: .6rem; align-items: end; }
#cartao-acompanhamento .filtros label { display: grid; gap: .2rem; font-size: .85rem; }
#cartao-acompanhamento td.num { text-align: right; font-variant-numeric: tabular-nums; }
`;

// ---------- Especialistas ----------
async function carregarEspecialistas() {
  try { especialistas = await admEspecialistas() || []; }
  catch (e) { $('#esp-lista').innerHTML = `<p class="aviso aviso-erro">${escapar(e.message)}</p>`; return; }
  $('#esp-lista').innerHTML = especialistas.length ? `<div class="tabela-wrap"><table>
    <thead><tr><th></th><th>Apresentação</th><th>Cadastro</th><th>Atende acompanhamento</th><th>Janelas abertas</th><th></th></tr></thead>
    <tbody>${especialistas.map((s) => `<tr>
      <td>${fotoOuIniciais(s.foto_url, s.nome_apresentacao)}</td>
      <td><strong>${escapar(s.nome_apresentacao)}</strong>${s.sobre ? `<br><small class="suave">${escapar(s.sobre.slice(0, 90))}${s.sobre.length > 90 ? '…' : ''}</small>` : ''}</td>
      <td>${escapar(s.nome_cadastro || '')}<br><small class="suave">${escapar(s.email)}</small></td>
      <td><label style="display:flex;gap:.4rem;align-items:center;cursor:pointer"><input type="checkbox" data-atende="${s.cliente_id}" ${s.atende ? 'checked' : ''}>
        <span class="etiqueta etiqueta--${s.atende ? 'sim' : 'nao'}">${s.atende ? 'Sim' : 'Não'}</span></label></td>
      <td class="num">${s.horarios_futuros}</td>
      <td><button class="botao botao-leve botao-pequeno" type="button" data-editar="${s.cliente_id}">Editar</button></td>
    </tr>`).join('')}</tbody></table></div>`
    : '<p class="suave">Ninguém marcado ainda. Em Editar cadastro, na lista de clientes, marque Especialista.</p>';
}

// ---------- Horas do mês e encontros ----------
const mesEscolhido = () => $('#ac-mes').value; // AAAA-MM
function intervaloDoMes(mes) {
  const [a, m] = mes.split('-').map(Number);
  const prox = m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
  return [deBrasilia(`${mes}-01`, '00:00'), deBrasilia(`${prox}-01`, '00:00')];
}

async function carregarMes() {
  const mes = mesEscolhido();
  if (!mes) return;
  const [de, ate] = intervaloDoMes(mes);
  try {
    const [horas, lista] = await Promise.all([admHorasDoMes(`${mes}-01`), admEncontros(de, ate)]);
    encontros = lista || [];
    const linhas = horas || [];
    const totalAtendidas = linhas.reduce((s, h) => s + Number(h.horas_atendidas), 0);
    $('#ac-horas').innerHTML = linhas.length ? `<div class="tabela-wrap"><table>
      <thead><tr><th>Especialista</th><th>Horas atendidas</th><th>Não veio</th><th>Desmarcadas com menos de 24h</th><th>Ainda marcados</th><th>Repasse mínimo</th></tr></thead>
      <tbody>${linhas.map((h) => `<tr><td><strong>${escapar(h.especialista)}</strong></td>
        <td class="num">${textoHoras(h.horas_atendidas)}</td><td class="num">${textoHoras(h.horas_faltou)}</td>
        <td class="num">${textoHoras(h.horas_desmarcadas_sem_devolucao)}</td><td class="num">${h.encontros_marcados}</td>
        <td class="num"><strong>${reais(Number(h.horas_atendidas) * REPASSE_MINIMO_HORA)}</strong></td></tr>`).join('')}
      <tr><td><strong>Total</strong></td><td class="num"><strong>${textoHoras(totalAtendidas)}</strong></td><td></td><td></td><td></td>
        <td class="num"><strong>${reais(totalAtendidas * REPASSE_MINIMO_HORA)}</strong></td></tr></tbody></table></div>`
      : '<p class="suave">Nenhuma especialista com encontros neste mês.</p>';
    desenharEncontros();
  } catch (e) { $('#ac-horas').innerHTML = `<p class="aviso aviso-erro">${escapar(e.message)}</p>`; }
}

function desenharEncontros() {
  const filtro = $('#ac-situacao').value;
  const lista = encontros.filter((e) => !filtro || e.situacao === filtro);
  const agora = Date.now();
  $('#ac-encontros').innerHTML = lista.length ? `<div class="tabela-wrap"><table>
    <thead><tr><th>Quando</th><th>Quem</th><th>Com quem</th><th>Situação</th><th>Pacote</th><th></th></tr></thead>
    <tbody>${lista.map((e) => {
      const passou = new Date(e.inicio) <= agora;
      const acoes = e.situacao !== 'marcado' ? ''
        : passou ? `<button class="botao botao-leve botao-pequeno" type="button" data-registrar="aconteceu" data-id="${e.id}">✓ Aconteceu</button>
                    <button class="botao botao-leve botao-pequeno" type="button" data-registrar="faltou" data-id="${e.id}">Não veio</button>`
        : `<button class="botao botao-leve botao-pequeno" type="button" data-desmarcar="${e.id}">Desmarcar</button>`;
      const extra = e.situacao === 'desmarcado'
        ? `<br><small class="suave">por ${e.desmarcado_por === 'pessoa' ? 'quem marcou' : e.desmarcado_por === 'especialista' ? 'a especialista' : 'a equipe'} · ${e.hora_devolvida ? 'hora devolvida' : 'hora não devolvida'}${e.motivo ? ` · ${escapar(e.motivo)}` : ''}</small>`
        : e.situacao === 'marcado' && passou ? '<br><small class="suave">falta registrar</small>' : '';
      return `<tr><td><strong>${escapar(diaCurto(e.inicio))}</strong>, ${hora(e.inicio)}</td>
        <td>${escapar(e.pessoa || '')}<br><small class="suave">${escapar(e.email)}</small></td>
        <td>${escapar(e.especialista)}</td>
        <td><span class="etiqueta etiqueta--${e.situacao}">${SITUACAO[e.situacao]}</span>${extra}</td>
        <td><small>${escapar(String(e.pacote || '').replace(/^Horas de Acompanhamento\s*·\s*/, ''))}</small></td>
        <td><div class="acoes">${acoes}</div></td></tr>`;
    }).join('')}</tbody></table></div>`
    : '<p class="suave">Nenhum encontro neste mês.</p>';
}

async function iniciar() {
  if (!cartao) return;
  const estilo = document.createElement('style');
  estilo.textContent = css;
  document.head.append(estilo);
  const hoje = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
  $('#ac-mes').value = hoje.slice(0, 7);
  $('#ac-mes').addEventListener('change', carregarMes);
  $('#ac-situacao').addEventListener('change', desenharEncontros);

  cartao.addEventListener('change', async (ev) => {
    const id = ev.target.dataset?.atende;
    if (!id) return;
    const s = especialistas.find((x) => x.cliente_id === id);
    const liga = ev.target.checked;
    if (!liga && !confirm(`Desligar o atendimento de ${s.nome_apresentacao}? Ninguém mais consegue marcar encontros novos com ela. Os encontros já marcados continuam.`)) { ev.target.checked = true; return; }
    try {
      await admMarcarEspecialista(s.cliente_id, liga);
      await carregarEspecialistas();
    } catch (e) { ev.target.checked = !liga; alert(e.message); }
  });

  cartao.addEventListener('click', async (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.editar) {
      const botao = document.querySelector(`[data-acao="editar"][data-id="${b.dataset.editar}"]`);
      if (botao) botao.click();
      else alert('Abra o cadastro desta pessoa na lista de clientes, logo abaixo (Editar cadastro).');
    }
    if (b.dataset.desmarcar) {
      const motivo = prompt('Desmarcar este encontro pela equipe? A hora volta para o saldo da pessoa e as duas recebem um e-mail.\n\nRecado (opcional):');
      if (motivo === null) return;
      b.disabled = true;
      try { await desmarcarEncontro(b.dataset.desmarcar, motivo); await carregarMes(); } catch (e) { b.disabled = false; alert(e.message); }
    }
    if (b.dataset.registrar) {
      b.disabled = true;
      try { await registrarEncontro(b.dataset.id, b.dataset.registrar); await carregarMes(); } catch (e) { b.disabled = false; alert(e.message); }
    }
  });

  document.addEventListener('perfil-salvo', carregarEspecialistas);
  await Promise.all([carregarEspecialistas(), carregarMes()]);
}

// O Painel só aparece para a administração: espera ele abrir
const painel = document.querySelector('#painel');
if (painel?.hidden) {
  const o = new MutationObserver(() => { if (!painel.hidden) { o.disconnect(); iniciar(); } });
  o.observe(painel, { attributes: true, attributeFilter: ['hidden'] });
} else iniciar();
