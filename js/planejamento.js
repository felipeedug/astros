// Planejamento (planejamento.html, supabase/118): do propósito às metas, dos caminhos aos produtos e planos.
// Só o título é obrigatório. O resto pode ficar vazio e ser ligado depois, em qualquer ordem.
// Quem decide o que cada pessoa vê e grava é o banco; aqui só escondemos os botões que não serviriam.
import { sessaoAtual, configurado, supabase, escapar } from './portal.js?v=20261130-foto';

const $ = (s, onde = document) => onde.querySelector(s);
const aviso = $('#aviso'), mapa = $('#mapa'), ficha = $('#ficha');
let dados = { perfil: null, itens: [], pessoas: [] };
const mexe = () => ['admin', 'socio'].includes(dados.perfil);
const admin = () => dados.perfil === 'admin';

const TIPOS = { plano: 'Plano ou ideia', produto: 'Produto', caminho: 'Caminho (uma grande frente)', meta: 'Meta', proposito: 'Por que existimos' };
const SITUACOES = { ideia: '💡 Ideia', decidir: '🤔 Para decidir', combinado: '📌 Combinado', fazendo: '🛠️ Fazendo', pronto: '✅ Pronto', guardado: '🗄️ Guardado' };
const MOMENTOS = { chegando: 'Está chegando', primeira: 'Vai comprar pela primeira vez', continuar: 'Quer continuar', aprofundar: 'Quer ir mais fundo', profissional: 'É profissional', '': 'Ainda sem lugar' };
// A coluna da esteira sai da situação: não é mais um campo para preencher
const COLUNAS = [['Já temos', ['pronto']], ['Em seguida', ['fazendo', 'combinado', 'decidir']], ['Mais para a frente', ['ideia']]];
// Os sócios veem tudo. Fora eles, cada item pode ser aberto para quem já tem marcação no site.
const PUBLICOS = { parceiras: '🤝 Parceiras', membros: '⭐ Membros Fundadores', comunidade: '🌟 Comunidade (qualquer plano ativo)' };
const quemVe = (abertos) => (abertos.length ? `Sócios, ${abertos.map((p) => ({ parceiras: 'parceiras', membros: 'Membros Fundadores', comunidade: 'comunidade' })[p]).join(', ')}` : 'só os sócios');
const FASES = { ideia: '💭 Pensando', decidir: '💭 Pensando', combinado: '💭 Pensando', fazendo: '🛠️ Fazendo', pronto: '🎉 Chegou' };

const mostrar = (texto, tipo = 'info') => { aviso.textContent = texto; aviso.className = `aviso aviso-${tipo}`; aviso.hidden = !texto; };
async function rpc(nome, parametros) {
  const { data, error } = await supabase.rpc(nome, parametros);
  if (error) throw error;
  return data;
}
const item = (id) => dados.itens.find((i) => i.id === id);
const opcoes = (lista, atual) => Object.entries(lista).map(([v, nome]) => `<option value="${escapar(v)}"${v === (atual ?? '') ? ' selected' : ''}>${escapar(nome)}</option>`).join('');
const quando = (iso) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const numero = (n, reais) => (reais ? 'R$ ' : '') + Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
// "52.050,50" ou "52050.5" viram 52050.5; vazio vira ''
function lerNumero(texto) {
  let t = String(texto).replace(/R\$|\s/g, '');
  if (!t) return '';
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  if (!/^\d+(\.\d+)?$/.test(t)) throw new Error('Não entendi o número. Escreva, por exemplo, 52.050');
  return t;
}

// ---------------------------------------------------------------- o mapa
function cartao(i, { situacao = true } = {}) {
  const info = [situacao && SITUACOES[i.situacao], i.responsavel, i.prazo].filter(Boolean).join(' · ');
  const liga = i.ligado_a.map((id) => item(id)?.titulo).filter(Boolean);
  const reais = i.em_reais;
  const temAlvo = i.tipo === 'meta' && i.alvo != null;
  const porcento = temAlvo && i.atual != null && Number(i.alvo) > 0 ? Math.min(100, Math.round((i.atual / i.alvo) * 100)) : null;
  return `<button type="button" class="pl-item" data-abrir="${i.id}">
    <strong>${escapar(i.titulo)}</strong>
    ${temAlvo ? `<span class="pl-numero">${escapar(numero(i.alvo, reais))}</span><span>${escapar(i.medida)}</span>
      ${porcento != null ? `<span class="pl-barra"><i style="width:${porcento}%"></i></span>` : ''}
      <span class="pl-info">Hoje: ${i.atual != null ? `${escapar(numero(i.atual, reais))}${porcento != null ? ` (${porcento}%)` : ''}` : '-'}</span>` : ''}
    ${info ? `<span class="pl-info">${escapar(info)}</span>` : ''}
    ${liga.length ? `<span class="pl-liga">→ ${escapar(liga.join(', '))}</span>` : ''}
    ${i.abertos?.length ? `<span class="pl-info">👁️ ${quemVe(i.abertos)}</span>` : ''}
  </button>`;
}
const mais = (tipo, nome) => (mexe() ? `<button type="button" class="botao botao-leve botao-pequeno pl-mais" data-novo="${tipo}" aria-label="Adicionar: ${nome}">➕</button>` : '');
function nivel(tipo, titulo, corpo, vazio, classe = '') {
  if (!corpo && !mexe()) return '';
  return `<section class="pl-nivel ${classe}"><div class="pl-nivel-topo"><h2>${titulo}</h2>${mais(tipo, titulo)}</div>${corpo || `<p class="pl-vazio">${vazio}</p>`}</section>`;
}
function esteira(produtos) {
  if (!produtos.length) return '';
  const linhas = Object.entries(MOMENTOS).map(([momento, nome]) => {
    const daqui = produtos.filter((p) => p.momento === momento);
    if (!daqui.length && (momento === '' || !mexe())) return '';
    return `<h3 class="pl-momento">${nome}</h3>${COLUNAS.map(([coluna, quais]) => {
      const lista = daqui.filter((p) => quais.includes(p.situacao));
      return `<div class="pl-casa${lista.length ? '' : ' pl-casa--vazia'}"><span class="pl-casa-nome">${coluna}</span>${lista.map((p) => cartao(p, { situacao: coluna === 'Em seguida' })).join('') || '-'}</div>`;
    }).join('')}`;
  }).join('');
  return `<div class="pl-esteira"><div class="pl-coluna">Para quem</div>${COLUNAS.map(([c]) => `<div class="pl-coluna">${c}</div>`).join('')}${linhas}</div>`;
}
function desenhar() {
  const vivos = dados.itens.filter((i) => i.situacao !== 'guardado');
  const guardados = dados.itens.filter((i) => i.situacao === 'guardado');
  const de = (tipo) => vivos.filter((i) => i.tipo === tipo);
  const grade = (lista, o) => (lista.length ? `<div class="pl-grade">${lista.map((i) => cartao(i, o)).join('')}</div>` : '');
  const ordem = Object.keys(SITUACOES);
  const peso = { fazendo: 0, decidir: 1, combinado: 2, ideia: 3, pronto: 4 };
  const planos = de('plano').sort((a, b) => peso[a.situacao] - peso[b.situacao] || ordem.indexOf(a.situacao) - ordem.indexOf(b.situacao));
  mapa.innerHTML = [
    nivel('proposito', 'Por que existimos', de('proposito').map((i) => `<button type="button" class="pl-frase" data-abrir="${i.id}">${escapar(i.titulo)}${i.descricao ? `<small>${escapar(i.descricao)}</small>` : ''}</button>`).join(''), 'Quando a frase vier, ela fica aqui. Não precisa esperar por ela.', 'pl-porque'),
    nivel('meta', 'Metas', grade(de('meta'), { situacao: false }), 'Aonde a gente quer chegar.'),
    nivel('caminho', 'Caminhos', grade(de('caminho'), { situacao: false }), 'As grandes frentes para chegar lá.'),
    nivel('produto', 'Esteira de produtos', esteira(de('produto')), 'O que já temos e o que vem depois.'),
    nivel('plano', 'Planos e ideias', grade(planos), 'Tudo o que ainda não tem lugar certo cabe aqui.'),
    guardados.length ? `<details class="pl-guardados"><summary>🗄️ Guardados (${guardados.length})</summary>${grade(guardados)}</details>` : ''
  ].join('');
  if (!dados.itens.length && !mexe()) mostrar('Ainda não há nada aberto por aqui.');
}
async function recarregar() {
  dados = await rpc('meu_planejamento');
  desenhar();
}

// ---------------------------------------------------------------- a ficha
const erroFicha = (texto) => { const p = $('#ficha-erro', ficha); if (p) { p.textContent = texto; p.hidden = !texto; if (texto) p.scrollIntoView({ block: 'nearest' }); } };
const blocoErro = '<p class="aviso aviso-erro" id="ficha-erro" role="alert" hidden></p>';

function fichaDeLeitura(i) {
  const linha = (nome, valor) => (valor ? `<p class="pl-ler"><strong>${nome}:</strong> ${valor}</p>` : '');
  ficha.innerHTML = `<h2 id="ficha-titulo">${escapar(i.titulo)}</h2>
    ${i.descricao ? `<p class="pl-ler">${escapar(i.descricao).replace(/\n/g, '<br>')}</p>` : ''}
    ${linha('Situação', SITUACOES[i.situacao])}${linha('Quem cuida', escapar(i.responsavel || ''))}${linha('Prazo', escapar(i.prazo))}
    ${linha('Ajuda em', escapar(i.ligado_a.map((id) => item(id)?.titulo).filter(Boolean).join(', ')))}
    ${i.link ? `<p><a href="${escapar(i.link)}" target="_blank" rel="noopener noreferrer">Abrir o link</a></p>` : ''}
    <div class="pl-botoes"><button type="button" class="botao" data-fechar>Fechar</button></div>`;
}

function fichaDeEdicao(i, tipo) {
  const novo = !i;
  const v = i || { tipo, situacao: 'ideia', ligado_a: [], abertos: [] };
  const outros = dados.itens.filter((o) => o.id !== v.id && (o.situacao !== 'guardado' || v.ligado_a.includes(o.id)));
  const grupos = [['meta', 'Metas'], ['caminho', 'Caminhos'], ['produto', 'Produtos'], ['plano', 'Planos e ideias'], ['proposito', 'Por que existimos']];
  const pessoas = { '': '-', ...Object.fromEntries(dados.pessoas.map((p) => [p.id, p.nome])) };
  if (v.responsavel_id && !pessoas[v.responsavel_id]) pessoas[v.responsavel_id] = v.responsavel || 'Sem nome';
  const reaisTexto = (n) => (n == null ? '' : Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 2 }));
  ficha.innerHTML = `<form id="form-ficha" novalidate>
    <h2 id="ficha-titulo">${novo ? 'Adicionar' : 'Editar'}</h2>
    ${v.abertos.length ? `<p class="aviso aviso-info" style="margin:0 0 1rem">Este item está aberto (${quemVe(v.abertos)}): o que você mudar pode aparecer para essas pessoas. Notas e comentários, nunca.</p>` : ''}
    <label>Título <input name="titulo" maxlength="160" value="${escapar(v.titulo || '')}" autocomplete="off"></label>
    ${novo ? '<p class="suave" style="margin-top:-.5rem;font-size:.85rem">Só o título já basta. O resto fica para quando você quiser.</p>' : ''}
    <div class="pl-dupla">
      <label>O que é <select name="tipo">${opcoes(TIPOS, v.tipo)}</select></label>
      <label>Situação <select name="situacao">${opcoes(SITUACOES, v.situacao)}</select></label>
    </div>
    ${v.abertos.some((p) => p !== 'parceiras') ? '<p class="suave" style="margin-top:-.5rem;font-size:.85rem">Este item aparece na Minha área das pessoas: mudar a situação muda a fase que elas veem.</p>' : ''}
    <div data-so="meta">
      <div class="pl-dupla">
        <label>Aonde queremos chegar <input name="alvo" inputmode="decimal" value="${escapar(reaisTexto(v.alvo))}" placeholder="ex.: 1.000"></label>
        <label>Hoje <input name="atual" inputmode="decimal" value="${escapar(reaisTexto(v.atual))}"></label>
        <label>De quê <input name="medida" maxlength="40" value="${escapar(v.medida || '')}" placeholder="ex.: assinantes, por mês"></label>
      </div>
      <label class="pl-caixa"><input type="checkbox" name="em_reais"${v.em_reais ? ' checked' : ''}> É em dinheiro (fica só com os sócios)</label>
      <label class="pl-caixa" style="margin-bottom:1rem"><input type="checkbox" name="contar"${v.contar ? ' checked' : ''}> Contar sozinho os assinantes ativos da comunidade</label>
    </div>
    <label data-so="produto">Em que momento a pessoa está <select name="momento">${opcoes(MOMENTOS, v.momento)}</select></label>
    <details${novo ? '' : ' open'}><summary>Mais detalhes</summary>
      <label>Descrição <textarea name="descricao" rows="3" maxlength="2000">${escapar(v.descricao || '')}</textarea></label>
      <div class="pl-dupla">
        <label>Quem cuida <select name="responsavel_id">${opcoes(pessoas, v.responsavel_id)}</select></label>
        <label>Prazo <small>(escreva como quiser)</small><input name="prazo" maxlength="60" value="${escapar(v.prazo || '')}" placeholder="ex.: depois do Carnaval"></label>
      </div>
      <label>Link <small>(a lista de tarefas, um documento…)</small><input name="link" maxlength="500" value="${escapar(v.link || '')}" placeholder="https://"></label>
      ${!novo && v.link ? `<p style="margin-top:-.5rem"><a href="${escapar(v.link)}" target="_blank" rel="noopener noreferrer">Abrir o link</a></p>` : ''}
      <label>Notas internas <small>(só os sócios veem)</small><textarea name="notas" rows="3" maxlength="5000">${escapar(v.notas || '')}</textarea></label>
      <p class="pl-cuidado">Não escreva aqui dados de clientes, de saúde, contratos, senhas nem conversas pessoais.</p>
    </details>
    ${outros.length ? `<details><summary>Ajuda em… <span id="quantas-ligacoes"></span></summary>${grupos.map(([t, nome]) => {
      const lista = outros.filter((o) => o.tipo === t);
      return lista.length ? `<p class="suave" style="margin:.6rem 0 .3rem;font-size:.82rem">${nome}</p><div class="pl-opcoes">${lista.map((o) => `<label><input type="checkbox" name="ligado_a" value="${o.id}"${v.ligado_a.includes(o.id) ? ' checked' : ''}> ${escapar(o.titulo)}</label>`).join('')}</div>` : '';
    }).join('')}</details>` : ''}
    ${blocoErro}
    <div class="pl-botoes">
      ${!novo && admin() ? '<button type="button" class="botao botao-leve pl-apagar" data-apagar>Apagar</button>' : ''}
      <button type="button" class="botao botao-leve" data-fechar>Cancelar</button>
      <button class="botao">Salvar</button>
    </div>
  </form>
  ${novo ? '' : `<h3>Quem vê</h3>
    <div class="pl-quem"><span>${v.abertos.length ? '👁️' : '🔒'} ${quemVe(v.abertos).replace(/^s/, 'S')}</span><button type="button" class="botao botao-leve botao-pequeno" data-quem-ve>Mudar</button></div>
    <h3>Comentários</h3><div id="comentarios"><p class="suave">Carregando…</p></div>
    <form id="form-comentar"><label>Novo comentário <textarea name="texto" rows="2" maxlength="2000"></textarea></label><button class="botao botao-leve botao-pequeno">Comentar</button></form>
    <details style="margin-top:1rem"><summary>Quem mudou e quando</summary><ul class="pl-historico" id="historico"></ul></details>`}`;

  const form = $('#form-ficha', ficha);
  const campo = (n) => form.elements.namedItem(n);
  const contarLigacoes = () => { const s = $('#quantas-ligacoes', ficha); if (s) { const n = form.querySelectorAll('[name="ligado_a"]:checked').length; s.textContent = n ? `(${n})` : ''; } };
  const ajustar = () => {
    form.querySelectorAll('[data-so]').forEach((el) => { el.hidden = el.dataset.so !== campo('tipo').value; });
    campo('atual').disabled = campo('contar').checked;
    contarLigacoes();
  };
  form.addEventListener('change', ajustar);
  ajustar();

  // Lê a ficha; ao salvar, manda só o que mudou, para não passar por cima do que outra pessoa mexeu
  const ler = () => {
    const d = { ligado_a: [...form.querySelectorAll('[name="ligado_a"]:checked')].map((c) => c.value).sort() };
    for (const n of ['titulo', 'tipo', 'situacao', 'momento', 'medida', 'descricao', 'responsavel_id', 'prazo', 'link', 'notas']) d[n] = campo(n).value.replace(/\r/g, '').trim();
    d.em_reais = campo('em_reais').checked;
    d.contar = campo('contar').checked ? 'assinantes' : '';
    d.alvo = lerNumero(campo('alvo').value);
    if (!d.contar) d.atual = lerNumero(campo('atual').value);
    return d;
  };
  const antes = novo ? {} : ler();
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const botao = $('.pl-botoes .botao:last-child', form);
    try {
      erroFicha('');
      const agora = ler();
      if (!agora.titulo) { campo('titulo').focus(); throw new Error('Escreva pelo menos o título.'); }
      const mudou = Object.fromEntries(Object.entries(agora).filter(([n, valor]) => JSON.stringify(valor) !== JSON.stringify(antes[n])));
      if (!Object.keys(mudou).length) return ficha.close();
      botao.disabled = true;
      await rpc('salvar_plano', { p_id: v.id || null, p_dados: mudou });
      await recarregar();
      ficha.close();
      mostrar('Salvo.', 'ok');
    } catch (e) { erroFicha(e.message); botao.disabled = false; }
  });
  if (novo) return;

  $('#form-comentar', ficha).addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const texto = ev.target.elements.texto, botao = $('button', ev.target);
    if (!texto.value.trim()) return texto.focus();
    botao.disabled = true;
    try { erroFicha(''); await rpc('comentar_plano', { p_id: v.id, p_texto: texto.value }); texto.value = ''; await detalhes(v.id); }
    catch (e) { erroFicha(e.message); }
    botao.disabled = false;
  });
  detalhes(v.id).catch((e) => erroFicha(e.message));
}

async function detalhes(id) {
  const d = await rpc('detalhe_do_plano', { p_id: id });
  const lugar = $('#comentarios', ficha);
  if (!lugar || ficha.dataset.id !== id) return; // já abriram outra ficha
  lugar.innerHTML = d.comentarios.map((c) => `<div class="pl-coment">${escapar(c.texto).replace(/\n/g, '<br>')}<br><small>${escapar(c.quem)} · ${quando(c.quando)}${c.posso_apagar ? ` · <button type="button" class="pl-link" data-apagar-comentario="${c.id}">Apagar</button>` : ''}</small></div>`).join('') || '<p class="suave">Nenhum comentário ainda.</p>';
  $('#historico', ficha).innerHTML = d.historico.map((h) => `<li>${escapar(h.quem)}, ${quando(h.quando)}: ${escapar(h.o_que)}</li>`).join('') || '<li>Sem mudanças ainda.</li>';
}

// Quem vê: prévia e confirmação (administração e sócios)
function fichaDeQuemVe(i) {
  ficha.innerHTML = `<form id="form-quem"><h2 id="ficha-titulo">Quem vê: ${escapar(i.titulo)}</h2>
    ${i.em_reais ? '<p>Meta em dinheiro fica só com os sócios.</p>' : `<p>Os sócios sempre veem. Abrir também para:</p>
    <div class="pl-opcoes" style="margin-bottom:1rem">${Object.entries(PUBLICOS).map(([p, nome]) => `<label><input type="checkbox" name="abertos" value="${p}"${i.abertos.includes(p) ? ' checked' : ''}> ${nome}</label>`).join('')}</div>
    <div data-textos>
      <label>Título que as pessoas vão ler <input name="titulo_publico" maxlength="120" value="${escapar(i.titulo_publico || '')}"></label>
      <label>Frase que as pessoas vão ler <textarea name="frase_publica" rows="2" maxlength="300">${escapar(i.frase_publica || '')}</textarea></label>
      <p class="suave" style="font-size:.82rem;margin-top:-.5rem">Sem data prometida e sem termos técnicos.</p>
    </div>
    <div class="pl-previa" id="previa" aria-live="polite"></div>`}
    ${blocoErro}
    <div class="pl-botoes"><button type="button" class="botao botao-leve" data-voltar>Voltar</button>${i.em_reais ? '' : '<button class="botao botao-dourado">Confirmar</button>'}</div></form>`;
  if (i.em_reais) return;
  const form = $('#form-quem', ficha), c = form.elements;
  const escolhidos = () => [...form.querySelectorAll('[name="abertos"]:checked')].map((x) => x.value);
  const previa = () => {
    const p = escolhidos();
    const deFora = p.filter((x) => x !== 'parceiras');
    $('[data-textos]', form).hidden = !deFora.length;
    const liga = i.ligado_a.map(item).filter((o) => o?.abertos.includes('parceiras')).map((o) => o.titulo).join(', ');
    const fase = ['meta', 'proposito'].includes(i.tipo) ? '' : FASES[i.situacao];
    $('#previa', form).innerHTML = (p.length ? '' : '<p style="margin:0">Só os sócios vão ver este item.</p>')
      + (p.includes('parceiras') ? `<p><strong>As parceiras vão ver:</strong></p><div class="pl-item"><strong>${escapar(i.titulo)}</strong>${i.descricao ? `<span>${escapar(i.descricao).replace(/\n/g, '<br>')}</span>` : ''}
          <span class="pl-info">${escapar([SITUACOES[i.situacao], i.responsavel, i.prazo].filter(Boolean).join(' · '))}</span>${i.alvo != null ? `<span class="pl-info">${escapar(`Meta: ${numero(i.alvo)} ${i.medida} · Hoje: ${i.atual ?? '-'}`)}</span>` : ''}${i.link ? `<span class="pl-info">${escapar(i.link)}</span>` : ''}${liga ? `<span class="pl-liga">→ ${escapar(liga)}</span>` : ''}</div>
          <p class="suave" style="margin:.7rem 0;font-size:.85rem">Notas e comentários não aparecem.</p>` : '')
      + (deFora.length ? `<p><strong>${deFora.includes('comunidade') ? 'Quem tem plano ativo vai ver, na Minha área:' : 'Os Membros Fundadores vão ver, na Minha área:'}</strong></p>${i.situacao === 'guardado' ? '<p>Nada por enquanto: o item está Guardado.</p>' : `<div class="pl-item">${fase ? `<span class="pl-info">${fase}</span>` : ''}<strong>${escapar(c.titulo_publico.value || 'Título')}</strong><span>${escapar(c.frase_publica.value || 'Frase')}</span></div>`}
          <p class="suave" style="margin:.7rem 0 0;font-size:.85rem">Nada além disso.</p>` : '');
  };
  form.addEventListener('input', previa);
  previa();
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const botao = $('.botao-dourado', form);
    botao.disabled = true;
    try {
      const p = escolhidos();
      await rpc('definir_publico_do_plano', { p_id: i.id, p_abertos: p, p_titulo_publico: c.titulo_publico.value, p_frase_publica: c.frase_publica.value });
      await recarregar();
      ficha.close();
      mostrar(`Pronto. Quem vê agora: ${quemVe(p)}.`, 'ok');
    } catch (e) { erroFicha(e.message); botao.disabled = false; }
  });
}

function abrir(i, tipo) {
  ficha.dataset.id = i?.id || '';
  if (mexe()) fichaDeEdicao(i, tipo); else fichaDeLeitura(i);
  if (!ficha.open) ficha.showModal();
  ficha.scrollTop = 0;
  if (!i) $('[name="titulo"]', ficha).focus();
}

document.addEventListener('click', (ev) => {
  const novo = ev.target.closest('[data-novo]'), ver = ev.target.closest('[data-abrir]');
  if (novo) abrir(null, novo.dataset.novo);
  else if (ver && item(ver.dataset.abrir)) abrir(item(ver.dataset.abrir));
});
ficha.addEventListener('click', async (ev) => {
  const i = item(ficha.dataset.id);
  const comentario = ev.target.closest('[data-apagar-comentario]');
  try {
    if (ev.target.closest('[data-fechar]')) ficha.close();
    else if (ev.target.closest('[data-voltar]')) abrir(i);
    else if (ev.target.closest('[data-quem-ve]')) { fichaDeQuemVe(i); ficha.scrollTop = 0; }
    else if (comentario) {
      if (!confirm('Apagar este comentário?')) return;
      await rpc('apagar_comentario_do_plano', { p_id: comentario.dataset.apagarComentario });
      await detalhes(i.id);
    } else if (ev.target.closest('[data-apagar]')) {
      if (!confirm(`Apagar "${i.titulo}" de vez, com os comentários? Se quiser só tirar do caminho, mude a situação para Guardado.`)) return;
      await rpc('apagar_plano', { p_id: i.id });
      await recarregar();
      ficha.close();
      mostrar('Apagado.', 'ok');
    }
  } catch (e) { erroFicha(e.message); }
});

async function iniciar() {
  if (!configurado) return mostrar('O login ainda está sendo configurado. Volte em breve.');
  if (!(await sessaoAtual())) return location.replace('entrar.html?voltar=planejamento.html');
  dados = await rpc('meu_planejamento');
  if (!dados.perfil) return mostrar('Esta página é só da equipe do Entre Estrelas.');
  mostrar('');
  $('#novo').hidden = !mexe();
  desenhar();
}
iniciar().catch((e) => {
  console.error(e);
  const falta = /does not exist|schema cache|Could not find the (function|table)/i.test(e?.message || '');
  mostrar(falta ? 'O planejamento ainda não foi ativado no banco (falta rodar o SQL 118).' : 'Não foi possível carregar o planejamento agora. Atualize a página em alguns minutos.', falta ? 'info' : 'erro');
});
