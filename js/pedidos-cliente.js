// Painel → Clientes → "Pedidos e presentes": mostra o que aconteceu com as compras de uma pessoa.
// Só consulta: nada aqui muda pedido, presente ou conta. Quem protege os dados é o banco (RLS):
// só administradores leem os pedidos e presentes de outras pessoas.
import { supabase, escapar, linkDePresente, MOTIVOS_LIBERACAO } from './portal.js?v=20261129-imagem';

const reais = (c) => (Number(c || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const quando = (d) => (d ? new Date(d).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
const ORIGEM_PRESENTE = { compra: 'Comprado no site', gratis: 'Presente grátis', 'bonus-fundador': 'Presente surpresa dos Fundadores' };

async function buscar(id) {
  const respostas = await Promise.all([
    supabase.from('pedidos').select('id, status, itens, total_centavos, forma_pagamento, criado_em, pago_em').eq('cliente_id', id).order('criado_em', { ascending: false }),
    supabase.from('presentes').select('codigo, pedido_id, produto_id, comprador_id, destinatario_id, resgatado_em, enviado_em, visivel, origem, criado_em, produtos(nome)')
      .eq('comprador_id', id).order('criado_em', { ascending: false }),
    supabase.from('compras').select('status, origem, pago_em, produtos(nome)').eq('cliente_id', id).order('pago_em', { ascending: false })
  ]);
  const erro = respostas.find((r) => r.error)?.error;
  if (erro) { console.error(erro); throw new Error('Não foi possível carregar os pedidos e presentes. Confira a internet e tente de novo.'); }
  return respostas.map((r) => r.data || []);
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
    ${!g.resgatado_em && g.visivel ? `<button type="button" class="botao botao-dourado botao-pequeno" style="margin-top:.5rem" data-copiar-link="${escapar(linkDePresente(g.codigo))}">Copiar link</button>` : ''}`;
}

function htmlPedido(p, presentes) {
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
  return `<strong>${itens.join('<br>') || 'Pedido sem itens'}</strong><br><span class="suave">${reais(p.total_centavos)} · feito em ${quando(p.criado_em)}</span>${s}`;
}

function htmlCompra(c) {
  const origem = c.origem === 'presente' ? '🎁 recebeu de presente' : (MOTIVOS_LIBERACAO[c.origem] || c.origem || '');
  return `<strong>${escapar(c.produtos?.nome || 'Produto')}</strong> <span class="suave">· ${escapar(origem)} · ${quando(c.pago_em)}</span>${c.status === 'reembolsado' ? situacao('info', 'Reembolsado') : ''}`;
}

let janela, abertura = 0;
function criarJanela() {
  janela = document.createElement('dialog');
  janela.className = 'cartao';
  janela.setAttribute('aria-labelledby', 'pc-titulo');
  janela.style.cssText = 'width:min(640px,94vw);max-height:88vh;overflow:auto;box-sizing:border-box';
  janela.innerHTML = `<form method="dialog" style="display:flex;justify-content:space-between;gap:1rem;align-items:start">
      <h2 id="pc-titulo" style="margin:0">🧾 Pedidos e presentes</h2><button class="botao botao-leve botao-pequeno">Fechar</button></form>
    <div data-pessoa></div><div data-corpo></div>`;
  janela.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copiar-link]');
    if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copiarLink); b.textContent = '✓ Copiado'; }
    catch { b.textContent = 'Não copiou. Tente de novo'; }
    setTimeout(() => { b.textContent = 'Copiar link'; }, 2000);
  });
  document.body.append(janela);
}

export async function abrirPedidosDoCliente(cliente, nomeDe) {
  if (!janela) criarJanela();
  const esta = ++abertura; // se abrir outra pessoa antes de carregar, a resposta antiga é ignorada
  const corpo = janela.querySelector('[data-corpo]');
  janela.querySelector('[data-pessoa]').innerHTML = `<p style="overflow-wrap:anywhere"><strong>${escapar(nomeDe(cliente.id))}</strong><br><span class="suave">${escapar(cliente.email)}</span></p>
    ${cliente.user_id ? '' : situacao('erro', 'Esta pessoa ainda não entrou no site com este e-mail. Para ver o presente, precisa entrar com ele.')}`;
  corpo.textContent = 'Carregando…';
  if (!janela.open) janela.showModal();
  try {
    const [pedidos, presentes, compras] = await buscar(cliente.id);
    if (esta !== abertura) return;
    corpo.innerHTML = (pedidos.length || presentes.length || compras.length ? '' : situacao('info', 'Não há nada neste cadastro. A pessoa pode ter comprado com outro e-mail: feche esta janela e busque pelo nome.'))
      + bloco('🎁 Presentes para enviar', presentes.map((g) => htmlPresente(g, nomeDe)), 'Nenhum presente neste cadastro.')
      + (presentes.some((g) => !g.resgatado_em && g.visivel) ? '<p class="suave">⚠️ Quem tiver o link pode resgatar o presente. Mande só para quem comprou e não teste com outra conta.</p>' : '')
      + bloco('🧾 Pedidos no site', pedidos.map((p) => htmlPedido(p, presentes)), 'Nenhum pedido neste cadastro.')
      + bloco('✨ Produtos liberados para esta pessoa', compras.map(htmlCompra), 'Nenhum produto avulso. O que vem com o plano Fundador não aparece aqui.')
      + '<p class="suave" style="margin-top:1rem">Esta tela é só para consulta: nada muda na conta da pessoa.</p>';
  } catch (e) {
    if (esta === abertura) corpo.innerHTML = situacao('erro', escapar(e.message));
  }
}
