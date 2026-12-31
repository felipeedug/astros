// Liga a página do mapa (index.html#mapa) ao cadastro do cliente.
//
//   index.html?meu-mapa=1#mapa  → cliente logado. Se já tem dados salvos, vê SÓ a
//                                 interpretação do Mapa da Vida, já gerada (o
//                                 formulário, a mandala e as configurações ficam
//                                 escondidos; o PDF continua com a mandala).
//                                 Se ainda não tem dados, preenche uma única vez.
//   index.html?meu-mapa=1&modo=ano#mapa → cliente logado, Mapa do Ano: confirma a cidade
//                                 onde passou o último aniversário (vem a de nascimento)
//                                 e abre a leitura (js/mapa-do-ano-tela.js). A equipe já vê;
//                                 Fundadores e público, nas datas de LEITURA_DO_ANO.
//   index.html?meu-mapa=1&modo=ano-novo#mapa → Mensagem de Ano Novo 2027 (js/mensagem-ano-novo.js), do produto
//                                 tema-do-ano-2027. Com ?cliente=<id> no lugar de meu-mapa, a administração lê a de alguém.
//   Sem dados salvos, o cliente vê uma tela própria (data, hora com "não sei" e cidade) e,
//   ao salvar, a leitura abre sozinha. Quem não sabe a hora recebe a versão enxuta.
//   index.html?cliente=<id>#mapa → admin: abre/cadastra/corrige os dados de um cliente
//                                 (tela completa, como hoje).
//   index.html?cliente=<id>&modo=ano#mapa → admin: lê o Mapa do Ano de um cliente (botão
//                                 no Painel). A cidade escolhida aqui não é gravada no cadastro.
import {
  configurado, sessaoAtual, meuCadastro, mapaProprio, salvarMapaProprio, admBuscarCliente, escapar, meusProdutos,
  localDoAniversario, salvarLocalDoAniversario, minhasAssinaturas, registrarAcesso
} from './portal.js?v=20261210-um-passo';

const parametros = new URLSearchParams(location.search);
const modoProprio = parametros.has('meu-mapa');
const clienteAlvoId = parametros.get('cliente');
const modoFerramenta = parametros.has('ferramenta');      // ferramentas gratuitas: basta ter cadastro
const modoAdmin = parametros.has('acesso-mapas');         // tela completa antiga: só administradores
const modoAno = (modoProprio || Boolean(clienteAlvoId)) && parametros.get('modo') === 'ano'; // Mapa do Ano
const modoAnoNovo = (modoProprio || Boolean(clienteAlvoId)) && parametros.get('modo') === 'ano-novo'; // Mensagem de Ano Novo
const linkVoltar = clienteAlvoId ? '<a href="admin.html">← Voltar ao Painel</a>' : '<a href="minha-area.html">← Voltar à minha área</a>';
const mapa = window.entreEstrelasMapa;

// Quem pode ver o quê: o Mapa da Vida completo só com o produto liberado (compra, presente
// ou plano de Membro Fundador). Os capítulos gratuitos (?capitulo=…) bastam estar liberados.
const CAPITULOS_GRATUITOS = ['quem-voce-e', 'como-voce-ama', 'mapa-da-vida-resumido'];
const capitulo = parametros.get('capitulo');
const produtoNecessario = modoAnoNovo ? 'tema-do-ano-2027' : modoAno ? 'mapa-do-ano' : CAPITULOS_GRATUITOS.includes(capitulo) ? capitulo : 'mapa-da-vida';
async function temAcessoAoMapa(eu) {
  if (['admin', 'astrologa'].includes(eu.papel)) return true;
  const produtos = await meusProdutos().catch(() => []);
  return produtos.some((p) => p.slug === produtoNecessario && p.liberado);
}
// Sem acesso: esconde mandala, interpretação e PDF (o formulário continua, para salvar os dados)
function travarMapa() { document.body.classList.add('mapa-bloqueado'); }
function destravarMapa() { document.body.classList.remove('mapa-bloqueado'); }
// Começa travado (enquanto confere o acesso), para não sobrar nenhum instante de brecha
if (modoProprio || (modoFerramenta && location.hash === '#mapa')) travarMapa();
function mostrarConvite(dadosSalvos) {
  fecharTela();
  document.body.classList.add('mapa-bloqueado', 'mapa-bloqueado--convite');
  document.querySelector('#mapa').prepend(faixa);
  if (modoAnoNovo) {
    avisar(`<div class="convite-mapa">
      <h2>A sua Mensagem de Ano Novo está a um passo</h2>
      <p>O Tema do Ano de 2027 mostra a área da sua vida que pede preparo de janeiro a março. Ele é liberado com a compra.</p>
      <div class="convite-mapa-acoes">
        <a class="convite-mapa-botao" href="minha-area.html?comprar=tema-do-ano-2027">Quero o meu Tema do Ano</a>
        <a class="convite-mapa-link" href="produto.html?p=tema-do-ano-2027">Saiba mais</a>
        <a class="convite-mapa-link" href="minha-area.html">Voltar à minha área</a>
      </div>
    </div>`);
    window.scrollTo({ top: 0 });
    return;
  }
  if (modoAno) {
    avisar(`<div class="convite-mapa">
      ${dadosSalvos ? '<p class="convite-mapa-ok">✓ Seus dados de nascimento estão salvos.</p>' : ''}
      <h2>Seu Mapa do Ano está a um passo</h2>
      <p>O Mapa do Ano mostra o seu ano pessoal, de um aniversário ao outro. Ele é liberado com a compra.</p>
      <div class="convite-mapa-acoes">
        <a class="convite-mapa-botao" href="minha-area.html?comprar=mapa-do-ano">Quero o meu Mapa do Ano</a>
        <a class="convite-mapa-link" href="produto.html?p=mapa-do-ano">Saiba mais</a>
        <a class="convite-mapa-link" href="minha-area.html">Voltar à minha área</a>
      </div>
    </div>`);
    window.scrollTo({ top: 0 });
    return;
  }
  avisar(`<div class="convite-mapa">
    ${dadosSalvos ? '<p class="convite-mapa-ok">✓ Seus dados de nascimento estão salvos.</p>' : ''}
    <h2>Seu Mapa da Vida completo está a um passo</h2>
    <p>O Mapa da Vida completo, com as 12 seções e o PDF, é liberado com a compra ou para quem é Membro Fundador.</p>
    <div class="convite-mapa-acoes">
      <a class="convite-mapa-botao" href="minha-area.html?comprar=mapa-da-vida">Quero o meu Mapa da Vida · R$ 35,90</a>
      <a class="convite-mapa-link" href="index.html?meu-mapa=1&amp;capitulo=mapa-da-vida-resumido#mapa">Ver o resumo gratuito</a>
      <a class="convite-mapa-link" href="minha-area.html">Voltar à minha área</a>
    </div>
  </div>`);
  window.scrollTo({ top: 0 });
}
const form = document.querySelector('#birth-form');
const painelGrafico = document.querySelector('#mapa .chart-panel');

const faixa = document.createElement('div');
faixa.className = 'faixa-conta';
faixa.hidden = true;
faixa.setAttribute('role', 'status');
form.before(faixa);
const avisar = (html) => { faixa.innerHTML = html; faixa.hidden = false; };

function urlEntrar() {
  return `entrar.html?voltar=${encodeURIComponent(`index.html?${parametros.toString()}${location.hash || '#mapa'}`)}`;
}

async function preencherEGerar(dados, travar) {
  const ok = await mapa.fill(dados);
  if (!ok) {
    avisar('Não conseguimos localizar a cidade salva no catálogo. Fale com a gente pelo WhatsApp para corrigir.');
    return false;
  }
  mapa.setLocked(travar);
  await mapa.render();
  return true;
}

// Visão do cliente: só a interpretação, já aberta.
async function mostrarSoInterpretacao() {
  fecharTela();
  document.body.classList.add('so-interpretacao');
  painelGrafico.prepend(faixa);
  // Espera o núcleo de cálculo (WebAssembly) para a interpretação sair do cálculo exato.
  if (window.astroWasmLoading) {
    avisar('Preparando sua leitura…');
    await new Promise((resolve) => {
      window.addEventListener('astro-wasm-ready', resolve, { once: true });
      setTimeout(resolve, 20000); // se o núcleo falhar, não deixa a pessoa esperando para sempre
    });
    await mapa.render();
  }
  await mapa.showInterpretation();
  avisar('<a href="minha-area.html">← Voltar à minha área</a>');
  window.scrollTo({ top: 0 });
}

// ---------- Telas do cliente (formulário de nascimento, cidade do aniversário, avisos) ----------
// Uma tela própria, bonita e curta, por cima da ferramenta (que fica escondida).
let tela = null;
function abrirTela(html) {
  if (!tela) {
    tela = document.createElement('section');
    tela.className = 'tela-cliente';
    tela.setAttribute('aria-live', 'polite');
    document.querySelector('#mapa').prepend(tela);
  }
  devolverSeletores();
  document.body.classList.add('cliente-etapa');
  tela.hidden = false;
  tela.innerHTML = `<div class="tela-cliente-cartao">${html}${linkVoltar.replace('<a ', '<a class="tela-cliente-voltar" ')}</div>`;
  window.scrollTo({ top: 0 });
  return tela;
}
function fecharTela() {
  devolverSeletores();
  document.body.classList.remove('cliente-etapa');
  if (tela) tela.hidden = true;
}
function telaCarregando(texto) {
  abrirTela(`<div class="tela-cliente-carregando"><span class="tela-cliente-estrela" aria-hidden="true">✦</span><p>${texto}</p></div>`);
}
const nomeDoProduto = modoAnoNovo ? 'Mensagem de Ano Novo' : modoAno ? 'Mapa do Ano' : 'Mapa da Vida';
const dataBR = (iso) => iso.split('-').reverse().join('/');
const hojeISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const avisoEstudoHora = `<div class="tela-cliente-estudo">
  <p><strong>Sem a hora, a leitura fica mais curta.</strong> Dá para mostrar o que te motiva e como você sente, pensa e ama, mas ficam de fora as partes que dependem da hora exata, como as áreas da vida e o jeito como você se apresenta ao mundo.</p>
  <p>Dá para descobrir a sua hora de nascimento com um estudo detalhado, feito por uma astróloga a partir de acontecimentos importantes da sua vida. É um trabalho cuidadoso, que normalmente é contratado à parte, e <strong>neste momento estamos fazendo esse estudo de graça</strong>.</p>
  <a class="tela-cliente-link" href="${mapa.linkEstudoHora}" target="_blank" rel="noopener noreferrer">Quero descobrir a minha hora de nascimento →</a>
</div>`;

// Leva um seletor de cidade da ferramenta para dentro da tela (os eventos vão junto).
// Antes de trocar de tela, ele volta para o lugar de origem: o cálculo do mapa lê os campos dele.
const seletoresEmprestados = [];
function trazerSeletor(prefixo, destino) {
  const seletor = document.querySelector(`[data-location-picker="${prefixo}"]`);
  if (!seletor) return null;
  const marcador = document.createComment(`seletor ${prefixo}`);
  seletor.before(marcador);
  destino.replaceWith(seletor);
  seletoresEmprestados.push([seletor, marcador]);
  return seletor;
}
function devolverSeletores() {
  while (seletoresEmprestados.length) {
    const [seletor, marcador] = seletoresEmprestados.pop();
    marcador.replaceWith(seletor);
  }
}

// Formulário de nascimento do cliente: data, hora (ou "não sei") e cidade. Resolve com os dados salvos.
function pedirDadosDeNascimento(eu) {
  return new Promise((resolve) => {
    const precisaNome = !String(eu.nome || '').trim();
    const t = abrirTela(`
      <p class="tela-cliente-olho">${nomeDoProduto}</p>
      <h1>Seus dados de nascimento</h1>
      <p class="tela-cliente-intro">Com a data, a hora e a cidade em que você nasceu, preparamos a sua leitura. Você preenche <strong>uma única vez</strong>.</p>
      <form class="tela-cliente-form" novalidate>
        ${precisaNome ? '<label class="tela-cliente-campo">Seu nome <input name="nome" type="text" autocomplete="name" required></label>' : ''}
        <label class="tela-cliente-campo">Data de nascimento <input name="data" type="date" min="1900-01-01" max="${hojeISO()}" required></label>
        <div class="tela-cliente-campo">
          <label for="tela-cliente-hora">Hora de nascimento</label>
          <div class="tela-cliente-hora">
            <input id="tela-cliente-hora" name="hora" type="time">
            <label class="tela-cliente-naosei"><input name="semHora" type="checkbox"> Não sei a hora</label>
          </div>
          <small>Se tiver, confira na certidão de nascimento.</small>
        </div>
        <div class="tela-cliente-sem-hora" hidden>${avisoEstudoHora}</div>
        <div class="tela-cliente-campo tela-cliente-local">
          <span class="tela-cliente-rotulo">Cidade onde você nasceu</span>
          <div data-lugar-seletor></div>
        </div>
        <p class="tela-cliente-nota">Confira com calma: depois de salvos, os dados só podem ser corrigidos pela nossa equipe.</p>
        <p class="tela-cliente-erro" role="alert" hidden></p>
        <button class="tela-cliente-botao" type="submit">Ver minha leitura</button>
      </form>`);
    trazerSeletor('birth', t.querySelector('[data-lugar-seletor]'));
    // Começa sem cidade escolhida, para ninguém salvar a cidade de exemplo por engano
    mapa.selectPlace('birth', { pais: 'Brasil', regiao: '', cidade: '' }).catch(() => {}).then(() => {
      document.querySelector('#birth-city').value = '';
      document.querySelector('#place').value = '';
    });
    const f = t.querySelector('form');
    const erro = t.querySelector('.tela-cliente-erro');
    const semHora = f.elements.semHora;
    semHora.addEventListener('change', () => {
      f.elements.hora.disabled = semHora.checked;
      if (semHora.checked) f.elements.hora.value = '';
      t.querySelector('.tela-cliente-sem-hora').hidden = !semHora.checked;
      f.querySelector('.tela-cliente-botao').textContent = semHora.checked ? 'Ver a leitura sem a hora' : 'Ver minha leitura';
    });
    f.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      const mostrarErro = (msg) => { erro.textContent = msg; erro.hidden = false; };
      erro.hidden = true;
      const nome = precisaNome ? f.elements.nome.value.trim() : eu.nome.trim();
      const data = f.elements.data.value;
      const hora = f.elements.hora.value;
      const lugar = mapa.readPlace('birth');
      if (!nome) return mostrarErro('Escreva o seu nome.');
      if (!data || data > hojeISO() || data < '1900-01-01') return mostrarErro('Confira a data de nascimento.');
      if (!semHora.checked && !hora) return mostrarErro('Escreva a hora de nascimento ou marque "Não sei a hora".');
      if (!lugar || !document.querySelector('#birth-city').value.trim()) return mostrarErro('Escolha a cidade onde você nasceu na lista de sugestões.');
      const dados = { nome, data_nascimento: data, hora_nascimento: semHora.checked ? '12:00' : hora, ...lugar };
      if (semHora.checked) dados.hora_desconhecida = true;
      const botao = f.querySelector('.tela-cliente-botao');
      botao.disabled = true;
      botao.textContent = 'Salvando…';
      try {
        resolve(await salvarMapaProprio(eu.id, dados) || dados);
      } catch (e) {
        mostrarErro(`Não foi possível salvar: ${e.message}`);
        botao.disabled = false;
        botao.textContent = semHora.checked ? 'Ver a leitura sem a hora' : 'Ver minha leitura';
      }
    });
  });
}

// Mapa da Vida: abre a leitura pronta (versão enxuta se a hora não é conhecida).
async function abrirLeituraDaVida(salvo) {
  telaCarregando('Preparando a sua leitura…');
  mapa.setSemHora(Boolean(salvo.hora_desconhecida));
  if (!(await preencherEGerar(salvo, true))) {
    abrirTela('<h1>Não encontramos a sua cidade</h1><p class="tela-cliente-intro">Não conseguimos localizar a cidade salva no nosso catálogo. Fale com a gente pelo WhatsApp que corrigimos.</p>');
    return;
  }
  await mostrarSoInterpretacao();
}

// Mapa do Ano: o ano pessoal vai de um aniversário ao outro. Sem escolha, é o que está correndo hoje.
function anoAtual(dataNascimento) {
  const hoje = hojeISO();
  return Number(hoje.slice(0, 4)) - (hoje.slice(5) >= dataNascimento.slice(5) ? 0 : 1);
}
function anoPessoal(dataNascimento, ano = anoAtual(dataNascimento)) {
  const diaMes = dataNascimento.slice(5);
  return { ano, idade: ano - Number(dataNascimento.slice(0, 4)), inicio: `${ano}-${diaMes}`, fim: `${ano + 1}-${diaMes}` };
}

// Quantos anos dá para escolher, além do atual. A equipe vê a vida toda, para estudo.
const ANOS_DO_CLIENTE = { antes: 3, depois: 1 };
const ANOS_DA_EQUIPE = { antes: 120, depois: 5 };
const hojeEmBrasilia = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
const podeLerOAno = (eu) => ehEquipe(eu) || hojeEmBrasilia() >= (souFundador ? LEITURA_DO_ANO.fundadores : LEITURA_DO_ANO.todos);
const ehEquipe = (eu) => ['admin', 'astrologa'].includes(eu.papel);
function anosPossiveis(eu, dataNascimento) {
  if (!podeLerOAno(eu)) return [];
  const atual = anoAtual(dataNascimento);
  const { antes, depois } = ehEquipe(eu) ? ANOS_DA_EQUIPE : ANOS_DO_CLIENTE;
  const primeiro = Math.max(Number(dataNascimento.slice(0, 4)) + 1, atual - antes);
  const anos = [];
  for (let ano = atual + depois; ano >= primeiro; ano -= 1) anos.push({ ano, nota: { [atual]: 'ano atual', [atual + 1]: 'próximo' }[ano] });
  return anos;
}

// As cidades já escolhidas nesta visita, por ano: voltar a um ano não pergunta de novo
const cidadesEscolhidas = new Map();
const cidadeDoAno = async (eu, ano) => cidadesEscolhidas.get(ano) ?? localDoAniversario(eu.id, ano).catch(() => null);

// Resolve com { periodo, local }: nesta tela a pessoa também pode trocar o ano.
function pedirLocalDoAniversario(eu, salvo, periodo, atual) {
  const anos = anosPossiveis(eu, salvo.data_nascimento);
  const deOutro = Boolean(clienteAlvoId);
  const futuro = periodo.inicio > hojeISO();
  const pergunta = deOutro
    ? `Onde ${escapar(eu.nome || 'a pessoa')} ${futuro ? 'vai estar' : 'estava'} no aniversário?`
    : futuro ? 'Onde você vai estar no seu aniversário?' : 'Onde você estava no seu aniversário?';
  const explica = futuro
    ? `Esse ano pessoal começa no aniversário de <strong>${dataBR(periodo.inicio)}</strong>. A cidade desse dia muda bastante a leitura. Se ainda não há planos, escolha a cidade onde ${deOutro ? 'a pessoa mora' : 'você mora'}: dá para trocar depois.`
    : `${deOutro ? 'O ano pessoal' : 'O seu ano pessoal'} começou no aniversário de <strong>${dataBR(periodo.inicio)}</strong>. A cidade ${deOutro ? 'desse dia' : 'onde você estava nesse dia'} muda bastante a leitura, por isso é importante confirmar.`;
  const ajuda = [
    deOutro ? '' : atual ? 'Esta é a cidade que você informou.' : 'Deixamos a cidade onde você nasceu.',
    futuro ? '' : deOutro ? 'Se nesse dia a pessoa estava em outro lugar, mesmo viajando, troque aqui.' : 'Se nesse dia você estava em outro lugar, mesmo viajando, troque aqui.',
    deOutro ? 'A cidade não é gravada no cadastro da pessoa.' : ''
  ].filter(Boolean).join(' ');
  return new Promise((resolve) => {
    const t = abrirTela(`
      <p class="tela-cliente-olho">Mapa do Ano · ${dataBR(periodo.inicio)} a ${dataBR(periodo.fim)}</p>
      <h1>${pergunta}</h1>
      <p class="tela-cliente-intro">${explica}</p>
      <form class="tela-cliente-form" novalidate>
        ${anos.length > 1 ? `<label class="tela-cliente-campo"><span class="tela-cliente-rotulo">Qual ano você quer ver?</span>
          <select name="ano">${anos.map(({ ano, nota }) => `<option value="${ano}"${ano === periodo.ano ? ' selected' : ''}>${ano} a ${ano + 1}${nota ? ` (${nota})` : ''}</option>`).join('')}</select></label>` : ''}
        <div class="tela-cliente-campo tela-cliente-local">
          <span class="tela-cliente-rotulo">${deOutro || futuro ? 'Cidade do' : 'Cidade onde você passou o'} aniversário de ${dataBR(periodo.inicio)}</span>
          <div data-lugar-seletor></div>
          <small>${ajuda}</small>
        </div>
        <p class="tela-cliente-erro" role="alert" hidden></p>
        <button class="tela-cliente-botao" type="submit">Confirmar cidade</button>
      </form>`);
    const seletor = trazerSeletor('solar', t.querySelector('[data-lugar-seletor]'));
    // Na ferramenta os rótulos falam em "retorno"; para o cliente, só País e Cidade.
    const rotuloPais = seletor?.querySelector('label[for="solar-country"]')?.firstChild;
    if (rotuloPais) rotuloPais.textContent = 'País ';
    const rotuloCidade = seletor?.querySelector('label[for="solar-city"]');
    if (rotuloCidade) rotuloCidade.textContent = 'Cidade';
    mapa.selectPlace('solar', atual || salvo).catch(() => {});
    const f = t.querySelector('form');
    const erro = t.querySelector('.tela-cliente-erro');
    f.elements.ano?.addEventListener('change', async (evento) => {
      // inert, e não disabled: o seletor de cidade é reaproveitado na tela seguinte e voltaria travado
      f.inert = true;
      const outro = anoPessoal(salvo.data_nascimento, Number(evento.target.value));
      resolve(pedirLocalDoAniversario(eu, salvo, outro, await cidadeDoAno(eu, outro.ano)));
    });
    f.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      erro.hidden = true;
      const lugar = mapa.readPlace('solar');
      if (!lugar || !document.querySelector('#solar-city').value.trim()) {
        erro.textContent = 'Escolha a cidade na lista de sugestões.';
        erro.hidden = false;
        return;
      }
      const botao = f.querySelector('.tela-cliente-botao');
      botao.disabled = true;
      botao.textContent = 'Salvando…';
      try {
        resolve({ periodo, local: clienteAlvoId ? lugar : await salvarLocalDoAniversario(eu.id, periodo.ano, lugar) });
      } catch (e) {
        erro.textContent = `Não foi possível salvar: ${e.message}`;
        erro.hidden = false;
        botao.disabled = false;
        botao.textContent = 'Confirmar cidade';
      }
    });
  });
}

// Lançamento da leitura: Membros Fundadores antes, depois todos que têm o produto
const LEITURA_DO_ANO = { fundadores: '2026-12-30', todos: '2027-01-15' };
let souFundador = false;
async function conferirFundador(eu) {
  const planos = await minhasAssinaturas(eu.id).catch(() => []);
  souFundador = planos.some((a) => a.plano_id === 'fundador');
}

// cidadeSuposta: a equipe trocou o ano, e a leitura abriu com a cidade do ano que estava na tela
async function abrirLeituraDoAno(eu, salvo, periodo, local, cidadeSuposta = false) {
  if (!cidadeSuposta) cidadesEscolhidas.set(periodo.ano, local);
  telaCarregando('Preparando o seu Mapa do Ano…');
  if (window.astroWasmLoading) {
    await new Promise((resolve) => {
      window.addEventListener('astro-wasm-ready', resolve, { once: true });
      setTimeout(resolve, 20000);
    });
  }
  if (!window.astroWasm) throw new Error('O cálculo não carregou. Atualize a página para tentar de novo.');
  if (!(await preencherEGerar(salvo, true))) throw new Error('Não encontramos a sua cidade de nascimento no catálogo.');
  const { mostrarMapaDoAno } = await import('./mapa-do-ano-tela.js?v=20261229a');
  // Outra cidade ou outro ano: sai da leitura, pergunta o que faltar e abre de novo
  const reabrir = async (escolher) => {
    try {
      document.body.classList.remove('so-interpretacao', 'leitura-do-ano');
      const novo = await escolher();
      await abrirLeituraDoAno(eu, salvo, novo.periodo, novo.local, novo.cidadeSuposta);
    } catch (erro) {
      abrirTela(`<h1>Algo deu errado</h1><p class="tela-cliente-intro">${escapar(erro.message)}</p><p class="tela-cliente-intro">Atualize a página para abrir a leitura.</p>`);
    }
  };
  await mostrarMapaDoAno({
    mapa, nome: salvo.nome || eu.nome, periodo, local, cidadeSuposta, anos: anosPossiveis(eu, salvo.data_nascimento),
    nascimento: ehEquipe(eu) ? { data_nascimento: salvo.data_nascimento, ...mapa.readPlace('birth') } : null, // liga o aviso da hora, que só a equipe vê
    aoTrocarCidade: () => reabrir(() => pedirLocalDoAniversario(eu, salvo, periodo, local)),
    aoTrocarAno: (ano) => reabrir(async () => {
      const outro = anoPessoal(salvo.data_nascimento, ano);
      telaCarregando('Abrindo o outro ano…');
      const guardado = await cidadeDoAno(eu, ano);
      if (guardado) return { periodo: outro, local: guardado };
      // O cliente confirma a cidade de cada ano. A equipe vai direto e troca se precisar (pedido do Felipe)
      return ehEquipe(eu) ? { periodo: outro, local, cidadeSuposta: true } : pedirLocalDoAniversario(eu, salvo, outro, null);
    })
  });
  fecharTela();
  painelGrafico.prepend(faixa);
  avisar(linkVoltar);
  window.scrollTo({ top: 0 });
}

async function abrirMapaDoAno(eu, salvo) {
  if (salvo.hora_desconhecida) {
    abrirTela(`<p class="tela-cliente-olho">Mapa do Ano</p>
      <h1>O Mapa do Ano precisa da sua hora de nascimento</h1>
      <p class="tela-cliente-intro">A leitura do ano depende da hora exata em que você nasceu, e ela não foi informada. Sem ela, a leitura poderia te dizer coisas que não são suas.</p>
      ${avisoEstudoHora.replace('<p><strong>Sem a hora, a leitura fica mais curta.</strong> Dá para mostrar o que te motiva e como você sente, pensa e ama, mas ficam de fora as partes que dependem da hora exata, como as áreas da vida e o jeito como você se apresenta ao mundo.</p>', '')}`);
    return;
  }
  if (!ehEquipe(eu)) await conferirFundador(eu);
  let periodo = anoPessoal(salvo.data_nascimento);
  telaCarregando('Preparando o seu Mapa do Ano…');
  let local = await localDoAniversario(eu.id, periodo.ano).catch(() => null);
  if (!local) ({ periodo, local } = await pedirLocalDoAniversario(eu, salvo, periodo, null));
  if (podeLerOAno(eu)) return abrirLeituraDoAno(eu, salvo, periodo, local);
  // Antes do lançamento, confirma que está tudo pronto.
  const mostrarPronto = () => {
    const t = abrirTela(`<p class="tela-cliente-olho">Mapa do Ano · ${dataBR(periodo.inicio)} a ${dataBR(periodo.fim)}</p>
      <h1>Tudo pronto para o seu Mapa do Ano</h1>
      <p class="tela-cliente-intro">O seu ano pessoal começou no aniversário de <strong>${dataBR(periodo.inicio)}</strong>, em <strong>${escapar(local.cidade)}${local.regiao ? ` (${escapar(local.regiao)})` : ''}</strong>.</p>
      <p class="tela-cliente-intro">A leitura do seu Mapa do Ano está nos últimos ajustes e chega aqui em 15 de janeiro. Seus dados já estão guardados: quando ela for liberada, é só voltar e abrir.</p>
      <button class="tela-cliente-botao tela-cliente-botao--leve" type="button" data-trocar>Trocar a cidade do aniversário</button>`);
    t.querySelector('[data-trocar]').addEventListener('click', async () => {
      ({ local } = await pedirLocalDoAniversario(eu, salvo, periodo, local));
      mostrarPronto();
    });
  };
  mostrarPronto();
}

// Na ferramenta (só equipe): com o tipo "Mapa do ano", o botão de interpretação e o de PDF abrem a
// leitura nova. O app.js ainda tem a interpretação antiga; aqui o clique chega antes dela.
function ligarLeituraNaFerramenta(eu) {
  const voltar = () => {
    document.body.classList.remove('so-interpretacao', 'leitura-do-ano');
    document.querySelector('#interpretation-panel').hidden = true;
    faixa.hidden = true;
    fecharTela();
    window.scrollTo({ top: 0 });
  };
  faixa.addEventListener('click', (evento) => { if (evento.target.closest('[data-voltar-ferramenta]')) voltar(); });
  const abrir = async (ano) => {
    telaCarregando('Preparando o Mapa do Ano…');
    try {
      await mapa.render();
      const dados = mapa.read();
      if (!dados?.data_nascimento || !dados.hora_nascimento) throw new Error('Confira a data, a hora e a cidade de nascimento.');
      if (!anosPossiveis(eu, dados.data_nascimento).some((a) => a.ano === ano)) throw new Error('Confira o ano: ele precisa ser depois do nascimento e, no máximo, 5 anos à frente.');
      const { mostrarMapaDoAno } = await import('./mapa-do-ano-tela.js?v=20261229a');
      document.body.classList.remove('so-interpretacao', 'leitura-do-ano');
      await mostrarMapaDoAno({
        mapa, nome: dados.nome, periodo: anoPessoal(dados.data_nascimento, ano), local: mapa.readPlace('solar') || mapa.readPlace('birth'),
        anos: anosPossiveis(eu, dados.data_nascimento),
        nascimento: { data_nascimento: dados.data_nascimento, ...mapa.readPlace('birth') },
        aoTrocarCidade: voltar,
        aoTrocarAno: abrir
      });
      fecharTela();
      painelGrafico.prepend(faixa);
      avisar('<button type="button" class="ano-trocar" data-voltar-ferramenta>← Voltar para a mandala</button>');
      window.scrollTo({ top: 0 });
    } catch (erro) {
      voltar();
      avisar(escapar(erro.message));
    }
  };
  document.addEventListener('click', (evento) => {
    if (!evento.target.closest('#interpret-button, #print-chart, #print-chart-footer')) return;
    if (document.querySelector('#map-type').value !== 'solar') return;
    evento.preventDefault();
    evento.stopPropagation();
    abrir(Number(document.querySelector('#solar-year').value));
  }, true);
}

// Mensagem de Ano Novo: uma só área, a casa de nascimento onde cai o céu de 1º/01/2027
async function abrirMensagemDeAnoNovo(eu, salvo) {
  if (salvo.hora_desconhecida) {
    abrirTela(`<p class="tela-cliente-olho">Mensagem de Ano Novo</p>
      <h1>Falta a sua hora de nascimento</h1>
      <p class="tela-cliente-intro">É a hora que mostra qual área da sua vida pede preparo. Sem ela, você poderia receber uma mensagem que não é a sua.</p>
      <p class="tela-cliente-intro">Confira na sua certidão de nascimento e mande para a gente. Se ela não estiver lá, também ajudamos você a descobrir.</p>
      <a class="tela-cliente-link" href="${mapa.linkEstudoHora}" target="_blank" rel="noopener noreferrer">Falar sobre a minha hora de nascimento →</a>`);
    return;
  }
  telaCarregando('Preparando a sua mensagem…');
  if (window.astroWasmLoading) {
    await new Promise((resolve) => {
      window.addEventListener('astro-wasm-ready', resolve, { once: true });
      setTimeout(resolve, 20000);
    });
  }
  if (!window.astroWasm) throw new Error('O cálculo não carregou. Atualize a página para tentar de novo.');
  if (!(await preencherEGerar(salvo, true))) throw new Error('Não encontramos a sua cidade de nascimento no catálogo.');
  if (mapa.natalChart()?.houses?.length !== 12) throw new Error('O cálculo não terminou. Atualize a página para tentar de novo.');
  const { mostrarMensagem } = await import('./mensagem-ano-novo.js?v=20261229a');
  await mostrarMensagem({ casas: mapa.natalChart().houses, nome: salvo.nome || eu.nome, voltar: linkVoltar });
  fecharTela();
}

function salvarAoGerar(clienteId, aposSalvar) {
  form.addEventListener('submit', async () => {
    const dados = mapa.read();
    if (!dados || !dados.nome || !dados.data_nascimento || !dados.hora_nascimento) return;
    try {
      await salvarMapaProprio(clienteId, dados);
      await aposSalvar(dados);
    } catch (erro) {
      avisar(`Não foi possível salvar: ${escapar(erro.message)}`);
    }
  });
}

async function iniciar() {
  if (!configurado) return avisar('A área de clientes ainda está sendo configurada.');
  const sessao = await sessaoAtual();
  if (!sessao) {
    location.replace(urlEntrar());
    return;
  }
  const eu = await meuCadastro();
  if (!eu) return avisar('Não encontramos seu cadastro.');

  // ----- tela completa (?acesso-mapas): gera qualquer mapa. Só equipe (admin e astrólogas).
  if (modoAdmin && !clienteAlvoId && !modoProprio) {
    if (!['admin', 'astrologa'].includes(eu.papel)) return location.replace('minha-area.html');
    ligarLeituraNaFerramenta(eu);
    return;
  }

  // ----- ferramentas gratuitas: o login já basta (mas o Mapa da Vida, em #mapa, exige acesso)
  if (modoFerramenta && !clienteAlvoId && !modoProprio) {
    if (location.hash === '#mapa' && !(await temAcessoAoMapa(eu))) {
      const salvoF = await mapaProprio(eu.id).catch(() => null);
      mostrarConvite(Boolean(salvoF));
    } else destravarMapa();
    return;
  }

  // ----- modo admin: mapa de um cliente (tela completa)
  if (clienteAlvoId) {
    if (eu.papel !== 'admin') return avisar('Apenas administradores podem abrir o mapa de outra pessoa.');
    const cliente = await admBuscarCliente(clienteAlvoId);
    if (!cliente) return avisar('Cliente não encontrado.');
    const quem = escapar(cliente.nome || cliente.email);
    const salvo = await mapaProprio(cliente.id);
    if (modoAno) {
      if (!salvo) return avisar(`<strong>${quem} ainda não tem os dados de nascimento.</strong> <a href="index.html?cliente=${encodeURIComponent(cliente.id)}#mapa">Cadastrar</a>`);
      return abrirMapaDoAno({ ...cliente, papel: eu.papel }, salvo);
    }
    if (modoAnoNovo && salvo) return abrirMensagemDeAnoNovo(cliente, salvo);
    ligarLeituraNaFerramenta(eu);
    if (salvo) {
      await preencherEGerar(salvo, false);
      avisar(`<strong>Mapa de ${quem}.</strong> Para corrigir os dados, altere e clique em "Gerar meu mapa": o cadastro será atualizado.`);
    } else {
      if (cliente.nome) document.querySelector('#name').value = cliente.nome;
      avisar(`<strong>Cadastrando os dados de nascimento de ${quem}.</strong> Preencha e clique em "Gerar meu mapa" para salvar.`);
    }
    salvarAoGerar(cliente.id, () => avisar(`<strong>Dados de ${quem} salvos.</strong> <a href="admin.html">Voltar ao painel</a>`));
    return;
  }

  // ----- modo cliente: o próprio mapa (Mapa da Vida ou, com &modo=ano, Mapa do Ano)
  telaCarregando('Abrindo…');
  const acesso = await temAcessoAoMapa(eu);
  if (acesso) destravarMapa();
  let salvo = await mapaProprio(eu.id);
  if (salvo && !acesso) return mostrarConvite(true);
  if (!salvo) salvo = await pedirDadosDeNascimento(eu);
  if (!acesso) return mostrarConvite(true);
  // Quem chega por um link direto também conta em "Quem abriu" (pela Minha área, o clique já contou)
  const contar = () => { if (!document.referrer.includes('minha-area')) registrarAcesso(produtoNecessario); };
  if (modoAnoNovo) { contar(); return abrirMensagemDeAnoNovo(eu, salvo); }
  if (modoAno) { conferirFundador(eu).then(() => { if (podeLerOAno(eu)) contar(); }); return abrirMapaDoAno(eu, salvo); }
  contar();
  await abrirLeituraDaVida(salvo);
}

if (modoProprio || clienteAlvoId || modoFerramenta || modoAdmin) {
  await mapa.ready();
  iniciar().catch((erro) => {
    if (modoAno || modoAnoNovo || (modoProprio && !clienteAlvoId)) abrirTela(`<h1>Algo deu errado</h1><p class="tela-cliente-intro">${escapar(erro.message)}</p><p class="tela-cliente-intro">Tente de novo em instantes. Se continuar, fale com a gente pelo WhatsApp.</p>`);
    else avisar(`Algo deu errado: ${escapar(erro.message)}`);
  });
}
