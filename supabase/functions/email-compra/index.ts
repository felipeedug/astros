// E-mail da compra: o que a pessoa comprou, o próximo passo e, se for presente, o link para enviar.
// O e-mail vai SEMPRE para quem comprou (o e-mail do cadastro), nunca para um endereço vindo do pedido.
//
// Três usos:
//   { pedido_id }                  automático, chamado pela função aviso-infinitepay. Não precisa de login
//                                  porque só envia se o pedido estiver pago, e uma vez (supabase/059).
//   { pedido_id, reenviar: true }  Painel: enviar de novo (só administração)
//   { codigo }                     Painel: e-mail de um presente, para quem vai dar (só administração)
//   { boas_vindas: cliente_id }    Painel: boas-vindas para um Membro Fundador (ex.: cadastrado à mão; só administração)
//
// Publicar com "Verify JWT" DESLIGADO: quem pode usar cada opção é conferido aqui.
//
// Variáveis (as mesmas da função avisar-aprovacao):
//   RESEND_API_KEY, RESEND_FROM e SITE_URL
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') || '';
const RESEND_FROM = Deno.env.get('RESEND_FROM') || 'Entre Estrelas <contato@entreestrelas.com>';
const SITE_URL = (Deno.env.get('SITE_URL') || 'https://entreestrelas.com').replace(/\/$/, '');
const IMAGENS = 'https://entreestrelas.com'; // as imagens do e-mail ficam sempre no site publicado

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODIGO = /^[A-Z0-9]{6,16}$/;

// ------------------------------------------------------------------ Conteúdo
type Presente = { codigo: string; resgatado: boolean };
type Item = {
  nome: string; slug: string; presente: boolean; preco_centavos?: number;
  plano?: boolean; arquivo?: boolean; quando?: string; link?: Presente | null;
};
type Compra = {
  nome: string; email: string; itens: Item[];
  total_centavos?: number; forma?: string; data?: string; recibo?: string; numero?: string;
};

const escapar = (t: unknown) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const umaLinha = (t: unknown) => String(t ?? '').replace(/\s+/g, ' ').trim();
const reais = (c: number) => `R$ ${(c / 100).toFixed(2).replace('.', ',')}`;
const dataHora = (d: string, opcoes: Record<string, string>) =>
  new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', ...opcoes } as Intl.DateTimeFormatOptions).format(new Date(d));
const formaDePagamento = (f: string) => (/pix/i.test(f) ? 'Pix' : /cred|card|cart/i.test(f) ? 'Cartão de crédito' : /deb/i.test(f) ? 'Cartão de débito' : '');
const linkDoPresente = (codigo: string) => `${SITE_URL}/presente.html?c=${encodeURIComponent(codigo)}`;
// Endereço do comprovante: só aceita páginas da própria InfinitePay
function comprovante(url: unknown) {
  try {
    const u = new URL(String(url || ''));
    return u.protocol === 'https:' && (u.hostname === 'infinitepay.io' || u.hostname.endsWith('.infinitepay.io')) ? u.href : '';
  } catch { return ''; }
}

const FONTE = 'Arial,Helvetica,sans-serif';
const paragrafo = (html: string, margem = '0 0 16px') => `<p style="margin:${margem};font:16px/1.55 ${FONTE};color:#33414F">${html}</p>`;
const botao = (texto: string, link: string, cor = '#F0C75E') =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 14px"><tr><td align="center" bgcolor="${cor}" style="border-radius:999px;padding:13px 26px"><a href="${escapar(link)}" style="font:bold 16px ${FONTE};color:#0D1B2A;text-decoration:none">${escapar(texto)}</a></td></tr></table>`;

// O próximo passo de cada item (em HTML e em texto simples)
function passoDoItem(i: Item): { html: string; texto: string } {
  if (i.presente) {
    if (!i.link) {
      const t = 'Estamos preparando o link. Se ele não aparecer no topo da sua área, responda este e-mail.';
      return { html: paragrafo(t, '0'), texto: t };
    }
    if (i.link.resgatado) {
      const t = 'Este presente já foi recebido. ✓';
      return { html: paragrafo(t, '0'), texto: t };
    }
    const link = linkDoPresente(i.link.codigo);
    const zap = `https://wa.me/?text=${encodeURIComponent(`Tenho um presente para você ★ ${i.nome}, do Entre Estrelas. Abra este link para receber: ${link}`)}`;
    return {
      html: paragrafo('Este é o link do presente. <strong>Mande só para quem vai receber.</strong> A pessoa abre, entra com o próprio e-mail e recebe.', '0 0 14px')
        + botao('Enviar pelo WhatsApp', zap)
        + `<p style="margin:0;font:14px/1.5 ${FONTE};color:#5C6670">Ou copie e mande como preferir:<br><span style="color:#1E3A5F;word-break:break-all">${escapar(link)}</span></p>`,
      texto: `Mande este link só para quem vai receber: ${link}\nA pessoa abre, entra com o próprio e-mail e recebe.`
    };
  }
  if (i.slug.startsWith('comunidade-')) {
    const acesso = i.slug === 'comunidade-mensal'
      ? 'O seu acesso já está liberado, e o primeiro mês está pago. Nos próximos dias, você recebe da InfinitePay, no WhatsApp e no e-mail, o link da próxima mensalidade, que vence daqui a um mês.'
      : 'O seu acesso já está liberado e vale por 12 meses.';
    const convite = 'O seu primeiro passo é o Sintonia: 12 situações do dia a dia, em até 17 minutos, para você ver o quanto tem se escutado. Use este mesmo e-mail, para o resultado aparecer na sua Minha área.';
    const sintonia = `${SITE_URL}/sintonia/`;
    return {
      html: paragrafo(acesso, '0 0 14px') + paragrafo(`<strong style="color:#1E3A5F">Comece por aqui.</strong> ${convite}`, '0 0 14px') + botao('Fazer o Sintonia', sintonia),
      texto: `${acesso}\n\nComece por aqui. ${convite}\n${sintonia}`
    };
  }
  let t = 'Já está na sua Minha área.';
  if (i.plano) t = 'Você agora é Membro Fundador! Em seguida chega um e-mail de boas-vindas com os seus primeiros passos.';
  else if (i.arquivo) t = 'Para baixar, entre na sua Minha área.';
  else if (i.quando) t = `Quando: ${i.quando}. Na sua Minha área, você encontra as informações para participar.`;
  else if (i.slug.startsWith('horas-de-acompanhamento')) t = 'As suas horas já estão na sua Minha área. Em “Minhas horas de acompanhamento”, você escolhe a especialista, o dia e o horário.';
  else if (i.slug.startsWith('mapa-')) t = 'Entre na sua Minha área para ler. Se aparecer “Falta um passo”, cadastre a data, a hora e a cidade em que você nasceu. É uma vez só.';
  return { html: paragrafo(escapar(t), '0'), texto: t };
}

export function montarEmail(c: Compra) {
  const presentes = c.itens.filter((i) => i.presente);
  const soPresentes = presentes.length > 0 && presentes.length === c.itens.length;
  const prontos = soPresentes && presentes.every((i) => i.link && !i.link.resgatado);
  const fundador = c.itens.some((i) => i.plano);
  const comunidade = c.itens.some((i) => i.slug.startsWith('comunidade-'));
  const varios = presentes.length > 1;
  const titulo = prontos ? (varios ? 'Seus presentes estão prontos! 🎁' : 'Seu presente está pronto! 🎁')
    : fundador ? 'Você agora é Membro Fundador! ⭐'
    : comunidade ? 'Boas-vindas à comunidade! ✨'
      : c.total_centavos == null ? 'Seu presente 🎁' : 'Sua compra foi confirmada! ✨';
  const assunto = umaLinha(prontos ? (varios ? '🎁 Seus presentes estão prontos para enviar' : `🎁 Seu presente está pronto para enviar: ${presentes[0].nome}`)
    : fundador ? '⭐ Compra confirmada: você agora é Membro Fundador'
    : comunidade ? '✨ Boas-vindas à comunidade Entre Estrelas: seu acesso está liberado'
      : c.total_centavos == null ? `🎁 Seu presente: ${c.itens[0]?.nome || ''}` : `✨ Compra confirmada: ${c.itens.map((i) => i.nome).join(' e ')}`).slice(0, 150);

  const ola = umaLinha(c.nome).split(' ')[0];
  const saudacao = ola ? `Olá, ${ola}!` : 'Olá!';
  const abertura = c.total_centavos == null ? 'Você tem um presente para dar a alguém especial. 💛' : 'Agradecemos pela sua compra! Veja o que você comprou e o que fazer agora. 💛';

  const cartoes = c.itens.map((i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px"><tr><td width="4" bgcolor="#F0C75E" style="font-size:0;line-height:0">&nbsp;</td><td bgcolor="#FBF6EA" style="padding:18px 20px">
<p style="margin:0 0 10px;font:bold 18px/1.35 Georgia,serif;color:#1E3A5F">${i.presente ? '🎁 ' : ''}${escapar(i.nome)}${i.presente ? ` <span style="font:14px ${FONTE};color:#5C6670">(presente)</span>` : ''}</p>
${passoDoItem(i).html}</td></tr></table>`).join('');

  const forma = formaDePagamento(c.forma || '');
  const recibo = comprovante(c.recibo);
  const resumo = c.total_centavos == null ? '' : `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 22px;border-top:1px solid #E6DFD2;border-bottom:1px solid #E6DFD2"><tr><td style="padding:16px 0;font:15px/1.7 ${FONTE};color:#33414F">
<strong style="color:#1E3A5F">Resumo da compra</strong><br>${c.itens.map((i) => `${escapar(i.nome)}${i.presente ? ' (presente)' : ''}${i.preco_centavos != null ? `: ${reais(i.preco_centavos)}` : ''}`).join('<br>')}<br>
<strong>Total: ${reais(c.total_centavos)}</strong>${forma ? ` · ${forma}` : ''}${c.data ? `<br>Pago em ${escapar(c.data)}` : ''}${c.numero ? `<br><span style="color:#5C6670;font-size:13px">Pedido ${escapar(c.numero)}</span>` : ''}${recibo ? `<br><a href="${escapar(recibo)}" style="color:#1E3A5F">Ver comprovante</a>` : ''}
</td></tr></table>`;

  const acesso = `Entre com este mesmo e-mail (${c.email}). Não precisa de senha: você recebe um link e um código. Se não chegar, olhe o spam.`;
  const semNascimento = soPresentes ? ' Para presentear, você não precisa cadastrar os seus dados de nascimento.' : '';
  const area = `${SITE_URL}/minha-area.html`;

  const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapar(assunto)}</title></head>
<body style="margin:0;padding:0;background:#F7F3EE">
<div style="display:none;max-height:0;overflow:hidden">${prontos ? 'Veja como enviar para quem vai receber.' : 'Veja o que você comprou e o próximo passo.'}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F7F3EE"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">
<tr><td align="center" bgcolor="#1E3A5F" style="padding:22px"><img src="${IMAGENS}/fonts/Logo%20Estrelas%20Novo%20Horizontal.png" width="230" alt="Entre Estrelas" style="display:block;width:230px;max-width:80%;height:auto;border:0;font:bold 20px Georgia,serif;color:#F0C75E"></td></tr>
<tr><td bgcolor="#FFFFFF" style="padding:30px 26px 26px">
<h1 style="margin:0 0 18px;font:bold 27px/1.25 Georgia,serif;color:#1E3A5F">${titulo}</h1>
${paragrafo(escapar(saudacao))}
${paragrafo(abertura, '0 0 20px')}
${cartoes}
${resumo}
${paragrafo(`<strong style="color:#1E3A5F">Para ver na sua Minha área</strong> (a sua página pessoal no site, onde fica tudo o que é seu): ${escapar(acesso)}${semNascimento}`, '20px 0 18px')}
${botao('Abrir a minha área', area)}
${paragrafo('Ficou com alguma dúvida? É só responder este e-mail.', '20px 0 16px')}
${paragrafo('Com carinho,<br><strong style="color:#1E3A5F">Equipe Entre Estrelas</strong>', '0')}
</td></tr>
<tr><td align="center" bgcolor="#1E3A5F" style="padding:20px;font:13px/1.6 ${FONTE};color:#D9E2EC">Você recebeu este e-mail por causa ${c.total_centavos == null ? 'de um presente registrado no seu cadastro' : 'da sua compra'}.<br><a href="${IMAGENS}" style="color:#F0C75E;text-decoration:none">entreestrelas.com</a></td></tr>
</table></td></tr></table></body></html>`;

  const text = [saudacao, abertura,
    ...c.itens.map((i) => `${i.nome}${i.presente ? ' (presente)' : ''}\n${passoDoItem(i).texto}`),
    c.total_centavos == null ? '' : `Total: ${reais(c.total_centavos)}${forma ? ` (${forma})` : ''}${c.data ? `\nPago em ${c.data}` : ''}${c.numero ? `\nPedido ${c.numero}` : ''}`,
    `Minha área (a sua página pessoal no site, onde fica tudo o que é seu): ${acesso}${semNascimento}\n${area}`,
    'Ficou com alguma dúvida? É só responder este e-mail.\n\nCom carinho,\nEquipe Entre Estrelas'
  ].filter(Boolean).join('\n\n');

  return { assunto, html, text };
}

// ------------------------------------------------------------------ Boas-vindas do Membro Fundador
// Vai sozinho, logo depois do e-mail da compra, quando o pedido pago tem o Membro Fundador.
// Mesmo conteúdo de privado/previa-emails/boas-vindas.html, mas SEM o link do grupo dos Fundadores:
// ele fica só na Minha área, para quem tem o plano ativo (supabase/060). Assim o e-mail encaminhado não expõe o grupo.
// O aviso da Árvore some sozinho quando a vivência passa
const ARVORE_ATE = Date.parse('2026-12-05T14:30:00-03:00');

export function montarBoasVindas(nome: string, agora = Date.now()) {
  const ola = umaLinha(nome).split(' ')[0];
  const assunto = '✨ Boas-vindas ao Entre Estrelas: seus primeiros passos';
  const p = (html: string, margem = '0 0 16px') => `<p style="margin:${margem};font:16px/1.55 ${FONTE};color:#33414F">${html}</p>`;
  const caixa = (html: string) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px"><tr><td width="4" bgcolor="#F0C75E" style="font-size:0;line-height:0">&nbsp;</td><td bgcolor="#F7F3EE" style="padding:18px 22px;font:16px/1.6 ${FONTE};color:#1E3A5F">${html}</td></tr></table>`;
  const botaoCentro = (texto: string, link: string, fundo: string, cor: string) => `<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto"><tr><td align="center" bgcolor="${fundo}" style="border-radius:999px;padding:14px 30px"><a href="${escapar(link)}" style="font:bold 16px ${FONTE};color:${cor};text-decoration:none">${escapar(texto)}</a></td></tr></table>`;
  const nota = (t: string) => `<p style="margin:10px 0 28px;text-align:center;font:14px/1.5 ${FONTE};color:#5C6670">${t}</p>`;
  const area = `${SITE_URL}/minha-area.html`;
  const passos = `${SITE_URL}/comece/`;
  const arvore = agora < ARVORE_ATE;

  const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Boas-vindas ao Entre Estrelas</title></head>
<body style="margin:0;padding:0;background:#F7F3EE">
<div style="display:none;max-height:0;overflow:hidden">Seu caminho começa aqui: 5 passos simples.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F7F3EE"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px">
<tr><td align="center" bgcolor="#1E3A5F" style="padding:0"><img src="${IMAGENS}/images/email/te-damos-boas-vindas.jpg" width="600" alt="Entre Estrelas: te damos boas-vindas!" style="display:block;width:100%;max-width:600px;height:auto;border:0"></td></tr>
<tr><td bgcolor="#FFFFFF" style="padding:32px 32px 28px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px"><tr>
<td valign="middle"><p style="margin:0 0 8px;font:bold 14px/1.4 ${FONTE};color:#B08D22;letter-spacing:2px">BOAS-VINDAS ⭐</p>
<h1 style="margin:0;font:bold 28px/1.25 Georgia,serif;color:#1E3A5F">Que bom ter você com a gente ✨</h1></td>
<td width="104" align="right" valign="middle" style="padding-left:16px"><img src="${IMAGENS}/images/ofertas/mini/membro-fundador.jpg" width="88" height="88" alt="Membro Fundador" style="display:block;width:88px;height:88px;border:0;border-radius:14px"></td>
</tr></table>
${p(`Olá, ${escapar(ola || 'Membro Fundador')}!`)}
${p('Você agora faz parte do <strong style="color:#1E3A5F">Entre Estrelas</strong> como <strong style="color:#1E3A5F">Membro Fundador</strong>, e estamos muito felizes com a sua chegada. ❤️')}
${p('Para você aproveitar tudo desde o começo, é só seguir estes passos.', '0 0 22px')}
${caixa(`<strong>Comece por aqui:</strong><br>1️⃣ <strong>Entre na sua Minha área</strong>, a sua página pessoal dentro do site, onde fica tudo o que é seu: em <strong>entreestrelas.com</strong>, clique em <strong>Entrar</strong>, no alto da página, e use <strong>este mesmo e-mail</strong>. Você recebe um link e um código, sem senha. Se não chegar, olhe o spam.<br>2️⃣ <strong>Cadastre seus dados:</strong> se aparecer "Falta um passo", informe a data, a hora e a cidade em que você nasceu. É uma vez só.<br>3️⃣ <strong>Abra o seu Mapa da Vida:</strong> ele fica em "Minha jornada". Leia com calma e salve em PDF, se quiser.<br>4️⃣ <strong>Participe:</strong> em "O que vem pela frente", clique em <strong>★ Quero participar</strong> para se inscrever.<br>5️⃣ <strong>Vote:</strong> clique em <strong>★ Quero primeiro</strong> nas análises que você quer ver antes.<br><br>🎬 Prefere ver em vídeo? <a href="${passos}" style="color:#1E3A5F;font-weight:bold">Veja os Primeiros passos</a>, vídeos de menos de 1 minuto.`)}
${botaoCentro('Entrar na minha área', area, '#F0C75E', '#0D1B2A')}
${nota('Você só precisa entrar uma vez em cada aparelho.')}
${caixa(`<strong>O que vem por aí:</strong><br>${arvore ? '🎄 Sábado, 5/12, às 14h30: <strong>Árvore de Natal com Raízes</strong>, já incluída para você. Faça sua inscrição na Minha área.<br>' : ''}✨ Dezembro: lançamento do <strong>Mapa do Ano</strong>`)}
${p('<strong style="color:#1E3A5F">Entre também no grupo dos Fundadores no WhatsApp.</strong> Só a equipe publica, sem enxurrada de mensagens: lives, vivências e lançamentos em primeira mão. <strong style="color:#1E3A5F">O link para entrar está na sua Minha área</strong>, logo no começo.')}
${p('Ficou com alguma dúvida? É só responder este e-mail.')}
${p('Uma estrela sozinha brilha por si. Uma constelação ilumina o céu inteiro. 🌟')}
${p('Com carinho,<br><strong style="color:#1E3A5F">Equipe Entre Estrelas</strong>', '0')}
</td></tr>
<tr><td align="center" bgcolor="#1E3A5F" style="padding:22px;font:13px/1.6 ${FONTE};color:#D9E2EC">Todos somos feitos do pó de estrelas.<br><a href="${IMAGENS}" style="color:#F0C75E;text-decoration:none">entreestrelas.com</a></td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    `Olá, ${ola || 'Membro Fundador'}!`,
    'Você agora faz parte do Entre Estrelas como Membro Fundador, e estamos muito felizes com a sua chegada.',
    'Comece por aqui:\n1. Entre na sua Minha área, a sua página pessoal dentro do site, onde fica tudo o que é seu: em entreestrelas.com, clique em Entrar, no alto da página, e use este mesmo e-mail. Você recebe um link e um código, sem senha. Se não chegar, olhe o spam.\n2. Se aparecer "Falta um passo", informe a data, a hora e a cidade em que você nasceu. É uma vez só.\n3. Abra o seu Mapa da Vida, em "Minha jornada".\n4. Em "O que vem pela frente", clique em Quero participar para se inscrever.\n5. Clique em Quero primeiro nas análises que você quer ver antes.',
    `Minha área: ${area}\nPrimeiros passos em vídeo: ${passos}`,
    `O que vem por aí:${arvore ? '\nSábado, 5/12, às 14h30: Árvore de Natal com Raízes, já incluída para você. Faça sua inscrição na Minha área.' : ''}\nDezembro: lançamento do Mapa do Ano`,
    'Grupo dos Fundadores no WhatsApp (só a equipe publica): o link para entrar está na sua Minha área, logo no começo.',
    'Ficou com alguma dúvida? É só responder este e-mail.\n\nCom carinho,\nEquipe Entre Estrelas'
  ].join('\n\n');

  return { assunto, html, text };
}

// ------------------------------------------------------------------ Envio
// Tenta até 3 vezes. A chave de idempotência faz o Resend ignorar repetições do mesmo envio.
async function enviar(para: string, e: { assunto: string; html: string; text: string }, chave: string): Promise<string> {
  let motivo = '';
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    if (tentativa) await new Promise((ok) => setTimeout(ok, 800 * tentativa));
    try {
      const r = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': chave },
        body: JSON.stringify({ from: RESEND_FROM, to: [para], subject: e.assunto, html: e.html, text: e.text }),
        signal: AbortSignal.timeout(10000)
      });
      if (r.ok) return '';
      motivo = `Resend ${r.status}: ${(await r.text()).slice(0, 300)}`;
      if (r.status !== 429 && r.status < 500) break; // erro de configuração: repetir não resolve
    } catch (erro) { motivo = `Sem resposta do Resend: ${String(erro).slice(0, 200)}`; }
  }
  console.error('E-mail não enviado', chave, motivo);
  return motivo || 'Não foi possível enviar.';
}

// deno-lint-ignore no-explicit-any
type Banco = any;

async function emailDoPresente(servidor: Banco, codigo: string) {
  const { data: g } = await servidor.from('presentes')
    .select('codigo, resgatado_em, visivel, comprador_id, produto_id').eq('codigo', codigo).maybeSingle();
  if (!g || !g.visivel) return resposta({ erro: 'Presente não encontrado.' }, 404);
  if (g.resgatado_em) return resposta({ erro: 'Este presente já foi recebido.' }, 409);
  const [{ data: cliente }, { data: produto }] = await Promise.all([
    servidor.from('clientes').select('nome, email').eq('id', g.comprador_id).single(),
    servidor.from('produtos').select('nome, slug').eq('id', g.produto_id).single()
  ]);
  if (!cliente?.email || !produto) return resposta({ erro: 'Cadastro ou produto não encontrado.' }, 404);
  const erro = await enviar(cliente.email, montarEmail({
    nome: cliente.nome || '', email: cliente.email,
    itens: [{ nome: produto.nome, slug: produto.slug, presente: true, link: { codigo: g.codigo, resgatado: false } }]
  }), `presente-${codigo}-${crypto.randomUUID()}`);
  return erro ? resposta({ erro: `O e-mail não foi enviado. ${erro}` }, 502) : resposta({ ok: true, enviado: true });
}

// Boas-vindas pelo Painel: só para quem tem o plano Fundador ativo
async function emailDeBoasVindas(servidor: Banco, clienteId: string) {
  const [{ data: cliente }, { data: planos, error }] = await Promise.all([
    servidor.from('clientes').select('nome, email').eq('id', clienteId).maybeSingle(),
    servidor.from('assinaturas').select('fim').eq('cliente_id', clienteId).eq('plano_id', 'fundador').eq('status', 'ativa')
  ]);
  if (!cliente?.email) return resposta({ erro: 'Cadastro não encontrado ou sem e-mail.' }, 404);
  if (error) return resposta({ erro: 'Não foi possível conferir o plano desta pessoa.' }, 500);
  const ativo = (planos || []).some((a: { fim: string | null }) => !a.fim || new Date(a.fim).getTime() > Date.now());
  if (!ativo) return resposta({ erro: 'Esta pessoa ainda não é Membro Fundador. Libere o plano antes de enviar as boas-vindas.' }, 409);
  const erro = await enviar(cliente.email, montarBoasVindas(cliente.nome || ''), `boas-vindas-painel-${clienteId}-${crypto.randomUUID()}`);
  return erro ? resposta({ erro: `O e-mail não foi enviado. ${erro}` }, 502) : resposta({ ok: true, enviado: true });
}

async function emailDoPedido(servidor: Banco, id: string, reenviar: boolean) {
  const { data: reservado, error: erroReserva } = await servidor.rpc('reservar_email_compra', { p_pedido: id, p_reenviar: reenviar });
  if (erroReserva) {
    console.error('reservar_email_compra', erroReserva);
    return resposta({ erro: 'O controle de e-mails não está ativo (supabase/059).' }, 500);
  }
  if (!reservado) {
    return reenviar ? resposta({ erro: 'Este pedido não está pago ou o e-mail já está sendo enviado. Espere 2 minutos e tente de novo.' }, 409)
      : resposta({ ok: true, enviado: false }); // não está pago, é antigo ou já foi enviado
  }

  let erro = '';
  let boasVindas: { nome: string; email: string } | null = null; // Membro Fundador: e-mail de boas-vindas depois da compra
  try {
    const { data: p, error } = await servidor.from('pedidos')
      .select('id, cliente_id, itens, total_centavos, forma_pagamento, recibo_url, pago_em').eq('id', id).single();
    if (error || !p) throw new Error('Pedido não encontrado.');
    const itens = (Array.isArray(p.itens) ? p.itens : []) as { produto_id: string; slug: string; nome: string; presente?: boolean; preco_centavos?: number }[];
    const ids = [...new Set(itens.map((i) => i.produto_id))];
    const [c, pr, g, ev] = await Promise.all([
      servidor.from('clientes').select('nome, email').eq('id', p.cliente_id).single(),
      servidor.from('produtos').select('id, concede_plano, arquivo_caminho').in('id', ids),
      servidor.from('presentes').select('codigo, produto_id, resgatado_em').eq('pedido_id', id).order('criado_em'),
      servidor.from('eventos').select('produto_id, inicio').in('produto_id', ids).eq('ativo', true).gt('inicio', new Date().toISOString()).order('inicio')
    ]);
    const falha = c.error || pr.error || g.error || ev.error;
    if (falha || !c.data?.email) throw new Error(falha?.message || 'Cadastro sem e-mail.');

    const sobram = [...(g.data || [])]; // dois presentes iguais = dois links diferentes
    const montados: Item[] = itens.map((i) => {
      const produto = (pr.data || []).find((x: { id: string }) => x.id === i.produto_id);
      const plano = produto?.concede_plano === 'fundador'; // só o Fundador recebe o e-mail de boas-vindas dele
      const presente = Boolean(i.presente) && !produto?.concede_plano; // mesma regra de liberar_pedido
      const onde = presente ? sobram.findIndex((x) => x.produto_id === i.produto_id) : -1;
      const meu = onde >= 0 ? sobram.splice(onde, 1)[0] : null;
      const evento = presente ? null : (ev.data || []).find((x: { produto_id: string }) => x.produto_id === i.produto_id);
      return {
        nome: i.nome || 'Produto', slug: i.slug || '', presente, preco_centavos: i.preco_centavos, plano,
        arquivo: Boolean(produto?.arquivo_caminho),
        quando: evento ? dataHora(evento.inicio, { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '',
        link: meu ? { codigo: meu.codigo, resgatado: Boolean(meu.resgatado_em) } : null
      };
    });
    if (!montados.length) throw new Error('Pedido sem itens.');

    const email = montarEmail({
      nome: c.data.nome || '', email: c.data.email, itens: montados, total_centavos: p.total_centavos,
      forma: p.forma_pagamento || '', recibo: p.recibo_url || '', numero: String(p.id).slice(0, 8).toUpperCase(),
      data: p.pago_em ? dataHora(p.pago_em, { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''
    });
    erro = await enviar(c.data.email, email, reenviar ? `reenvio-${id}-${crypto.randomUUID()}` : `compra-${id}`);
    if (!reenviar && montados.some((i) => i.plano)) boasVindas = { nome: c.data.nome || '', email: c.data.email };
  } catch (e) {
    console.error('E-mail da compra', id, e);
    erro = 'Não foi possível montar o e-mail.';
  }

  if (!erro) {
    const { error } = await servidor.from('pedidos')
      .update({ email_situacao: 'enviado', email_enviado_em: new Date().toISOString() }).eq('id', id);
    if (error) console.error('E-mail enviado, mas não marcado', id, error);
    // Só no automático e uma vez por pedido (a chave faz o Resend ignorar repetições). Se falhar, a compra continua certa.
    if (boasVindas) {
      const falhou = await enviar(boasVindas.email, montarBoasVindas(boasVindas.nome), `boas-vindas-${id}`);
      if (falhou) console.error('Boas-vindas não enviadas', id, falhou);
    }
    return resposta({ ok: true, enviado: true });
  }
  // Se um envio anterior tinha dado certo, continua "enviado": assim o automático não repete
  const { data: antes } = await servidor.from('pedidos').select('email_enviado_em').eq('id', id).single();
  await servidor.from('pedidos').update({ email_situacao: antes?.email_enviado_em ? 'enviado' : 'erro' }).eq('id', id);
  return reenviar ? resposta({ erro: `O e-mail não foi enviado. ${erro}` }, 502) : resposta({ ok: false, enviado: false }, 502);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return resposta({ erro: 'Método não permitido.' }, 405);

  let corpo: { pedido_id?: unknown; reenviar?: unknown; codigo?: unknown; boas_vindas?: unknown };
  try { corpo = await req.json(); } catch { return resposta({ erro: 'Pedido inválido.' }, 400); }
  const pedido = String(corpo?.pedido_id || '');
  const codigo = String(corpo?.codigo || '').toUpperCase();
  const reenviar = corpo?.reenviar === true;
  const boasVindas = String(corpo?.boas_vindas || '');
  const porBoasVindas = !pedido && UUID.test(boasVindas);
  const porCodigo = !pedido && !porBoasVindas && CODIGO.test(codigo);
  if (!porCodigo && !porBoasVindas && !UUID.test(pedido)) return resposta({ erro: 'Pedido inválido.' }, 400);

  const servidor = createClient(SUPABASE_URL, SERVICE_KEY);
  // Presente, boas-vindas e reenvio: só a administração. Confere antes de qualquer outra coisa.
  if (porCodigo || porBoasVindas || reenviar) {
    const comoUsuario = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: req.headers.get('Authorization') || '' } } });
    const { data } = await comoUsuario.auth.getUser();
    if (!data?.user) return resposta({ erro: 'Entre no site.' }, 401);
    const { data: eu } = await servidor.from('clientes').select('papel').eq('user_id', data.user.id).single();
    if (eu?.papel !== 'admin') return resposta({ erro: 'Só a administração pode enviar este e-mail.' }, 403);
  }
  if (!RESEND_API_KEY) return resposta({ erro: 'O envio de e-mails ainda não foi configurado (RESEND_API_KEY).' }, 503);

  if (porBoasVindas) return emailDeBoasVindas(servidor, boasVindas);
  return porCodigo ? emailDoPresente(servidor, codigo) : emailDoPedido(servidor, pedido, reenviar);
});
