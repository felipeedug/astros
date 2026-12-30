// Guia do talismã (guia.html?g=talisma): indica a área iluminada, ajuda a escolher as outras duas e monta o PDF com o nome.
// Regra do Felipe (29/12/2026): Sol = a área onde cai o Cazimi da virada (a mesma conta da Mensagem de Ano Novo);
// Saturno = o que a pessoa quer estruturar; Lua = o que pede cuidado. A indicação pode ser trocada.
// Os textos das áreas vêm do banco (entrega paga). O cálculo é feito no aparelho da pessoa: nada é enviado.
import { areaDaMensagem } from './mensagem-ano-novo.js?v=20261229a';
import { hasHistoricalBrazilianDst } from './daylight-saving.mjs';

const seguro = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const simples = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const ler = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.json(); };

let nucleo; // carregado uma vez só
export const carregarNucleo = () => (nucleo ||= import('../wasm/astro_legacy_wasm_v11_local.js').then(({ default: criar }) => criar({ locateFile: (a) => `./wasm/${a}` })));

// O mapa de nascimento calculado (houses e longitudes). null = sem dados ou sem a hora. Usado também em guia-oracao.js.
export async function mapaCalculado(salvo) {
  if (!salvo || salvo.hora_desconhecida) return null;
  const { countries } = await ler('data/cities/index.json');
  const pais = countries.find((c) => simples(c.name) === simples(salvo.pais));
  if (!pais) return null;
  const { cities } = await ler(`data/cities/${pais.file}`);
  const perto = (r) => Math.abs(r[2] - salvo.latitude) + Math.abs(r[3] - salvo.longitude);
  const mesmas = cities.filter((r) => simples(r[0]) === simples(salvo.cidade) && (!salvo.regiao || r[1] === salvo.regiao || pais.regions.length < 2));
  const cidade = mesmas.sort((a, b) => (salvo.latitude == null ? 0 : perto(a) - perto(b)))[0];
  if (!cidade) return null;
  const lugar = `${cidade[0]}, ${cidade[1]}, ${pais.name}`;
  const verao = await hasHistoricalBrazilianDst(lugar, salvo.data_nascimento);
  const mapa = JSON.parse((await carregarNucleo()).computeJsonApi('guia', salvo.data_nascimento, salvo.hora_nascimento.slice(0, 5), lugar, verao, cidade[2], cidade[3], cidade[4]));
  return mapa.houses?.length === 12 ? mapa : null;
}

// A área de nascimento (1 a 12) onde cai o céu da virada.
export async function indicar(salvo) {
  const mapa = await mapaCalculado(salvo);
  return mapa && areaDaMensagem(mapa.houses);
}

const PARTES = [
  { id: 'sol', verbo: 'iluminar', palavras: ['vitalidade', 'criatividade', 'confiança', 'brilho', 'presença'], astro: 'Sol', todos: 'O sol: iluminar', nome: 'Iluminar', tecnico: 'Vontade, vitalidade e consciência', simples: 'A força que faz você brilhar e aparecer.' },
  { id: 'saturno', verbo: 'estruturar', palavras: ['disciplina', 'maturidade', 'persistência', 'responsabilidade', 'firmeza'], astro: 'Saturno', todos: 'O símbolo do tempo: estruturar', nome: 'Estruturar', tecnico: 'Estrutura, tempo e maturidade', simples: 'A força que constrói com paciência, um passo de cada vez.',
    pergunta: 'O que você quer pôr de pé em 2027?', dica: 'Pense no que mudou para você neste ano, ou no que você vem adiando. O que faria mais diferença daqui a doze meses?' },
  { id: 'lua', verbo: 'cuidar', palavras: ['acolhimento', 'gentileza', 'proteção', 'imaginação', 'afeto'], astro: 'Lua', todos: 'A lua: cuidar', nome: 'Cuidar', tecnico: 'Emoções, memória e nutrição', simples: 'A força que acolhe e cuida do que você sente.',
    pergunta: 'O que está pedindo cuidado?', dica: 'Quase sempre é aquilo que a gente percebe e deixa para depois: o corpo, o descanso, uma conversa.' }
];

export function montar({ alvo, areas, pares, escrito, guardar, astro, nome, area, motivo }) {
  const rotulo = (n) => `${astro ? `Casa ${n}: ` : ''}${areas[n - 1].nome}`;
  if (area && !escrito.sol) escrito.sol = area;
  const tomTroca = area ? `Trocar é possível, mas a nossa indicação é ficar com ${seguro(rotulo(area))}.` : '';
  const indicacao = area
    ? `<p class="g-indica"><b>A nossa indicação para você: ${seguro(rotulo(area))}</b>${astro
      ? `O Cazimi de Sol e Mercúrio da virada cai na sua casa ${area}. É a área que mais recebe luz neste começo de ano.`
      : 'Olhamos os seus dados de nascimento: na virada do ano, é esta a área da sua vida que mais recebe luz. Vale aproveitar.'}</p>`
    : `<p class="g-indica"><b>${motivo === 'dados' ? 'Quer a nossa indicação?' : 'Escolha a que mais alegra você'}</b>${motivo === 'dados'
      ? 'Com os seus dados de nascimento, mostramos qual área da sua vida recebe mais luz na virada. <a href="index.html?meu-mapa=1#mapa">Cadastrar os meus dados</a> e depois voltar aqui.'
      : motivo === 'hora' ? 'A indicação depende da hora em que você nasceu, e ela não está no seu cadastro. Fique com a área que você quer ver brilhar.'
        : 'Não conseguimos calcular a sua indicação agora. Tente abrir de novo daqui a pouco ou fique com a área que você quer ver brilhar.'}</p>`;
  const opcoes = () => `<option value="">Escolha uma área</option>${areas.map((_, i) => `<option value="${i + 1}">${seguro(rotulo(i + 1))}</option>`).join('')}`;
  alvo.innerHTML = `<h2>3. As suas três escolhas</h2>
    <p>Cada símbolo fica com uma área da sua vida. Uma recebe luz, uma você estrutura e uma você cuida. Assim, o talismã fica equilibrado.</p>
    ${PARTES.map((p) => `<fieldset class="g-parte" data-parte="${p.id}"><legend>${astro ? `${p.astro}: ${p.verbo}` : p.todos}</legend>
      ${p.id === 'sol' ? indicacao : `<p><b>${p.pergunta}</b> ${p.dica}</p>`}
      <label>Área da vida <select data-area="${p.id}">${opcoes()}</select></label>
      <p class="g-orienta" aria-live="polite" hidden></p>
      <label>A sua palavra <input type="text" maxlength="40" data-palavra="${p.id}" placeholder="Uma destas ou outra"></label>
      <div class="g-palavras">${p.palavras.map((w) => `<button type="button" data-usar="${p.id}">${w}</button>`).join('')}</div></fieldset>`).join('')}
    <p class="g-nota" id="g-atencao" role="status" hidden></p>
    <label class="g-campo"><b>A sua frase para 2027</b><textarea data-frase rows="4" maxlength="400"></textarea></label>
    <p class="g-dica">Montamos a frase com as suas escolhas. Mude do seu jeito.</p>
    <button type="button" class="g-gerar" id="g-gerar">Gerar o meu guia em PDF</button>
    <p class="g-dica" id="g-gerar-aviso" role="status">O PDF sai com o seu nome, as suas escolhas e a leitura que está aberta agora: <b>${astro ? 'para astrólogos ou estudantes de astrologia' : 'para todos'}</b>. Para mudar, use os botões no alto da página. Se você abriu pelo WhatsApp, abra esta página no navegador para salvar. O que você escolhe fica guardado só neste aparelho.</p>`;

  const $ = (s) => alvo.querySelector(s);
  const v = (id) => Number(escrito[id]) || 0;
  const w = (id) => String(escrito[`palavra-${id}`] || '').trim();
  const fraseSugerida = () => {
    if (!v('sol') || !v('saturno') || !v('lua')) return '';
    const com = (id) => (w(id) ? ` com ${w(id)}` : '');
    return `Em 2027, eu ilumino ${areas[v('sol') - 1].para}${com('sol')}, estruturo${com('saturno')} ${areas[v('saturno') - 1].para} e cuido de mim${com('lua')}, olhando para ${areas[v('lua') - 1].para}.`;
  };
  function atualizar() {
    PARTES.forEach((p) => {
      const caixa = $(`[data-parte=${p.id}]`), n = v(p.id), o = caixa.querySelector('.g-orienta');
      caixa.querySelector('select').value = n || '';
      caixa.querySelector('input').value = escrito[`palavra-${p.id}`] || '';
      o.hidden = !n;
      o.textContent = n ? `${areas[n - 1][p.verbo]}${p.id === 'sol' && area && n !== area ? ` (${tomTroca})` : ''}` : '';
      caixa.querySelectorAll('[data-usar]').forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === w(p.id))));
    });
    const tres = PARTES.map((p) => v(p.id)), prontas = tres.filter(Boolean);
    let aviso = '';
    if (new Set(prontas).size < prontas.length) aviso = 'Você repetiu uma área. Escolha três diferentes: a intenção se espalha melhor.';
    else if (prontas.length === 3 && !prontas.some((n) => [1, 4, 6, 12].includes(n))) aviso = `As suas três escolhas olham para fora. Antes de fechar, pense se o corpo, a casa ou o descanso não estão pedindo um lugar em “cuidar”.`;
    $('#g-atencao').textContent = aviso; $('#g-atencao').hidden = !aviso;
    if (!escrito.fraseMinha) escrito.frase = fraseSugerida();
    $('[data-frase]').value = escrito.frase || '';
    guardar();
  }
  alvo.onchange = (e) => { const s = e.target.closest('[data-area]'); if (s) { escrito[s.dataset.area] = Number(s.value) || 0; atualizar(); } };
  alvo.oninput = (e) => {
    const p = e.target.closest('[data-palavra]'), f = e.target.closest('[data-frase]');
    if (p) { escrito[`palavra-${p.dataset.palavra}`] = p.value; atualizar(); }
    if (f) { escrito.frase = f.value; escrito.fraseMinha = Boolean(f.value.trim()); guardar(); }
  };
  alvo.onclick = async (e) => {
    const b = e.target.closest('[data-usar]');
    if (b) { escrito[`palavra-${b.dataset.usar}`] = b.textContent; atualizar(); return; }
    if (!e.target.closest('#g-gerar')) return;
    const tres = PARTES.map((p) => v(p.id)), aviso = $('#g-gerar-aviso');
    if (tres.some((n) => !n) || new Set(tres).size < 3) { aviso.textContent = 'Para gerar o PDF, escolha primeiro três áreas diferentes.'; aviso.classList.add('g-falta'); return; }
    if (PARTES.some((p) => !w(p.id))) { aviso.textContent = 'Falta escolher uma palavra para cada símbolo.'; aviso.classList.add('g-falta'); return; }
    aviso.classList.remove('g-falta'); aviso.textContent = 'Na janela que abriu, escolha “Salvar como PDF”.';
    await imprimir({ areas, pares, escrito, v, w, astro, nome, area });
  };
  atualizar();
}

// O PDF: só existe na impressão (css de guia.html). O nome vai na capa e no pé de todas as páginas.
// Sai só a leitura escolhida nos botões do alto (Felipe, 29/12/2026: lado a lado ficava ruim de ler).
async function imprimir({ areas, pares, escrito, v, w, astro, nome, area }) {
  const quem = seguro(nome || 'você'), desenho = document.querySelector('#g-texto .tri')?.outerHTML || '';
  const icones = [...document.querySelectorAll('#g-texto .g-simbolo svg')].map((s) => s.outerHTML); // sol, lua, saturno
  const desenhoDe = { sol: icones[0], lua: icones[1], saturno: icones[2] };
  const texto = (de, ate) => pares.slice(de, ate).map((x) => `<p>${seguro(x[astro ? 0 : 1])}</p>`).join('');
  const paginas = [
    `<h2>O talismã</h2><div class="corrido">${texto(0, 5)}</div>`,
    `<h2>O momento e o compromisso</h2><div class="corrido">${texto(5, 10)}</div><blockquote>${seguro(pares[10][astro ? 0 : 1])}</blockquote><p class="autora">Mara Muniz</p>`,
    `<h2>As suas três escolhas</h2>${PARTES.map((p) => {
      const n = v(p.id), a = areas[n - 1], indicada = p.id === 'sol' && area === n;
      return `<div class="escolha"><div class="simbolo">${desenhoDe[p.id] || ''}<div><h3>${astro ? `${p.astro} para a casa ${n}` : p.nome}</h3><p class="qual">${seguro(a.nome)}</p></div></div>
        <p>${astro ? `${p.tecnico}. ${seguro(a.casa)}` : p.simples}${indicada ? ` <b>${astro ? 'O Cazimi da virada cai nesta casa.' : 'É a área que mais recebe luz na virada.'}</b>` : ''}</p>
        <p class="junto"><b>${p.verbo[0].toUpperCase()}${p.verbo.slice(1)} com ${seguro(w(p.id))}.</b> ${seguro(a[p.verbo])}</p></div>`; }).join('')}`,
    `<h2>A sua frase para 2027</h2><blockquote>${seguro(escrito.frase)}</blockquote><h2 class="segundo">Separe antes</h2><ul><li><b>Massa de biscuit ou argila:</b> um pacote pequeno basta. Se for argila, prefira a que seca ao ar, sem forno.</li><li><b>Um lápis com ponta ou um palito de dentes,</b> para gravar os símbolos.</li><li><b>Se quiser pendurar:</b> um canudo, para fazer o furo, e um cordão ou fita.</li></ul><p class="aviso-material">Compre até o dia 31: no dia 1º, muitas lojas estão fechadas.</p>`,
    `<h2>Como fazer</h2>${desenho}
      <ol><li>Amasse a massa de biscuit ou a argila com calma, pensando nas suas três palavras.</li><li>Faça um triângulo com mais ou menos 6 cm de lado e 1 cm de espessura. Se for pendurar, fure perto da ponta de cima.</li>
      <li>Grave ${astro ? 'o Sol' : 'o sol'} no alto e diga: <b>${seguro(w('sol'))}</b>.</li><li>Grave ${astro ? 'a Lua' : 'a lua'} à esquerda e diga: <b>${seguro(w('lua'))}</b>.</li><li>Grave ${astro ? 'Saturno' : 'o símbolo do tempo'} à direita e diga: <b>${seguro(w('saturno'))}</b>.</li><li>Segure o talismã entre as mãos e leia a sua frase em voz alta.</li></ol>`,
    `<h2>${astro ? 'As 12 casas' : 'As 12 áreas da vida'}</h2><p>As suas três escolhas estão em destaque.</p>
      <div class="tabela">${areas.map((a, i) => `<p${PARTES.some((p) => v(p.id) === i + 1) ? ' class="minha"' : ''}><b>${astro ? `Casa ${i + 1}: ` : ''}${seguro(a.nome)}</b>${astro ? `<br>${seguro(a.casa)}` : ''}</p>`).join('')}</div>`,
    `<h2>Durante o ano</h2><p>Deixe secar à sombra, de um a três dias, e guarde por perto. A argila que não foi ao forno não pode molhar.</p><p>Uma vez por mês, segure o talismã, releia a sua frase e anote: <b>o que eu já fiz para esta intenção caminhar?</b></p>
      ${['Janeiro a março', 'Abril a junho', 'Julho a setembro', 'Outubro a dezembro'].map((m) => `<p class="trimestre"><b>${m}</b></p><div class="linhas"><i></i><i></i><i></i></div>`).join('')}`
  ];
  let folha = document.querySelector('#g-pdf');
  if (!folha) { folha = document.createElement('article'); folha.id = 'g-pdf'; document.body.append(folha); }
  folha.innerHTML = `<section class="capa"><img class="marca" src="images/logo-ee-dourado.webp" alt=""><h1>O talismã do novo ciclo de ${quem}</h1><img class="foto" src="images/guias/talisma.jpg" alt=""><p>1º de janeiro de 2027, da meia-noite ao meio-dia<br>(horário de Brasília)</p><p class="ouro">Texto de Mara Muniz</p><footer>Guia pessoal de ${quem} · Entre Estrelas</footer></section>
    ${paginas.map((h, i) => `<section>${h}<footer>Guia pessoal de ${quem} · Entre Estrelas · ${i + 2}</footer></section>`).join('')}`;
  await Promise.all([document.fonts.ready, ...[...folha.querySelectorAll('img')].map((i) => i.decode().catch(() => {}))]);
  const titulo = document.title;
  document.title = `${(nome || 'Entre Estrelas').replace(/[<>:"/\\|?*]/g, '').trim()} - Talismã 2027`;
  addEventListener('afterprint', () => { document.title = titulo; }, { once: true });
  window.print();
}
