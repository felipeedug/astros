// Avisa por e-mail quem precisa agir num vídeo ou texto da tela "Vídeos" (gravacoes.html):
//   evento 'enviado'  → quem aprova: "chegou um roteiro/texto para você aprovar"
//   evento 'ajuste'   → quem escreveu: "pediram um ajuste"
//   evento 'aprovado' → quem grava (vídeo) ou quem escreveu (texto): "foi aprovado"
// Chamada pelo site logo depois da ação, com a pessoa logada.
//
// Variáveis (Supabase → Edge Functions → Secrets):
//   RESEND_API_KEY  chave da API do Resend (Resend → API Keys)
//   RESEND_FROM     remetente, de um domínio verificado no Resend (ex.: Entre Estrelas <contato@entreestrelas.com>)
//   SITE_URL        endereço do site, sem barra no fim (ex.: https://entreestrelas.com)
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') || '';
const RESEND_FROM = Deno.env.get('RESEND_FROM') || 'Entre Estrelas <contato@entreestrelas.com>';
const SITE_URL = (Deno.env.get('SITE_URL') || 'https://entreestrelas.com').replace(/\/$/, '');

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const escapar = (t: unknown) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const primeiroNome = (p: { nome?: string | null; email?: string } | null) => (p?.nome || p?.email?.split('@')[0] || '').split(' ')[0];

function email({ ola, frase, titulo, detalhe, botao, link }: { ola: string; frase: string; titulo: string; detalhe: string; botao: string; link: string }) {
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#F5F1EA;font-family:Arial,Helvetica,sans-serif;color:#23303D">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F1EA;padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFDF8;border-radius:14px;overflow:hidden;border:1px solid #E6DFD2">
      <tr><td style="background:#16304D;padding:22px 28px;color:#E2BF5A;font:bold 18px Georgia,serif">✦ Entre Estrelas</td></tr>
      <tr><td style="padding:28px">
        <p style="margin:0 0 12px;font-size:16px">Olá, ${escapar(ola)}!</p>
        <p style="margin:0 0 18px;font-size:16px;line-height:1.55">${frase}</p>
        <p style="margin:0 0 6px;font:bold 19px Georgia,serif;color:#16304D">${escapar(titulo)}</p>
        ${detalhe ? `<p style="margin:0 0 22px;font-size:14px;line-height:1.5;color:#5A6270">${detalhe}</p>` : '<div style="height:16px"></div>'}
        <a href="${link}" style="display:inline-block;background:#E2BF5A;color:#16304D;text-decoration:none;font-weight:bold;padding:13px 24px;border-radius:999px">${escapar(botao)}</a>
        <p style="margin:26px 0 0;font-size:12px;color:#8A8F98">Você recebeu este aviso porque participa da produção de conteúdo do Entre Estrelas.</p>
      </td></tr>
    </table></td></tr></table></body></html>`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return resposta({ erro: 'Método não permitido.' }, 405);
  if (!RESEND_API_KEY) return resposta({ ok: false, motivo: 'RESEND_API_KEY não configurada' });

  let corpo: { id?: string; evento?: string };
  try { corpo = await req.json(); } catch { return resposta({ erro: 'Pedido inválido.' }, 400); }
  const { id, evento } = corpo;
  if (!id || !['enviado', 'ajuste', 'aprovado'].includes(evento || '')) return resposta({ erro: 'Pedido inválido.' }, 400);

  // Quem está avisando (precisa estar logado e participar do item)
  const comoUsuario = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: req.headers.get('Authorization') || '' } } });
  const { data: { user } } = await comoUsuario.auth.getUser();
  if (!user) return resposta({ erro: 'Entre no site.' }, 401);
  const servidor = createClient(SUPABASE_URL, SERVICE_KEY);
  const { data: eu } = await servidor.from('clientes').select('id, nome, email, papel, parceiro').eq('user_id', user.id).single();
  if (!eu) return resposta({ erro: 'Cadastro não encontrado.' }, 400);

  const { data: v } = await servidor.from('videos_pedidos').select('*').eq('id', id).single();
  if (!v) return resposta({ erro: 'Item não encontrado.' }, 404);
  const equipe = eu.papel === 'admin' || eu.parceiro === true;
  if (!equipe && ![v.responsavel_id, v.roteirista_id, v.revisor_id, v.aprovador_roteiro_id].includes(eu.id)) {
    return resposta({ erro: 'Sem permissão.' }, 403);
  }

  const texto = v.tipo === 'texto';
  const oque = texto ? 'texto' : 'roteiro';
  const paraId = evento === 'enviado' ? v.aprovador_roteiro_id
    : evento === 'ajuste' ? (v.roteirista_id || v.criado_por)
      : (texto ? (v.roteirista_id || v.criado_por) : v.responsavel_id);
  if (!paraId || paraId === eu.id) return resposta({ ok: true, enviado: false });
  const { data: para } = await servidor.from('clientes').select('nome, email').eq('id', paraId).single();
  if (!para?.email) return resposta({ ok: true, enviado: false });

  const quem = primeiroNome(eu) || 'A equipe';
  const prazo = v.prazo_roteiro || v.prazo || v.dia;
  const prazoTxt = prazo ? `Prazo: ${new Date(`${prazo}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}.` : '';
  const conteudo = {
    enviado: {
      assunto: `Para aprovar: ${v.titulo}`, botao: `Ler e aprovar o ${oque}`, aba: 'aprovar',
      frase: `${escapar(quem)} enviou um <strong>${oque}</strong> para você aprovar.`, detalhe: prazoTxt
    },
    ajuste: {
      assunto: `Ajuste pedido: ${v.titulo}`, botao: `Ver o ${oque}`, aba: 'escrever',
      frase: `${escapar(quem)} pediu um ajuste no ${oque}.`, detalhe: v.comentario_revisao ? `“${escapar(v.comentario_revisao)}”` : ''
    },
    aprovado: texto
      ? { assunto: `Texto aprovado: ${v.titulo}`, botao: 'Ver o texto', aba: 'todos', frase: `${escapar(quem)} aprovou o seu texto. ✨`, detalhe: '' }
      : { assunto: `Para gravar: ${v.titulo}`, botao: 'Ver o roteiro e gravar', aba: 'gravar',
          frase: `O roteiro foi aprovado e já está pronto para você gravar. 🎬`, detalhe: [prazoTxt, 'Depois de gravar, poste em colaboração com o Entre Estrelas e cole os links na página.'].filter(Boolean).join(' ') }
  }[evento as 'enviado' | 'ajuste' | 'aprovado'];

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: RESEND_FROM, to: [para.email], subject: conteudo.assunto,
      html: email({ ola: primeiroNome(para), frase: conteudo.frase, titulo: v.titulo, detalhe: conteudo.detalhe, botao: conteudo.botao,
        link: `${SITE_URL}/gravacoes.html?aba=${conteudo.aba}` })
    })
  });
  if (!r.ok) return resposta({ ok: false, erro: await r.text() }, 502);
  return resposta({ ok: true, enviado: true, para: primeiroNome(para) });
});
