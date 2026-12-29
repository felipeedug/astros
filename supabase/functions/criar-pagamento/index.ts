// Cria um pagamento na InfinitePay (Checkout Integrado) só com os itens escolhidos.
// Chamada pelo site com a pessoa logada ou, sem login, só com o e-mail de quem compra. Os preços são calculados AQUI, no servidor:
// o navegador só diz o que quer comprar, nunca quanto custa.
//
// Variáveis (Supabase → Edge Functions → Secrets):
//   INFINITEPAY_HANDLE  sua InfiniteTag, sem o $ (ex.: entreestrelas)
//   SITE_URL            endereço do site, sem barra no fim (ex.: https://entreestrelas.com)
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const HANDLE = Deno.env.get('INFINITEPAY_HANDLE')!;
const SITE_URL = (Deno.env.get('SITE_URL') || '').replace(/\/$/, '');

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
// Telefone no formato que a InfinitePay espera (+55DDNNNNNNNNN). Sem DDI, considera Brasil.
const telefoneInternacional = (valor: unknown) => {
  const digitos = String(valor || '').replace(/\D/g, '');
  if (digitos.length === 10 || digitos.length === 11) return `+55${digitos}`;
  if (digitos.startsWith('55') && (digitos.length === 12 || digitos.length === 13)) return `+${digitos}`;
  return '';
};
const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return resposta({ erro: 'Método não permitido.' }, 405);

  // O que a pessoa quer (até 5 itens): [{ slug, presente }]
  // Sem login, vem também "comprador": { email, nome, aceita_novidades, indicacao }
  type Comprador = { email?: string; nome?: string; telefone?: string; aceita_novidades?: boolean; indicacao?: string };
  let pedidoBruto: { itens?: { slug: string; presente?: boolean }[]; comprador?: Comprador };
  try { pedidoBruto = await req.json(); } catch { return resposta({ erro: 'Pedido inválido.' }, 400); }
  const escolhidos = (pedidoBruto.itens || []).slice(0, 5);
  if (!escolhidos.length) return resposta({ erro: 'Nenhum item escolhido.' }, 400);

  // 1) Quem está comprando: a sessão do site ou, sem login, só o e-mail.
  // Sem login a compra fica guardada no e-mail; quando a pessoa entrar com ele,
  // o login é ligado ao cadastro (gatilho ligar_cliente_ao_login) e tudo aparece.
  const servidor = createClient(SUPABASE_URL, SERVICE_KEY);
  const autorizacao = req.headers.get('Authorization') || '';
  const comoUsuario = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: autorizacao } } });
  const { data: { user } } = await comoUsuario.auth.getUser();
  const comprador = pedidoBruto.comprador;

  let cliente: { id: string; nome: string | null; email: string; whatsapp: string | null } | null = null;
  let nomeInformado = '';
  let telefoneInformado = '';
  if (user) {
    ({ data: cliente } = await servidor.from('clientes')
      .select('id, nome, email, whatsapp').eq('user_id', user.id).single());
    if (!cliente) return resposta({ erro: 'Cadastro não encontrado.' }, 400);
  } else if (comprador?.email) {
    const email = String(comprador.email).toLowerCase().trim();
    if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return resposta({ erro: 'Confira o seu e-mail.' }, 400);
    }
    nomeInformado = String(comprador.nome || '').trim().slice(0, 120);
    telefoneInformado = telefoneInternacional(comprador.telefone);
    const aceita = comprador.aceita_novidades === true;
    // Cadastro novo só com o que a pessoa informou; cadastro que já existe não é alterado
    await servidor.from('clientes').upsert({
      email,
      nome: nomeInformado || null,
      whatsapp: telefoneInformado || null,
      aceita_novidades: aceita,
      aceita_novidades_em: aceita ? new Date().toISOString() : null,
      origem: 'compra-direta'
    }, { onConflict: 'email', ignoreDuplicates: true });
    ({ data: cliente } = await servidor.from('clientes')
      .select('id, nome, email, whatsapp, indicado_por').eq('email', email).single());
    if (!cliente) return resposta({ erro: 'Não foi possível registrar o seu e-mail. Tente de novo.' }, 500);
    // Cadastro que já existia sem nome ou sem telefone: completa só o que estava vazio
    const faltando: Record<string, string> = {};
    if (!cliente.nome && nomeInformado) faltando.nome = nomeInformado;
    if (!cliente.whatsapp && telefoneInformado) faltando.whatsapp = telefoneInformado;
    if (Object.keys(faltando).length) await servidor.from('clientes').update(faltando).eq('id', cliente.id);
    // Veio pelo link de uma parceira: associa, se ainda não tiver indicação
    const codigo = String(comprador.indicacao || '').trim();
    if (/^[\w-]{2,40}$/.test(codigo) && !(cliente as { indicado_por?: string | null }).indicado_por) {
      const { data: parceira } = await servidor.from('clientes')
        .select('id').eq('parceiro', true).ilike('codigo_indicacao', codigo.replace(/_/g, '\\_')).maybeSingle();
      if (parceira && parceira.id !== cliente.id) {
        await servidor.from('clientes').update({ indicado_por: parceira.id })
          .eq('id', cliente.id).is('indicado_por', null);
      }
    }
  } else {
    return resposta({ erro: 'Entre na sua área antes de comprar.' }, 401);
  }

  const { data: produtos } = await servidor.from('produtos')
    .select('id, slug, nome, preco_centavos, preco_membro_centavos, preco_presente_membro_centavos, permite_presente, ativo, concede_plano, venda_ate')
    .in('slug', escolhidos.map((i) => i.slug)).eq('ativo', true);

  // Desde 30/12/2026, Membro Fundador só por convite: a pessoa precisa ter sido indicada por alguém
  if (new Date() >= new Date('2026-12-30T00:00:00-03:00') && (produtos || []).some((p) => p.concede_plano === 'fundador')) {
    const { data: quem } = await servidor.from('clientes').select('indicado_por').eq('id', cliente.id).single();
    if (!quem?.indicado_por) return resposta({ erro: 'Membro Fundador agora é só por convite. Use o link de quem te convidou ou conheça a comunidade em entreestrelas.com/comunidade.' }, 400);
  }

  // Membro = plano ativo (Fundador/Comunidade): paga o preço de membro nos presentes
  const { data: planos } = await servidor.from('assinaturas')
    .select('id, fim, plano_id').eq('cliente_id', cliente.id).eq('status', 'ativa');
  const membro = (planos || []).some((p) => !p.fim || new Date(p.fim) > new Date());

  // 3) Preços calculados no servidor
  const itens = [];
  for (const escolha of escolhidos) {
    const p = (produtos || []).find((x) => x.slug === escolha.slug);
    if (!p) return resposta({ erro: `Item indisponível: ${escolha.slug}` }, 400);
    const presente = Boolean(escolha.presente);
    if (presente && !p.permite_presente) return resposta({ erro: `${p.nome} não pode ser dado de presente.` }, 400);
    if (p.venda_ate && new Date(p.venda_ate) < new Date()) return resposta({ erro: `As vendas de ${p.nome} foram encerradas.` }, 400);
    // Só conta plano que ainda vale: quem teve a comunidade e saiu pode voltar
    const valendo = (planos || []).filter((a) => !a.fim || new Date(a.fim) > new Date());
    if (p.concede_plano === 'comunidade' && valendo.some((a) => a.plano_id === 'fundador')) return resposta({ erro: 'Este e-mail já é de Membro Fundador e tem acesso a tudo. Você não precisa assinar.' }, 400);
    if (p.concede_plano === 'comunidade' && valendo.some((a) => a.plano_id === 'comunidade')) return resposta({ erro: 'Este e-mail já faz parte da comunidade. Entre na sua área com ele para ver tudo. Para trocar de plano, fale com a equipe.' }, 400);
    if (p.concede_plano && valendo.some((a) => a.plano_id === p.concede_plano)) return resposta({ erro: user ? `Você já é ${p.nome}.` : `Este e-mail já é ${p.nome}. Entre na sua área com ele para ver tudo.` }, 400);
    // Membro paga o preço de membro: para presentear (se houver) ou para si
    const precoMembro = presente ? (p.preco_presente_membro_centavos || p.preco_membro_centavos) : p.preco_membro_centavos;
    const preco = membro && precoMembro ? precoMembro : p.preco_centavos;
    if (!preco || preco < 100) return resposta({ erro: `${p.nome} ainda não tem preço.` }, 400);
    itens.push({ produto_id: p.id, slug: p.slug, nome: p.nome, presente, preco_centavos: preco });
  }
  const total = itens.reduce((soma, i) => soma + i.preco_centavos, 0);

  // 4) Registra o pedido (o id vira o order_nsu na InfinitePay)
  const { data: pedido, error: erroPedido } = await servidor.from('pedidos')
    .insert({ cliente_id: cliente.id, itens, total_centavos: total }).select('id').single();
  if (erroPedido || !pedido) return resposta({ erro: 'Não foi possível registrar o pedido.' }, 500);

  // 5) Pede o link à InfinitePay
  const cliente_ip: Record<string, string> = {};
  // Já vai preenchido na tela da InfinitePay (o que a pessoa acabou de digitar vem primeiro)
  const nomeIP = nomeInformado || cliente.nome;
  const telefoneIP = telefoneInformado || telefoneInternacional(cliente.whatsapp);
  if (nomeIP) cliente_ip.name = nomeIP;
  if (cliente.email) cliente_ip.email = cliente.email;
  if (telefoneIP) cliente_ip.phone_number = telefoneIP;

  const ip = await fetch('https://api.checkout.infinitepay.io/links', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      handle: HANDLE,
      order_nsu: pedido.id,
      redirect_url: `${SITE_URL}/pagamento-concluido.html`,
      webhook_url: `${SUPABASE_URL}/functions/v1/aviso-infinitepay`,
      items: itens.map((i) => ({
        quantity: 1,
        price: i.preco_centavos,
        description: i.presente ? `${i.nome} (presente)` : i.nome
      })),
      ...(Object.keys(cliente_ip).length ? { customer: cliente_ip } : {})
    })
  });
  const retorno = await ip.json().catch(() => ({}));
  if (!ip.ok || !retorno.url) {
    console.error('InfinitePay recusou o link', ip.status, retorno);
    await servidor.from('pedidos').update({ status: 'cancelado' }).eq('id', pedido.id);
    return resposta({ erro: 'O pagamento não pôde ser iniciado agora. Tente de novo em instantes.' }, 502);
  }

  await servidor.from('pedidos').update({ link_pagamento: retorno.url }).eq('id', pedido.id);
  return resposta({ url: retorno.url, pedido: pedido.id, total_centavos: total });
});
