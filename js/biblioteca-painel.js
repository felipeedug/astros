// Painel da Biblioteca: gráficos que filtram a lista ao clicar (Felipe, 31/12/2026).
// Não guarda nada: o caminho são os próprios filtros da página (tema, planeta, signo, casa, aspecto, situação).
import { SITUACOES, MARCAS } from './biblioteca.js?v=20261231-unica';

export const CORES = { guardado: '#3E86C8', revisar: '#C98500', pronto: '#6A4FB3', usado: '#1F8A5B' };
const ORDEM = Object.keys(CORES);
const DIMENSOES = { tema: 'Tema', planetas: 'Planeta', signos: 'Signo', casas: 'Casa', aspectos: 'Aspecto', autoria: 'Autor' };
// Ao abrir um tema, o próximo gráfico que faz mais sentido
const DEPOIS_DO_TEMA = { Signos: 'signos', Casas: 'casas', Lua: 'signos' };
const escapar = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nome = (d, v) => (d === 'casas' ? `Casa ${v}` : v);
const textos = (n) => `${n} ${n === 1 ? 'texto' : 'textos'}`;

// valor(d) e mudar({ d: v }) leem e trocam os filtros da página
export function criarPainel(alvo, { valor, mudar, verLista }) {
  let caminho = [], escolhida = '', dica;
  const acertarCaminho = () => {
    const ativos = Object.keys(DIMENSOES).filter((d) => valor(d));
    caminho = [...caminho.filter((d) => ativos.includes(d)), ...ativos.filter((d) => !caminho.includes(d))];
  };
  const sugerida = (livres) => {
    const ultima = caminho[caminho.length - 1];
    const s = !ultima ? 'tema' : ultima === 'tema' ? DEPOIS_DO_TEMA[valor('tema', true)] || 'planetas' : ultima === 'planetas' ? 'signos' : 'planetas';
    return livres.includes(s) ? s : livres.find((d) => d !== 'tema') || livres[0];
  };
  const contar = (lista) => Object.fromEntries(ORDEM.map((s) => [s, lista.filter((i) => i.situacao === s).length]));
  const partes = (c) => ORDEM.filter((s) => c[s]).map((s) => `${SITUACOES[s]}: ${c[s]}`).join(' · ');
  function pilha(c) {
    return ORDEM.filter((s) => c[s]).map((s) => `<i style="flex:${c[s]} 0 0;background:${CORES[s]}"></i>`).join('');
  }

  function desenhar(lista, semSituacao) {
    acertarCaminho();
    const livres = Object.keys(DIMENSOES).filter((d) => !valor(d));
    const dim = livres.includes(escolhida) ? escolhida : sugerida(livres);
    const geral = contar(semSituacao), total = ORDEM.reduce((s, k) => s + geral[k], 0), situacao = valor('situacao');
    const pct = (n) => (total ? `${n && n / total < 0.01 ? 'menos de 1' : Math.round((n / total) * 100)}%` : '0%');

    // Barras
    let linhas = [], sem = 0;
    if (dim) {
      const grupos = new Map();
      for (const i of lista) {
        const vs = dim === 'tema' || dim === 'autoria' ? [i[dim].trim()].filter(Boolean) : i[dim];
        if (!vs.length) sem++;
        for (const v of vs) { if (!grupos.has(v)) grupos.set(v, []); grupos.get(v).push(i); }
      }
      linhas = [...grupos].map(([v, l]) => ({ v, n: l.length, c: contar(l) }));
      // Signos e casas na ordem do zodíaco; o resto, do maior para o menor
      if (dim === 'signos' || dim === 'casas') linhas.sort((a, b) => MARCAS[dim].indexOf(a.v) - MARCAS[dim].indexOf(b.v));
      else linhas.sort((a, b) => b.n - a.n || a.v.localeCompare(b.v, 'pt-BR'));
    }
    const maior = Math.max(1, ...linhas.map((l) => l.n));
    const focado = alvo.contains(document.activeElement) ? document.activeElement.dataset.foco : '';

    alvo.innerHTML = `
      <div class="pn-numeros">
        <button type="button" data-situacao="" data-foco="s-" aria-pressed="${!situacao}"><b>${total}</b><span>Total de textos</span></button>
        ${ORDEM.map((s) => `<button type="button" data-situacao="${s}" data-foco="s-${s}" aria-pressed="${situacao === s}"><b>${geral[s]}</b><span><i style="background:${CORES[s]}"></i>${escapar(SITUACOES[s])}</span><small>${pct(geral[s])}</small></button>`).join('')}
      </div>
      <div class="pn-geral" role="img" aria-label="${escapar(partes(geral) || 'Nenhum texto')}">${pilha(geral)}</div>
      <nav class="pn-caminho" aria-label="Onde você está">
        ${caminho.length ? '<button type="button" class="botao botao-leve botao-pequeno" data-voltar data-foco="voltar">← Voltar</button>' : ''}
        ${[...(caminho.length ? ['<button type="button" class="pn-elo" data-ate="-1">Tudo</button>'] : ['<strong>Tudo</strong>']),
          ...caminho.map((d, n) => (n === caminho.length - 1 ? `<strong>${escapar(nome(d, valor(d, true)))}</strong>` : `<button type="button" class="pn-elo" data-ate="${n}">${escapar(nome(d, valor(d, true)))}</button>`))].join('<span aria-hidden="true">›</span>')}
        <button type="button" class="pn-elo" data-ver>Ver ${lista.length === 1 ? 'o texto' : `os ${lista.length} textos`} ↓</button>
      </nav>
      ${dim ? `<div class="pn-dividir" role="group" aria-label="Dividir o gráfico por"><span>Ver por</span>${livres.map((d) => `<button type="button" data-dim="${d}" data-foco="d-${d}" aria-pressed="${d === dim}">${DIMENSOES[d]}</button>`).join('')}</div>
      <div class="pn-barras">${linhas.map((l) => `<button type="button" data-valor="${escapar(l.v)}" data-dica="${escapar(partes(l.c))}" aria-label="${escapar(`${nome(dim, l.v)}: ${textos(l.n)}. ${partes(l.c)}`)}">
        <span class="pn-nome">${escapar(nome(dim, l.v))}</span><span class="pn-trilho"><span class="pn-barra" style="width:${(l.n / maior) * 100}%">${pilha(l.c)}</span><b>${l.n}</b></span></button>`).join('')
        || '<p class="suave">Nenhum destes textos tem essa marca.</p>'}</div>
      <p class="suave pn-nota">${[!['tema', 'autoria'].includes(dim) && linhas.length > 1 ? 'Um texto pode aparecer em mais de uma barra.' : '',
        sem && linhas.length ? `${textos(sem)} sem ${dim === 'tema' ? 'tema' : dim === 'autoria' ? 'autor' : `${DIMENSOES[dim].toLowerCase()} marcad${dim === 'casas' ? 'a' : 'o'}`}.` : ''].filter(Boolean).join(' ')}</p>` : ''}
      <div class="pn-dica" hidden></div>`;
    dica = alvo.querySelector('.pn-dica');
    if (focado) alvo.querySelector(`[data-foco="${focado}"]`)?.focus({ preventScroll: true });
    alvo.dataset.dim = dim || '';
  }

  alvo.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if ('situacao' in d) mudar({ situacao: valor('situacao') === d.situacao ? '' : d.situacao });
    else if ('valor' in d) { escolhida = ''; mudar({ [alvo.dataset.dim]: d.valor }); alvo.querySelector('[data-voltar]')?.focus({ preventScroll: true }); }
    else if ('dim' in d) { escolhida = d.dim; mudar({}); }
    else if ('voltar' in d) { const u = caminho[caminho.length - 1]; escolhida = u; mudar({ [u]: '' }); }
    else if ('ate' in d) { const sair = caminho.slice(Number(d.ate) + 1); escolhida = sair[0]; mudar(Object.fromEntries(sair.map((x) => [x, '']))); }
    else if ('ver' in d) verLista();
  });
  const mostrar = (e) => {
    const b = e.target.closest?.('[data-dica]'); if (!dica) return;
    if (!b) { dica.hidden = true; return; }
    const r = b.getBoundingClientRect(), a = alvo.getBoundingClientRect();
    dica.textContent = b.dataset.dica; dica.hidden = false;
    dica.style.top = `${r.top - a.top - dica.offsetHeight - 2}px`;
    dica.style.left = `${Math.max(0, Math.min((e.clientX || r.left + 60) - a.left - dica.offsetWidth / 2, a.width - dica.offsetWidth))}px`;
  };
  alvo.addEventListener('pointermove', mostrar);
  alvo.addEventListener('focusin', mostrar);
  alvo.addEventListener('pointerleave', () => { if (dica) dica.hidden = true; });
  return { desenhar };
}
