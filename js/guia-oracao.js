// Guia da Oração do Mapa (guia.html?g=oracao-do-mapa): mostra as palavras do mapa da pessoa, ela escolhe e a oração se monta.
// Duas orações para todo mundo (Felipe, 30/12/2026): a da vida (Mapa da Vida) e a do ano (Mapa do Ano). Pode fazer uma ou as duas.
// Método da Mara: palavras do signo da casa 12 e dos planetas dentro dela; a área é a casa do regente do ascendente.
// Casa 12 sem planetas: valem as palavras do regente do signo dela (Felipe, 30/12/2026).
// As palavras e o texto da oração vêm do banco (entrega paga). O cálculo é feito no aparelho da pessoa: nada é enviado.
import { mapaCalculado, carregarNucleo } from './guia-talisma.js?v=20261230b';
import { REGENTES, PLANETAS, signoDe, casaDoPlaneta } from './mapa-do-ano-calculo.js?v=20261221o';
import { criarCeu } from './mapa-do-ano-ceu.js?v=20261221o';

const seguro = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const simples = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const dataBR = (iso) => iso.split('-').reverse().join('/');
// A oração do ano vale até um dia antes do próximo aniversário (Felipe, 30/12/2026)
const vespera = (iso) => { const [a, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(a, m - 1, d - 1)).toISOString().slice(0, 10); };
const buscar = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.json(); };

// O que o método pede do mapa: { signo: 0 a 11, planetas: os que estão na casa 12, casa: 1 a 12 }
export function doMapa({ houses, longitudes }) {
  return {
    signo: signoDe(houses[11]),
    planetas: PLANETAS.filter((p) => Number.isFinite(longitudes[p]) && casaDoPlaneta(longitudes[p], houses) === 12),
    casa: casaDoPlaneta(longitudes[REGENTES[signoDe(houses[0])]], houses)
  };
}
// Quem dá as palavras de apoio: os planetas da casa 12 ou, se ela estiver vazia, o regente do signo dela
export const apoioDe = (signo, dentro) => (dentro.length ? dentro : signo == null ? [] : [REGENTES[signo]]);

let vida = null;
export async function indicar(salvo) {
  vida = await mapaCalculado(salvo);
  return vida && doMapa(vida);
}
// O ano pessoal vai de um aniversário ao outro (a mesma conta de js/mapa-conta.js)
export function anosDe(nascimento, hoje = new Date()) {
  const iso = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  const atual = Number(iso.slice(0, 4)) - (iso.slice(5) >= nascimento.slice(5) ? 0 : 1);
  return [atual, atual + 1].map((ano) => ({ ano, inicio: `${ano}-${nascimento.slice(5)}`, fim: `${ano + 1}-${nascimento.slice(5)}`, passou: ano === atual }));
}
export async function mapaDoAno(natal, inicio, lugar) {
  const ceu = criarCeu(await carregarNucleo());
  const volta = ceu.retornoDoSol(natal.longitudes.Sun, Date.parse(`${inicio.replace(/-02-29$/, '-02-28')}T12:00:00Z`));
  return ceu.mapaEm(volta, Number(lugar.latitude), Number(lugar.longitude));
}
export const juntar = (palavras) => (palavras.length < 2 ? palavras.join('') : `${palavras.slice(0, -1).join(', ')} e ${palavras.at(-1)}`);

export function montar({ alvo, areas, signos, planetas, aberturas, modelo, orar, cuidado, escrito, guardar, astro, nome, area: daVida, motivo, mapa, localDoAno, salvarLocal }) {
  const anos = daVida ? anosDe(mapa.data_nascimento) : [];
  // Corrigiu os dados de nascimento: a oração do ano precisa ser aberta de novo antes de ir para o PDF
  const quando = daVida ? `${mapa.data_nascimento} ${mapa.hora_nascimento} ${mapa.cidade}` : '';
  escrito.vida ||= {}; escrito.anos ||= {};
  if (escrito.quando !== quando) { Object.values(escrito.anos).forEach((x) => { x.pronta = false; }); escrito.quando = quando; }
  let qual = 'vida', ano = anos[0]?.ano || 0, indicado = daVida, e = escrito.vida, local = null, trocando = false;
  const anual = () => qual === 'ano';
  const periodo = () => anos.find((x) => x.ano === ano);
  const doPeriodo = (p) => `de ${dataBR(p.inicio)} até ${dataBR(vespera(p.fim))}, um dia antes do próximo aniversário`;
  const nomeDoMapa = () => (anual() && indicado ? 'Mapa do Ano' : 'Mapa da Vida');

  // Enquanto a pessoa não troca, vale o mapa dela
  const signo = () => e.signo ?? indicado?.signo ?? null;
  const dentro = () => e.planetas ?? (e.signo == null ? indicado?.planetas : null) ?? [];
  const deApoiar = () => apoioDe(signo(), dentro());
  const casa = () => e.casa || indicado?.casa || 0;
  const minhas = (campo) => String(e[campo] || '').split(',').map((x) => x.trim()).filter(Boolean);
  const todas = () => [...new Set([...e.conexao, ...minhas('conexaoMinha'), ...e.apoio, ...minhas('apoioMinha')])];
  const palavrasDoSigno = () => (signo() == null ? [] : signos[signo()].palavras);
  // Palavra que já está nas de conexão não se repete nas de apoio
  const palavrasDoApoio = (x) => x.palavras.filter((w) => !palavrasDoSigno().includes(w));
  const rotulo = (n) => `${astro ? `Casa ${n}: ` : ''}${areas[n - 1].nome}`;
  const semMapa = {
    dados: 'Com os seus dados de nascimento, mostramos as palavras que nascem do seu mapa. <a href="index.html?meu-mapa=1#mapa">Cadastrar os meus dados</a> e depois voltar aqui.',
    hora: 'As palavras do mapa dependem da hora em que você nasceu, e ela não está no seu cadastro. Escolha o que mais parece com você: a oração também fica sua.',
    calculo: 'Não conseguimos ler o seu mapa agora. Tente abrir de novo daqui a pouco, ou escolha o que mais parece com você.'
  }[motivo];
  const botoes = (lista, tipo) => `<div class="g-palavras">${lista.map((w) => `<button type="button" data-tipo="${tipo}">${seguro(w)}</button>`).join('')}</div>`;
  const minha = (campo) => `<label style="margin-top:.8rem">Quer pôr outra palavra? <input type="text" maxlength="90" data-minha="${campo}" placeholder="Separe com vírgula"></label>`;
  const $ = (q) => alvo.querySelector(q);

  const cabecalho = () => `<h2>A sua oração, passo a passo</h2>
    <p>Você pode fazer uma oração <b>para a sua vida</b>, uma <b>para o seu ano</b> ou as duas. Cada uma tem as suas palavras.</p>
    <div class="g-leitura" role="group" aria-label="Escolha a oração"><button type="button" data-versao="vida" aria-pressed="${!anual()}">Para a minha vida</button><button type="button" data-versao="ano" aria-pressed="${anual()}">Para o meu ano</button></div>
    <p class="g-dica">${!anual() ? `Nasce do seu Mapa da Vida${astro ? ' (o Mapa Natal)' : ''} e vale para sempre.` : `Nasce do seu Mapa do Ano${astro ? ' (a Revolução Solar)' : ''} e vale ${periodo() ? doPeriodo(periodo()) : 'até um dia antes do próximo aniversário'}.`}</p>
    ${anual() && anos.length ? `<label class="g-parte g-cidade">Qual ano? <select data-ano>${anos.map((x) => `<option value="${x.ano}"${x.ano === ano ? ' selected' : ''}>${x.ano} a ${x.ano + 1}${x.passou ? ' (atual)' : ' (próximo)'}</option>`).join('')}</select></label>` : ''}`;

  // A cidade do aniversário muda muito o Mapa do Ano: sempre confirmada pela pessoa, e guardada para os dois produtos
  async function pedirCidade() {
    const p = periodo(), sugerida = local || mapa;
    alvo.innerHTML = `${cabecalho()}<form class="g-parte g-cidade"><p><b>${p.passou ? `Onde você estava no aniversário de ${dataBR(p.inicio)}?` : `Onde você vai estar no aniversário de ${dataBR(p.inicio)}?`}</b> A cidade desse dia muda as palavras do ano${p.passou ? ', mesmo se foi só uma viagem' : '. Se ainda não sabe, use a cidade onde você mora'}.</p>
      <label>País <select data-pais></select></label>
      <label>Cidade <input type="text" data-cidade list="g-cidades" autocomplete="off" maxlength="90"></label><datalist id="g-cidades"></datalist>
      <button type="submit" class="botao">Confirmar a cidade</button> <span role="status"></span></form>`;
    const f = $('form'), pais = $('[data-pais]'), campo = $('[data-cidade]'), aviso = $('form [role=status]');
    const { countries } = await buscar('data/cities/index.json');
    if (!f.isConnected) return;
    pais.innerHTML = countries.map((c) => `<option>${seguro(c.name)}</option>`).join('');
    pais.value = countries.find((c) => simples(c.name) === simples(sugerida.pais))?.name || 'Brasil';
    const daqui = async () => {
      const c = countries.find((x) => x.name === pais.value);
      const { cities } = await buscar(`data/cities/${c.file}`);
      return cities.map((r) => ({ texto: c.regions.length > 1 ? `${r[0]} (${r[1]})` : r[0], cidade: r[0], regiao: r[1], latitude: r[2], longitude: r[3], pais: c.name }));
    };
    let lista = await daqui();
    // Muitas cidades têm o mesmo nome: vale a mais perto do lugar informado
    const longe = (x) => (sugerida.latitude == null ? 0 : Math.abs(x.latitude - sugerida.latitude) + Math.abs(x.longitude - sugerida.longitude));
    const igual = lista.filter((x) => simples(x.cidade) === simples(sugerida.cidade) && (!sugerida.regiao || x.regiao === sugerida.regiao)).sort((a, b) => longe(a) - longe(b))[0];
    campo.value = igual?.texto || '';
    pais.addEventListener('change', async () => { campo.value = ''; lista = []; lista = await daqui(); });
    campo.addEventListener('input', () => {
      const q = simples(campo.value);
      if (q.length > 1) $('#g-cidades').innerHTML = lista.filter((x) => simples(x.texto).startsWith(q)).slice(0, 30).map((x) => `<option value="${seguro(x.texto)}"></option>`).join('');
    });
    f.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const q = simples(campo.value), certas = lista.filter((x) => simples(x.texto) === q), pelo = lista.filter((x) => simples(x.cidade) === q);
      const achada = certas[0] || (pelo.length === 1 ? pelo[0] : null);
      if (!achada) { aviso.textContent = pelo.length ? 'Há mais de uma com esse nome: escolha na lista.' : 'Escolha a cidade na lista de sugestões.'; return; }
      const { texto, ...lugar } = achada;
      aviso.textContent = 'Guardando…';
      const doAno = ano;
      try { const salvo = await salvarLocal(doAno, lugar); locais.set(doAno, salvo); trocando = false; if (anual() && ano === doAno) await abrir(); } catch (erro) { console.warn(erro); aviso.textContent = 'Não foi possível guardar agora. Tente de novo.'; }
    });
  }
  const locais = new Map();

  // Abre a oração escolhida (a da vida ou a de um ano)
  async function abrir() {
    if (!anual() || !daVida) {
      e = anual() ? (escrito.anos.livre ||= {}) : escrito.vida; indicado = anual() ? null : daVida;
      desenhar(); return;
    }
    const pedido = ano;
    alvo.innerHTML = `${cabecalho()}<p class="g-dica" role="status">Abrindo o seu ano…</p>`;
    try {
      if (!locais.has(pedido)) locais.set(pedido, await localDoAno(pedido));
      if (!anual() || ano !== pedido) return;
      local = locais.get(pedido);
      if (!local || trocando) { await pedirCidade(); return; }
      const lido = doMapa(await mapaDoAno(vida, periodo().inicio, local));
      if (!anual() || ano !== pedido) return;
      indicado = lido; e = (escrito.anos[pedido] ||= {});
      desenhar();
    } catch (erro) {
      console.warn(erro);
      if (anual() && ano === pedido) { locais.delete(pedido); alvo.innerHTML = `${cabecalho()}<p class="g-nota" role="status">Não conseguimos abrir o seu ano agora. Tente de novo em instantes.</p>`; }
    }
  }

  function desenhar() {
    const s = signo(), ps = deApoiar(), vazia = s != null && !dentro().length;
    e.conexao = (e.conexao || []).filter((w) => palavrasDoSigno().includes(w));
    const forcas = planetas.filter((x) => ps.includes(x.id));
    e.apoio = (e.apoio || []).filter((w) => forcas.some((x) => palavrasDoApoio(x).includes(w)));
    const escolheSigno = astro || !indicado;
    alvo.innerHTML = `${cabecalho()}
      ${indicado ? '' : `<p class="g-indica">${semMapa}</p>`}
      ${anual() && indicado ? `<p class="g-dica">Aniversário em <b>${seguro(local.cidade)}${local.regiao ? ` (${seguro(local.regiao)})` : ''}</b>. <button type="button" class="botao botao-leve botao-pequeno" data-trocar>Trocar a cidade</button></p>` : ''}
      <fieldset class="g-parte"><legend>1. Palavras de conexão</legend>
        <p>${astro ? 'O signo da casa 12 e o seu contato com a Força Superior.' : 'Elas falam da sua vida interior e do seu jeito de se ligar com algo maior.'} <b>Escolha uma ou mais que sejam fortes para você.</b></p>
        ${escolheSigno ? `<label>${astro ? 'Signo na casa 12' : 'Como você se liga com o que há de mais sagrado?'} <select data-signo><option value="">Escolha</option>${signos.map((x, i) => `<option value="${i}">${seguro(astro ? x.nome : x.jeito)}</option>`).join('')}</select></label>`
          : `<p class="g-indica"><b>${anual() ? 'O seu jeito de se ligar neste ano' : 'O seu jeito de se ligar'}: ${seguro(signos[s].jeito.toLowerCase())}</b>É o que o seu ${nomeDoMapa()} mostra sobre a sua vida interior.</p>`}
        ${s == null ? '' : botoes(palavrasDoSigno(), 'conexao') + minha('conexaoMinha')}</fieldset>
      <fieldset class="g-parte"><legend>2. Palavras de apoio</legend>
        ${astro ? `<p>Os planetas dentro da casa 12. Toque para pôr ou tirar. Se ela estiver vazia, vale o regente do signo.</p><div class="g-palavras" style="margin-bottom:1rem">${planetas.map((x) => `<button type="button" data-planeta="${x.id}" aria-pressed="${dentro().includes(x.id)}">${seguro(x.nome)}</button>`).join('')}</div>` : ''}
        ${ps.length ? `${astro ? '' : `<p>${ps.length > 1 ? 'Estas forças ajudam' : 'Esta força ajuda'} você ${anual() ? 'neste ano' : 'no caminho'}. <b>Escolha as palavras que fazem sentido.</b></p>`}
          ${forcas.map((x) => `<p style="margin-bottom:.4rem"><b>${seguro(astro ? `${x.nome}${vazia ? `, regente de ${signos[s].nome}` : ''}` : x.forca)}</b></p>${botoes(palavrasDoApoio(x), 'apoio')}`).join('<br>')}${minha('apoioMinha')}`
          : '<p>Escolha primeiro o passo 1, e as palavras de apoio aparecem aqui.</p>'}</fieldset>
      <fieldset class="g-parte"><legend>3. Para onde olhar</legend>
        ${indicado ? `<p class="g-indica"><b>A nossa indicação: ${seguro(rotulo(indicado.casa))}</b>${astro ? `É a casa onde está o regente do Ascendente ${anual() ? 'da Revolução Solar' : 'no Mapa Natal'}.` : `No seu ${nomeDoMapa()}, é a área da vida que pede mais atenção${anual() ? ' neste ano' : ' no seu caminho'}.`}</p>` : '<p>Qual área da sua vida está pedindo mais atenção?</p>'}
        <label>${astro ? 'Casa do regente do Ascendente' : 'Área da vida'} <select data-casa><option value="">Escolha uma área</option>${areas.map((_, i) => `<option value="${i + 1}">${seguro(rotulo(i + 1))}</option>`).join('')}</select></label>
        <p class="g-orienta" aria-live="polite" hidden></p></fieldset>
      <fieldset class="g-parte"><legend>4. A sua oração</legend>
        <label>Com quem você fala? <input type="text" maxlength="40" data-abertura></label>
        <div class="g-palavras" style="margin-bottom:1rem">${aberturas.map((w) => `<button type="button" data-abrir>${seguro(w)}</button>`).join('')}</div>
        <label class="g-campo g-oracao">${anual() ? 'A oração para o ano' : 'A oração para a vida'} <textarea data-oracao rows="4" maxlength="1500"></textarea></label>
        <p class="g-dica" data-dica></p><button type="button" class="botao botao-leve botao-pequeno" data-refazer hidden>Montar de novo com as minhas escolhas</button></fieldset>
      <button type="button" class="g-gerar">Gerar o meu PDF</button>
      <p class="g-dica" data-aviso role="status"><b data-quais></b> O PDF sai com o seu nome e na leitura ${astro ? 'para astrólogos ou estudantes de astrologia' : 'para todos'}. Se você abriu pelo WhatsApp, abra esta página no navegador para salvar. O que você escolhe fica guardado só neste aparelho.</p>`;
    atualizar();
  }
  const falta = () => (!todas().length ? 'Escolha pelo menos uma palavra.' : !casa() ? 'Escolha a área da vida para olhar.' : '');
  const montada = () => modelo.map((p) => p.replace('{abertura}', () => String(e.abertura || aberturas[0]).trim()).replace('{palavras}', () => juntar(todas())).replace('{area}', () => areas[casa() - 1].para)).join('\n\n');
  // As orações prontas que vão para o PDF: a da vida e a do ano aberto (ou a do ano mais novo já feito)
  const prontas = () => {
    const feitos = Object.keys(escrito.anos).filter((k) => escrito.anos[k].pronta && (k === 'livre' ? !daVida : anos.some((x) => String(x.ano) === k)));
    const doAno = feitos.includes(String(ano)) ? String(ano) : feitos.at(-1);
    return [escrito.vida.pronta && escrito.vida.resumo, doAno && escrito.anos[doAno].resumo].filter(Boolean);
  };

  function atualizar() {
    if ($('[data-signo]')) $('[data-signo]').value = signo() ?? '';
    const n = casa(), o = $('.g-orienta');
    $('[data-casa]').value = n || '';
    o.hidden = !n; o.textContent = n ? `${astro ? `${areas[n - 1].casa} ` : ''}${areas[n - 1].olhar}` : '';
    alvo.querySelectorAll('[data-tipo]').forEach((b) => b.setAttribute('aria-pressed', String(e[b.dataset.tipo].includes(b.textContent))));
    alvo.querySelectorAll('[data-minha]').forEach((c) => { if (c !== document.activeElement) c.value = e[c.dataset.minha] || ''; });
    const abertura = $('[data-abertura]');
    if (abertura !== document.activeElement) abertura.value = e.abertura || aberturas[0];
    alvo.querySelectorAll('[data-abrir]').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === (e.abertura || aberturas[0]))));
    if (!e.oracaoMinha) e.oracao = falta() ? '' : montada();
    const caixa = $('[data-oracao]');
    if (caixa !== document.activeElement) caixa.value = e.oracao || '';
    caixa.style.height = 'auto'; caixa.style.height = `${caixa.scrollHeight + 4}px`; // mostra a oração inteira, sem barra
    $('[data-refazer]').hidden = !e.oracaoMinha;
    $('[data-dica]').textContent = e.oracaoMinha ? 'Você mudou o texto, então ele não muda mais sozinho com as escolhas.' : falta() ? `${falta()} A oração aparece aqui.` : 'Montamos com as suas escolhas. Mude do seu jeito.';
    e.pronta = !falta() && Boolean(String(e.oracao || '').trim());
    e.resumo = e.pronta ? { ano: anual(), periodo: anual() && periodo() ? doPeriodo(periodo()) : '', ate: anual() && periodo() ? dataBR(vespera(periodo().fim)) : '', signo: signo(), planetas: deApoiar(), vazia: !dentro().length, casa: casa(), palavras: todas(), oracao: e.oracao } : null;
    const vao = prontas();
    if ($('[data-quais]')) $('[data-quais]').textContent = vao.length === 2 ? 'Vão as suas duas orações: a da vida e a do ano.' : vao.length ? `Vai a sua oração ${vao[0].ano ? 'para o ano' : 'para a vida'}. Se fizer a outra também, vão as duas no mesmo PDF.` : '';
    guardar();
  }
  alvo.onchange = (ev) => {
    if (ev.target.closest('[data-ano]')) { ano = Number(ev.target.value); trocando = false; abrir(); }
    if (ev.target.closest('[data-signo]')) { e.signo = ev.target.value === '' ? null : Number(ev.target.value); e.planetas = null; desenhar(); }
    if (ev.target.closest('[data-casa]')) { e.casa = Number(ev.target.value) || 0; atualizar(); }
  };
  alvo.oninput = (ev) => {
    const m = ev.target.closest('[data-minha]'), o = ev.target.closest('[data-oracao]');
    if (m) { e[m.dataset.minha] = m.value; atualizar(); }
    if (ev.target.closest('[data-abertura]')) { e.abertura = ev.target.value; atualizar(); }
    if (o) { e.oracao = o.value; e.oracaoMinha = Boolean(o.value.trim()); atualizar(); }
  };
  alvo.onclick = async (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.versao) { if (b.dataset.versao !== qual) { qual = b.dataset.versao; trocando = false; await abrir(); $(`[data-versao=${qual}]`)?.focus(); }
    } else if ('trocar' in b.dataset) { trocando = true; await abrir();
    } else if (b.dataset.tipo) {
      const lista = e[b.dataset.tipo], i = lista.indexOf(b.textContent);
      if (i < 0) lista.push(b.textContent); else lista.splice(i, 1);
      atualizar();
    } else if (b.dataset.planeta) {
      const id = b.dataset.planeta, antes = dentro();
      e.planetas = antes.includes(id) ? antes.filter((x) => x !== id) : [...antes, id];
      desenhar(); $(`[data-planeta=${id}]`).focus();
    } else if ('abrir' in b.dataset) { e.abertura = b.textContent; atualizar();
    } else if ('refazer' in b.dataset) { e.oracaoMinha = false; atualizar();
    } else if (b.classList.contains('g-gerar')) {
      const aviso = $('[data-aviso]'), vao = prontas();
      aviso.classList.toggle('g-falta', !vao.length);
      aviso.textContent = vao.length ? 'Na janela que abriu, escolha “Salvar como PDF”.' : falta() || 'Escreva a sua oração.';
      if (vao.length) await imprimir({ prontas: vao, areas, signos, planetas, orar, cuidado, astro, nome });
    }
  };
  abrir();
}

// O PDF: só existe na impressão (css de guia.html). O nome vai na capa e no pé de todas as páginas.
async function imprimir({ prontas, areas, signos, planetas, orar, cuidado, astro, nome }) {
  const quem = seguro(nome || 'você'), duas = prontas.length > 1;
  const caixa = (titulo, qual, texto) => `<div class="escolha"><h3>${titulo}</h3><p class="qual">${seguro(qual)}</p>${texto ? `<p style="margin:2mm 0 0">${seguro(texto)}</p>` : ''}</div>`;
  const daOracao = (v) => {
    const s = signos[v.signo], forcas = planetas.filter((x) => v.planetas.includes(x.id)), area = areas[v.casa - 1];
    const validade = v.ano ? `<p class="validade"><b>Validade:</b> ${seguro(v.periodo || 'até um dia antes do próximo aniversário')}.</p>` : '';
    return [`<h2>${v.ano ? 'As palavras do seu ano' : 'As palavras da sua vida'}</h2>${validade}
      ${s ? caixa('Palavras de conexão', astro ? `${s.nome} na casa 12` : s.jeito) : ''}
      ${forcas.length ? caixa('Palavras de apoio', astro ? (v.vazia ? `${forcas[0].nome}, regente de ${s.nome}` : `${juntar(forcas.map((x) => x.nome))} na casa 12`) : forcas.map((x) => x.forca).join('. ')) : ''}
      ${caixa('Para onde olhar', `${astro ? `Casa ${v.casa}, do regente do Ascendente: ` : ''}${area.nome}`, area.olhar)}
      <div class="escolha"><p class="junto"><b>As suas palavras:</b> ${seguro(juntar(v.palavras))}.</p></div>`,
    `<h2>${v.ano ? 'Oração do Mapa do Ano' : 'Oração do Mapa da Vida'}</h2>${validade}<blockquote class="oracao${v.oracao.length > 850 ? ' longa' : ''}">${v.oracao.split(/\n+/).filter((x) => x.trim()).map((x) => `<p>${seguro(x)}</p>`).join('')}</blockquote>`];
  };
  const paginas = [
    `<h2>O que é orar</h2><div class="corrido">${orar.map((x) => `<p>${seguro(x[astro ? 0 : 1])}</p>`).join('')}</div><p class="autora">Mara Muniz</p>`,
    ...prontas.flatMap(daOracao),
    `<h2>Como usar</h2><ol><li>Escolha um lugar tranquilo, onde ninguém vai atrapalhar você.</li><li>Respire fundo algumas vezes, até a cabeça, a palavra e o coração andarem no mesmo ritmo.</li><li>Leia ${duas ? 'as suas orações' : 'a sua oração'} em voz alta. Antes de dormir é um bom momento.</li><li>Repita pelos dias que quiser. Pode ser o ano inteiro.</li></ol>
      <h3 style="margin:9mm 0 2mm">O que mudou em mim</h3><p>Anote quando quiser.</p><div class="linhas">${'<i></i>'.repeat(8)}</div><p class="aviso-material">${seguro(cuidado)}</p>`
  ];
  let folha = document.querySelector('#g-pdf');
  if (!folha) { folha = document.createElement('article'); folha.id = 'g-pdf'; document.body.append(folha); }
  folha.className = 'vivencia'; // goiaba, a cor das vivências (Felipe, 30/12/2026)
  const doAno = prontas.find((v) => v.ano), produto = prontas.every((v) => v.ano) ? 'Oração do Mapa do Ano' : 'Oração do Mapa da Vida';
  folha.innerHTML = `<section class="capa"><img class="marca" src="images/logo-ee-dourado.webp" alt=""><h1>${duas ? 'As orações' : 'A oração'} de ${quem}</h1><img class="foto inteira" src="images/ofertas/oracao-do-mapa.webp" alt=""><p>${duas ? 'Uma para a vida e uma para o ano, com as suas palavras' : `Uma oração para ${prontas[0].ano ? 'o ano' : 'a vida'}, com as suas palavras`}${doAno?.ate ? `<br>${duas ? 'A do ano vale' : 'Vale'} até ${seguro(doAno.ate)}` : ''}</p><p class="ouro">Método de Mara Muniz</p><footer>${produto} de ${quem} · Entre Estrelas</footer></section>
    ${paginas.map((h, i) => `<section>${h}<footer>${produto} de ${quem} · Entre Estrelas · ${i + 2}</footer></section>`).join('')}`;
  await Promise.all([document.fonts.ready, ...[...folha.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))]);
  const titulo = document.title;
  document.title = `${(nome || 'Entre Estrelas').replace(/[<>:"/\\|?*]/g, '').trim()} - ${produto}`;
  addEventListener('afterprint', () => { document.title = titulo; }, { once: true });
  window.print();
}
