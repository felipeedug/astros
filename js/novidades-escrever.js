// "Vídeos e textos" (gravacoes.html) → aba ✨ Novidades (supabase/106).
// A equipe escreve o rascunho (ou cola o rascunho da semana); só a administração publica.
import { escapar, PUBLICOS, dataCurta, hojeISO, listarNovidades, rpcNovidades, htmlNovidade, lerRascunho, palavrasAEvitar, faltaSQL } from './novidades.js?v=20261218-colar';

export async function montarNovidades(caixa, { admin = false, aoMudar = () => {} } = {}) {
  let lista = [];
  caixa.innerHTML = `<link rel="stylesheet" href="css/novidades.css?v=20261218-novidades">
    <h2 style="margin-top:0">✨ Novidades</h2>
    <p class="suave">O que mudou no site, para os <strong>membros</strong> (página Novidades e cartão na Minha área) ou para a <strong>equipe</strong> (menu Equipe). O rascunho só aparece aqui; ${admin ? 'ele vai ao ar quando você clica em <strong>Publicar</strong>.' : 'ele vai ao ar quando a administração publica.'}</p>
    <p class="aviso" data-aviso role="status"></p>
    <details class="evento-admin" data-colar><summary><strong>📋 Colar o rascunho da semana</strong></summary>
      <div class="f" style="margin-top:.8rem"><label>Cole aqui o texto inteiro do arquivo <small>(conteudo/novidades, preparado toda segunda-feira)</small>
        <textarea class="roteiro" data-texto-colado placeholder="## MEMBROS&#10;&#10;### Título da novidade&#10;Data: 18/12/2026&#10;Link: minha-jornada.html&#10;Botão: Ver a minha Jornada&#10;&#10;O texto da novidade…"></textarea></label>
        <div class="acoes"><button type="button" class="botao botao-dourado" data-criar>Criar os rascunhos</button></div></div></details>
    <form class="f" style="margin-top:1.2rem">
      <h3 style="margin:0" data-titulo-form>Nova novidade</h3>
      <input type="hidden" name="id">
      <div class="duas">
        <label>Para quem <select name="publico">${Object.entries(PUBLICOS).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
        <label>Data da novidade <input type="date" name="dia" required></label>
      </div>
      <label>Título <input name="titulo" maxlength="120" required placeholder="Ex.: A sua Jornada agora tem uma página só dela"></label>
      <label>Texto curto <textarea name="texto" rows="5" maxlength="1500" placeholder="O que mudou e para que serve, em duas ou três frases."></textarea></label>
      <div class="duas">
        <label>Link <small>(opcional: página do site ou https://)</small><input name="link" maxlength="300" placeholder="minha-jornada.html"></label>
        <label>Texto do botão <small>(opcional)</small><input name="link_texto" maxlength="60" placeholder="Ver a minha Jornada"></label>
      </div>
      <p class="devolvido" data-palavras hidden></p>
      <div class="acoes"><button class="botao botao-dourado" type="submit">Salvar</button><button class="botao botao-leve" type="button" data-limpar>Nova novidade</button></div>
    </form>
    <h3 style="margin-top:1.8rem">Rascunhos</h3><div data-rascunhos></div>
    <h3 style="margin-top:1.8rem">Publicadas</h3><div data-publicadas></div>`;

  const $ = (s) => caixa.querySelector(s);
  const form = $('form');
  const avisar = (texto, erro = false) => { $('[data-aviso]').textContent = texto; $('[data-aviso]').className = `aviso aviso-${erro ? 'erro' : 'ok'}`; };
  const semBarra = (link) => link.trim().replace(/^https?:\/\/(www\.)?entreestrelas\.com\/?/i, '').replace(/^\/+/, '');
  const aEvitar = (n) => (n.publico === 'membros' ? palavrasAEvitar(`${n.titulo} ${n.texto} ${n.link_texto}`) : []);
  const htmlEvitar = (palavras) => `<strong>Para os membros, evite:</strong> ${palavras.map(escapar).join(', ')}.`;

  function conferirPalavras() {
    const achadas = aEvitar(Object.fromEntries(new FormData(form)));
    $('[data-palavras]').hidden = !achadas.length;
    $('[data-palavras]').innerHTML = achadas.length ? htmlEvitar(achadas) : '';
  }
  function limpar() { form.reset(); form.id.value = ''; form.dia.value = hojeISO(); $('[data-titulo-form]').textContent = 'Nova novidade'; conferirPalavras(); }

  function cartao(n) {
    const publicada = n.situacao === 'publicada';
    const evitar = publicada ? [] : aEvitar(n);
    const b = (acao, texto, classe = 'botao-leve') => `<button type="button" class="botao ${classe} botao-pequeno" data-acao="${acao}" data-id="${n.id}">${texto}</button>`;
    return `<div style="margin:.8rem 0 1.2rem"><p style="margin:0 0 .3rem"><span class="selo${n.publico === 'equipe' ? ' selo-cinza' : ''}">${PUBLICOS[n.publico]}</span></p>
      ${htmlNovidade(n)}
      ${evitar.length ? `<p class="devolvido">${htmlEvitar(evitar)}</p>` : ''}
      <div class="acoes" style="margin-top:.5rem">${admin && !publicada ? b('publicar', '✓ Publicar', 'botao-dourado') : ''}${admin || !publicada ? b('editar', 'Editar') : ''}${admin && publicada ? b('recolher', 'Tirar do ar') : ''}${admin || !publicada ? b('apagar', 'Apagar') : ''}</div></div>`;
  }
  async function carregar() {
    lista = await listarNovidades();
    const rascunhos = lista.filter((n) => n.situacao === 'rascunho');
    const publicadas = lista.filter((n) => n.situacao === 'publicada');
    $('[data-rascunhos]').innerHTML = rascunhos.map(cartao).join('') || '<p class="vazio">Nenhum rascunho esperando revisão.</p>';
    $('[data-publicadas]').innerHTML = publicadas.map(cartao).join('') || '<p class="vazio">Nenhuma novidade publicada ainda.</p>';
    aoMudar(rascunhos.length);
  }
  const explicar = (erro) => (faltaSQL(erro) ? 'Falta um passo no banco: rode o arquivo supabase/106_novidades.sql no SQL Editor do Supabase.' : erro.message);
  const salvar = (d) => rpcNovidades('salvar_novidade', {
    p_id: d.id || null, p_publico: d.publico, p_dia: d.dia || null, p_titulo: d.titulo, p_texto: d.texto, p_link: semBarra(d.link), p_link_texto: d.link_texto
  });

  form.addEventListener('input', conferirPalavras);
  $('[data-limpar]').addEventListener('click', limpar);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const botao = form.querySelector('[type=submit]');
    botao.disabled = true;
    try {
      const d = Object.fromEntries(new FormData(form));
      const antes = lista.find((n) => n.id === d.id);
      await salvar(d);
      await carregar();
      limpar();
      avisar(antes?.situacao === 'publicada' ? '✓ Salvo. A mudança já aparece na página.' : '✓ Salvo como rascunho.');
    } catch (erro) { avisar(explicar(erro), true); }
    finally { botao.disabled = false; }
  });

  $('[data-criar]').addEventListener('click', async (e) => {
    const campo = $('[data-texto-colado]');
    const itens = lerRascunho(campo.value);
    if (!itens.length) { avisar('Não encontrei novidades nesse texto. Copie o arquivo inteiro, desde a linha MEMBROS. Cada novidade precisa ter o título e, logo abaixo, a linha "Data:".', true); return; }
    e.target.disabled = true;
    let criadas = 0, repetidas = 0;
    try {
      for (const item of itens) {
        const dia = item.dia || hojeISO();
        if (lista.some((n) => n.publico === item.publico && n.titulo === item.titulo && n.dia === dia)) { repetidas += 1; continue; }
        await salvar({ ...item, dia });
        lista.push({ ...item, dia });
        criadas += 1;
      }
      campo.value = '';
      $('[data-colar]').open = false;
      await carregar();
      avisar(`✓ ${criadas} ${criadas === 1 ? 'rascunho criado' : 'rascunhos criados'}.${repetidas ? ` ${repetidas} já ${repetidas === 1 ? 'existia e foi pulado' : 'existiam e foram pulados'}.` : ''}${criadas ? ' Revise cada um antes de publicar.' : ''}`);
    } catch (erro) {
      await carregar().catch(() => {});
      avisar(`${explicar(erro)}${criadas ? ` (${criadas} já tinham sido criados; pode clicar de novo, que eles não se repetem.)` : ''}`, true);
    } finally { e.target.disabled = false; }
  });

  caixa.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-acao]');
    const n = b && lista.find((x) => x.id === b.dataset.id);
    if (!n) return;
    const acao = b.dataset.acao;
    if (acao === 'editar') {
      ['id', 'publico', 'dia', 'titulo', 'texto', 'link', 'link_texto'].forEach((c) => { form[c].value = n[c] || ''; });
      $('[data-titulo-form]').textContent = `Editar: ${n.titulo}`;
      conferirPalavras();
      form.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (acao === 'apagar' && !confirm(`Apagar "${n.titulo}"? Não dá para desfazer.`)) return;
    b.disabled = true;
    try {
      if (acao === 'apagar') await rpcNovidades('apagar_novidade', { p_id: n.id });
      else await rpcNovidades('publicar_novidade', { p_id: n.id, p_publicar: acao === 'publicar' });
      if (form.id.value === n.id) limpar();
      await carregar();
      avisar({ publicar: `✓ Publicada: "${n.titulo}" (${dataCurta(n.dia)}) já está na página.`, recolher: '✓ Saiu do ar e voltou para os rascunhos.', apagar: '✓ Apagada.' }[acao]);
      $('[data-aviso]').scrollIntoView({ behavior: 'smooth', block: 'center' });
    } catch (erro) { avisar(explicar(erro), true); b.disabled = false; }
  });

  limpar();
  await carregar().catch((erro) => avisar(explicar(erro), true));
}
