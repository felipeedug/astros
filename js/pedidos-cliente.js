// Painel → Clientes → "Pedidos e presentes": mostra o que aconteceu com as compras de uma pessoa.
// Também registra um presente para a pessoa dar (supabase/059) e envia os e-mails de compra
// e de presente (função email-compra). Quem protege tudo é o servidor: só administradores
// leem os dados de outras pessoas, registram presentes e enviam esses e-mails.
import { supabase, escapar, linkDePresente, MOTIVOS_LIBERACAO } from './portal.js?v=20261129-imagem';

const reais = (c) => (Number(c || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const quando = (d) => (d ? new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const MOTIVO_PRESENTE = { teste: 'Teste', cortesia: 'Cortesia', pagamento: 'Pago por fora do site' };
const ORIGEM_PRESENTE = { compra: 'Comprado no site', 'equipe-teste': 'Registrado pela equipe: teste', 'equipe-cortesia': 'Registrado pela equipe: cortesia',
  'equipe-pagamento': 'Registrado pela equipe: pago por fora', gratis: 'Presente grátis', 'bonus-fundador': 'Presente surpresa dos Fundadores' };

async function buscar(id) {
  const respostas = await Promise.all([
    supabase.from('pedidos').select('id, status, itens, total_centavos, forma_pagamento, criado_em, pago_em').eq('cliente_id', id).order('criado_em', { ascending: false }),
    supabase.from('presentes').select('codigo, pedido_id, produto_id, comprador_id, destinatario_id, resgatado_em, enviado_em, visivel, origem, criado_em, produtos(nome)')
      .eq('comprador_id', id).order('criado_em', { ascending: false }),
    supabase.from('compras').select('status, origem, pago_em, produtos(nome)').eq('cliente_id', id).order('pago_em', { ascending: false })
  ]);
  const erro = respostas.find((r) => r.error)?.error;
  if (erro) { console.error(erro); throw new Error('Não foi possível carregar os pedidos e presentes. Confira a internet e tente de novo.'); }
  // Situação dos e-mails e produtos para presente: se algo faltar (ex.: sem o SQL 059), o resto continua
  const [emails, produtos, planos] = await Promise.all([
    supabase.from('pedidos').select('id, email_situacao, email_enviado_em').eq('cliente_id', id).order('criado_em', { ascending: false }),
    supabase.from('produtos').select('id, nome, ativo, concede_plano').eq('permite_presente', true).order('ordem'),
    supabase.from('assinaturas').select('fim').eq('cliente_id', id).eq('plano_id', 'fundador').eq('status', 'ativa')
  ]);
  const fundador = (planos.data || []).some((a) => !a.fim || new Date(a.fim).getTime() > Date.now());
  return [...respostas.map((r) => r.data || []),
    emails.error ? null : new Map((emails.data || []).map((e) => [e.id, e])),
    (produtos.data || []).filter((p) => p.ativo && !p.concede_plano), fundador];
}

// Chama a função email-compra e devolve o motivo certo quando ela recusa
export async function pedirEmail(corpo) {
  const { data, error } = await supabase.functions.invoke('email-compra', { body: corpo });
  if (error) {
    const resposta = error.context;
    const detalhe = resposta?.json ? await resposta.json().catch(() => null) : null;
    throw new Error(detalhe?.erro || (resposta?.status === 404 ? 'A função email-compra ainda não foi criada no Supabase.'
      : 'Não deu para confirmar o envio. Confira a internet e se a função email-compra está ativa no Supabase.'));
  }
  if (!data?.enviado) throw new Error(data?.erro || 'O e-mail não foi enviado.');
}

const situacao = (tipo, texto) => `<p class="aviso aviso-${tipo}" style="margin:.4rem 0 0">${texto}</p>`;
const bloco = (titulo, itens, vazio) => `<h3 style="margin:1.3rem 0 .5rem">${titulo}</h3>${itens.length
  ? `<ul style="display:grid;gap:.6rem;margin:0;padding:0;list-style:none">${itens.map((i) => `<li style="padding:.8rem 1rem;border-radius:12px;background:#F7F3EE;overflow-wrap:anywhere">${i}</li>`).join('')}</ul>` : `<p class="suave">${vazio}</p>`}`;

function htmlPresente(g, nomeDe) {
  const s = g.resgatado_em
    ? situacao('info', `Já foi resgatado${g.destinatario_id ? ` por <strong>${escapar(nomeDe(g.destinatario_id))}</strong>` : ''} em ${quando(g.resgatado_em)}. Por isso, o link não aparece mais para quem comprou.`)
    : !g.visivel ? situacao('info', 'Está escondido na Minha área.')
      : situacao('ok', g.enviado_em ? `Link ativo. Já foi marcado como enviado em ${quando(g.enviado_em)}: na Minha área, o botão agora se chama “Reenviar”.`
        : 'Link ativo. Deve aparecer no topo da Minha área e em “Presentear alguém” → “Meus presentes”.');
  return `<strong>${escapar(g.produtos?.nome || 'Produto')}</strong><br>
    <span class="suave">${escapar(ORIGEM_PRESENTE[g.origem] || g.origem)} · ${quando(g.criado_em)}</span>${s}
    ${!g.resgatado_em && g.visivel ? `<button type="button" class="botao botao-dourado botao-pequeno" style="margin-top:.5rem" data-copiar-link="${escapar(linkDePresente(g.codigo))}">Copiar link</button>
      <button type="button" class="botao botao-leve botao-pequeno" style="margin-top:.5rem" data-email-presente="${escapar(g.codigo)}">✉ E-mail para quem vai dar</button>` : ''}`;
}

const SITUACAO_EMAIL = { antigo: 'compra anterior ao e-mail automático', pendente: 'ainda não enviado', enviando: 'sendo enviado', erro: '⚠️ não foi enviado' };
function htmlEmail(p, e) {
  if (p.status !== 'pago' || !e) return '';
  const texto = e.email_enviado_em ? `enviado em ${quando(e.email_enviado_em)}` : SITUACAO_EMAIL[e.email_situacao] || e.email_situacao;
  return `<p class="suave" style="margin:.5rem 0 0">✉ E-mail da compra: ${escapar(texto)}</p>
    <button type="button" class="botao botao-leve botao-pequeno" style="margin-top:.4rem" data-email-pedido="${escapar(p.id)}">${e.email_enviado_em ? 'Reenviar e-mail' : 'Enviar e-mail'}</button>`;
}

const htmlRegistrar = (produtos) => (!produtos.length ? '' : `<details style="margin:1rem 0;padding:.8rem 1rem;border:1px solid #C9A227;border-radius:12px">
  <summary style="cursor:pointer;font-weight:700">🎁 Registrar presente</summary>
  <form data-registrar style="margin-top:.8rem">
    <p class="suave">Cria um link para esta pessoa <strong>dar de presente a outra</strong>. Ela não paga pelo site, e o presente não entra nos pedidos nem nas vendas. O link fica ativo até alguém receber.</p>
    <label>Produto <select name="produto" required>${produtos.map((p) => `<option value="${escapar(p.id)}">${escapar(p.nome)}</option>`).join('')}</select></label>
    <label>Motivo <select name="motivo" required>${Object.entries(MOTIVO_PRESENTE).map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}</select></label>
    <button class="botao botao-dourado botao-pequeno">Registrar presente</button>
  </form></details>`);

function htmlPedido(p, presentes, emails) {
  // Cada item de presente pago precisa ter virado um presente (dois iguais = dois presentes)
  const criados = presentes.filter((g) => g.pedido_id === p.id).map((g) => g.produto_id);
  const itens = (Array.isArray(p.itens) ? p.itens : []).map((i) => {
    let obs = i.presente ? '🎁 de presente' : 'para a própria pessoa';
    if (p.status === 'pago' && i.presente) {
      const onde = criados.indexOf(i.produto_id);
      if (onde >= 0) criados.splice(onde, 1);
      else obs += ' · <strong style="color:#8a2f1c">⚠️ o link não foi criado</strong>';
    }
    return `${escapar(i.nome || i.slug || 'Produto')} <span class="suave">(${obs})</span>`;
  });
  const s = p.status === 'pago' ? situacao('ok', `Pago${p.pago_em ? ` em ${quando(p.pago_em)}` : ''}${p.forma_pagamento ? ` · ${escapar(p.forma_pagamento)}` : ''}`)
    : p.status === 'cancelado' ? situacao('info', 'Cancelado')
      : situacao('erro', 'Pagamento ainda não confirmado no site. Confira na InfinitePay: também pode ser uma tentativa que a pessoa não terminou.');
  return `<strong>${itens.join('<br>') || 'Pedido sem itens'}</strong><br><span class="suave">${reais(p.total_centavos)} · feito em ${quando(p.criado_em)}</span>${s}${htmlEmail(p, emails?.get(p.id))}`;
}

function htmlCompra(c) {
  const origem = c.origem === 'presente' ? '🎁 recebeu de presente' : (MOTIVOS_LIBERACAO[c.origem] || c.origem || '');
  return `<strong>${escapar(c.produtos?.nome || 'Produto')}</strong> <span class="suave">· ${escapar(origem)} · ${quando(c.pago_em)}</span>${c.status === 'reembolsado' ? situacao('info', 'Reembolsado') : ''}`;
}

let janela, abertura = 0, atual = null;
// Mostra o resultado e traz para a tela (a janela pode estar rolada)
function avisar(tipo, texto) {
  const a = janela.querySelector('[data-aviso]');
  a.className = `aviso aviso-${tipo}`;
  a.textContent = texto;
  if (texto) a.scrollIntoView({ block: 'nearest' });
}
function criarJanela() {
  janela = document.createElement('dialog');
  janela.className = 'cartao';
  janela.setAttribute('aria-labelledby', 'pc-titulo');
  janela.style.cssText = 'width:min(640px,94vw);max-height:88vh;overflow:auto;box-sizing:border-box';
  janela.innerHTML = `<form method="dialog" style="display:flex;justify-content:space-between;gap:1rem;align-items:start">
      <h2 id="pc-titulo" style="margin:0">🧾 Pedidos e presentes</h2><button class="botao botao-leve botao-pequeno">Fechar</button></form>
    <div data-pessoa></div><p class="aviso" data-aviso role="status"></p><div data-corpo></div>`;
  janela.addEventListener('click', async (e) => {
    const envio = e.target.closest('[data-email-presente], [data-email-pedido], [data-boas-vindas]');
    if (envio) {
      const { cliente, nomeDe } = atual, esta = abertura, presente = envio.dataset.emailPresente, boasVindas = 'boasVindas' in envio.dataset;
      if (!confirm(`Enviar o e-mail ${boasVindas ? 'de boas-vindas de Membro Fundador' : presente ? 'com o link do presente' : 'da compra'} para ${cliente.email}?`)) return;
      envio.disabled = true;
      avisar('info', 'Enviando o e-mail…');
      try {
        await pedirEmail(boasVindas ? { boas_vindas: cliente.id } : presente ? { codigo: presente } : { pedido_id: envio.dataset.emailPedido, reenviar: true });
        if (esta !== abertura) return; // já abriu outra pessoa
        if (!presente && !boasVindas) await abrirPedidosDoCliente(cliente, nomeDe);
        if (atual.cliente === cliente) avisar('ok', `E-mail enviado para ${cliente.email} ✉`);
      } catch (erro) { if (esta === abertura) avisar('erro', erro.message); } finally { envio.disabled = false; }
      return;
    }
    const b = e.target.closest('[data-copiar-link]');
    if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copiarLink); b.textContent = '✓ Copiado'; }
    catch { b.textContent = 'Não copiou. Tente de novo'; }
    setTimeout(() => { b.textContent = 'Copiar link'; }, 2000);
  });
  janela.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-registrar]');
    if (!form) return;
    e.preventDefault();
    const { cliente, nomeDe } = atual, esta = abertura, botao = form.querySelector('button');
    const produto = form.elements.produto, motivo = form.elements.motivo.value;
    if (botao.disabled || !confirm(`Registrar ${produto.selectedOptions[0].textContent} para ${nomeDe(cliente.id)} dar de presente?\n\nMotivo: ${MOTIVO_PRESENTE[motivo]}`)) return;
    botao.disabled = true;
    avisar('info', 'Registrando…');
    try {
      const { error } = await supabase.rpc('adm_registrar_presente', { p_cliente: cliente.id, p_produto: produto.value, p_motivo: motivo });
      if (error) {
        console.error(error);
        throw new Error(/adm_registrar_presente|schema cache/i.test(error.message || '') ? 'Para registrar presentes, rode antes o SQL 059 no Supabase.'
          : error.code === 'P0001' ? error.message : 'Não deu para confirmar o registro. Antes de tentar de novo, feche e abra esta janela e veja se o presente já aparece.');
      }
      if (esta !== abertura) return;
      await abrirPedidosDoCliente(cliente, nomeDe);
      if (atual.cliente === cliente) avisar('ok', 'Presente registrado! 🎁 Ele aparece abaixo e também no topo da Minha área desta pessoa.');
    } catch (erro) { if (esta === abertura) avisar('erro', erro.message); } finally { botao.disabled = false; }
  });
  document.body.append(janela);
}

export async function abrirPedidosDoCliente(cliente, nomeDe) {
  if (!janela) criarJanela();
  atual = { cliente, nomeDe };
  avisar('info', '');
  const esta = ++abertura; // se abrir outra pessoa antes de carregar, a resposta antiga é ignorada
  const corpo = janela.querySelector('[data-corpo]');
  janela.querySelector('[data-pessoa]').innerHTML = `<p style="overflow-wrap:anywhere"><strong>${escapar(nomeDe(cliente.id))}</strong><br><span class="suave">${escapar(cliente.email)}</span></p>
    ${cliente.user_id ? '' : situacao('erro', 'Esta pessoa ainda não entrou no site com este e-mail. Para ver o presente, precisa entrar com ele.')}`;
  corpo.textContent = 'Carregando…';
  if (!janela.open) janela.showModal();
  try {
    const [pedidos, presentes, compras, emails, produtos, fundador] = await buscar(cliente.id);
    if (esta !== abertura) return;
    corpo.innerHTML = (pedidos.length || presentes.length || compras.length ? '' : situacao('info', 'Não há nada neste cadastro. A pessoa pode ter comprado com outro e-mail: feche esta janela e busque pelo nome.'))
      + (fundador ? `<div style="margin:1rem 0;padding:.8rem 1rem;border-radius:12px;background:#F7F3EE"><strong>⭐ Membro Fundador</strong><br>
          <span class="suave">O e-mail de boas-vindas tem os primeiros passos. O link do grupo dos Fundadores fica só na Minha área. Quem compra pelo site recebe sozinho; quem foi cadastrado à mão, envie por aqui.</span><br>
          <button type="button" class="botao botao-dourado botao-pequeno" style="margin-top:.5rem" data-boas-vindas>✉ Enviar e-mail de boas-vindas</button></div>` : '')
      + bloco('🎁 Presentes para enviar', presentes.map((g) => htmlPresente(g, nomeDe)), 'Nenhum presente neste cadastro.')
      + htmlRegistrar(produtos)
      + (presentes.some((g) => !g.resgatado_em && g.visivel) ? '<p class="suave">⚠️ Quem tiver o link pode resgatar o presente. Mande só para quem vai dar o presente. Só abra com outra conta se for um presente de teste.</p>' : '')
      + bloco('🧾 Pedidos no site', pedidos.map((p) => htmlPedido(p, presentes, emails)), 'Nenhum pedido neste cadastro.')
      + bloco('✨ Produtos liberados para esta pessoa', compras.map(htmlCompra), 'Nenhum produto avulso. O que vem com o plano Fundador não aparece aqui.')
      + '<p class="suave" style="margin-top:1rem">Abrir esta tela não muda nada na conta da pessoa. Só os botões de registrar presente e enviar e-mail fazem alguma coisa, e eles sempre pedem confirmação.</p>';
  } catch (e) {
    if (esta === abertura) corpo.innerHTML = situacao('erro', escapar(e.message));
  }
}
