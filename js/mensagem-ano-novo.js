// Mensagem de Ano Novo 2027 (produto tema-do-ano-2027): abertura, a área da pessoa e fechamento.
// Regra do Felipe: a área é a casa do mapa de nascimento onde cai o Sol de 1º/01/2027, 0h, em São Paulo.
// Textos: conteudo/produtos/tema-do-ano-2027/mensagem-de-ano-novo.md → tools/gerar_mensagem_ano_novo.mjs
import { casaDe } from './mapa-do-ano-calculo.js?v=20261221o';

const VERSAO = '20261221d';
export const SOL_DE_ANO_NOVO = 280.45; // 10°27 de Capricórnio
// Orbe de 2 graus, e não os 5 do mapa de nascimento: aqui é o céu de um dia só (Felipe, 21/12/2026)
const ORBE = 2;
export const areaDaMensagem = (casas) => casaDe(SOL_DE_ANO_NOVO + ORBE, casas);

const seguro = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const formatado = (t) => seguro(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
const itens = (x) => x.map((i) => `<li>${formatado(i)}</li>`).join('');
const DESENHO = {
  titulo: (x) => `<h2>${formatado(x)}</h2>`, p: (x) => `<p>${formatado(x)}</p>`,
  citacao: (x) => `<blockquote>${formatado(x)}</blockquote>`,
  lista: (x) => `<ul>${itens(x)}</ul>`, passos: (x) => `<ol>${itens(x)}</ol>`
};
const emHTML = (blocos) => blocos.map((b) => DESENHO[b.t](b.x)).join('');

export function mensagemEmHTML(textos, casa, nome) {
  const [titulo, ...abertura] = textos.abertura;
  const [saudacao, resto] = titulo.x.split(/(?<=!)\s+/);
  const area = textos.areas[casa];
  const cartao = textos.fechamento.findLastIndex((b) => b.t === 'titulo'); // o último título abre o cartão dos fogos
  return `<header class="mensagem-capa"><img src="images/logo-ee-dourado.webp" alt="Entre Estrelas">
      <h1>${seguro(saudacao)}<br>${seguro(resto)}</h1>${nome ? `<p>Para ${seguro(nome)}</p>` : ''}</header>
    <section>${emHTML(abertura)}</section>
    <section class="mensagem-area"><p class="mensagem-olho">A sua área em 2027</p><h2>${seguro(area.nome)}</h2>${emHTML(area.blocos)}</section>
    <section>${emHTML(textos.fechamento.slice(0, cartao))}</section>
    <section class="mensagem-cartao"><img src="images/feliz-ano-novo.webp?v=praia" width="1200" height="840" alt="Um grupo de pessoas de branco na praia, olhando os fogos no céu">
      <div>${emHTML(textos.fechamento.slice(cartao))}</div></section>`;
}

export async function mostrarMensagem({ casas, nome, voltar }) {
  const buscar = async (endereco) => { const r = await fetch(endereco); if (!r.ok) throw new Error('A mensagem não carregou.'); return r.json(); };
  const folha = document.createElement('link');
  folha.rel = 'stylesheet';
  folha.href = `css/mensagem-ano-novo.css?v=${VERSAO}`;
  const pronta = new Promise((resolve) => { folha.onload = resolve; folha.onerror = resolve; });
  document.head.append(folha);
  const [textos] = await Promise.all([buscar(`data/mensagem-ano-novo-2027.json?v=${VERSAO}`), pronta]);
  const casa = areaDaMensagem(casas);
  const pagina = document.createElement('main');
  pagina.className = 'mensagem';
  const barra = `<nav class="mensagem-barra">${voltar}<button type="button" data-imprimir>Imprimir ou salvar PDF</button></nav>`;
  pagina.innerHTML = `${barra}<article>${mensagemEmHTML(textos, casa, nome)}</article>${barra}`;
  pagina.querySelectorAll('[data-imprimir]').forEach((b) => b.addEventListener('click', async () => {
    await document.fonts.ready;
    const titulo = document.title;
    document.title = `${(nome || 'Entre Estrelas').replace(/[<>:"/\\|?*]/g, '').trim()} - Mensagem de Ano Novo 2027`;
    window.addEventListener('afterprint', () => { document.title = titulo; }, { once: true });
    window.print();
  }));
  document.title = 'Entre Estrelas: Mensagem de Ano Novo 2027';
  document.body.classList.add('mensagem-aberta');
  document.body.append(pagina);
  window.scrollTo({ top: 0 });
  return casa;
}
