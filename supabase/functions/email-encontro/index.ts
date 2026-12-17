// Avisa por e-mail quando um encontro das Horas de Acompanhamento é marcado ou desmarcado:
// um e-mail para a pessoa e outro para a especialista.
// Chamada pelas páginas (Minha área, agenda da especialista, Painel) logo depois de marcar ou desmarcar,
// com { id, evento: 'marcado' | 'desmarcado' }. Precisa de login: só quem faz parte do encontro
// (a pessoa, a especialista) ou a administração consegue pedir o aviso. Cada aviso sai uma vez só.
//
// Variáveis (Supabase → Edge Functions → Secrets), as mesmas das outras funções de e-mail:
//   RESEND_API_KEY, RESEND_FROM, SITE_URL
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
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

// "quinta-feira, 18 de dezembro, às 14h" no horário de Brasília
function quando(iso: string) {
  const d = new Date(iso);
  const dia = d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: 'numeric', month: 'long' });
  const [h, m] = d.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' }).split(':');
  return `${dia}, às ${Number(h)}h${m === '00' ? '' : m} (horário de Brasília)`;
}

function moldura(titulo: string, corpo: string) {
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#F5F1EA;font-family:Arial,Helvetica,sans-serif;color:#23303D">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F1EA;padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFDF8;border-radius:16px;overflow:hidden;border:1px solid #E6DFD2">
      <tr><td style="background:#16304D;padding:22px 28px;text-align:center">
        <div style="color:#F0C75E;font:bold 12px Arial,sans-serif;letter-spacing:3px">HORAS DE ACOMPANHAMENTO</div>
        <div style="color:#FAF7F0;font:bold 24px Georgia,serif;margin-top:8px">${escapar(titulo)}</div>
      </td></tr>
      <tr><td style="padding:24px 28px 26px;font-size:15px;line-height:1.6;color:#23303D">${corpo}
        <p style="margin:22px 0 0">Com carinho,<br><strong style="color:#16304D">Equipe Entre Estrelas</strong></p>
      </td></tr>
    </table></td></tr></table></body></html>`;
}
const botao = (href: string, texto: string) =>
  `<p style="margin:18px 0"><a href="${href}" style="display:inline-block;background:#16304D;color:#F0C75E;text-decoration:none;font-weight:bold;padding:12px 24px;border-radius:999px">${escapar(texto)}</a></p>`;
const destaque = (html: string) =>
  `<p style="margin:14px 0;padding:14px 16px;background:#FBF3DC;border-left:4px solid #F0C75E;border-radius:8px">${html}</p>`;

async function enviar(para: string, assunto: string, html: string) {
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: RESEND_FROM, to: [para], subject: assunto, html })
  });
  if (!r.ok) throw new Error(await r.text());
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return resposta({ erro: 'Método não permitido.' }, 405);
  if (!RESEND_API_KEY) return resposta({ ok: false, motivo: 'RESEND_API_KEY não configurada' });

  let id = '', evento = '';
  try { const corpo = await req.json(); id = String(corpo?.id || ''); evento = String(corpo?.evento || ''); } catch { /* corpo inválido */ }
  if (!/^[0-9a-f-]{36}$/i.test(id) || !['marcado', 'desmarcado'].includes(evento)) return resposta({ erro: 'Pedido inválido.' }, 400);

  // Quem chamou precisa enxergar o encontro (a regra de segurança do banco decide: a pessoa, a especialista ou a administração)
  const comoQuemChamou = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: req.headers.get('Authorization') || '' } }
  });
  const { data: visivel } = await comoQuemChamou.from('encontros').select('id').eq('id', id).maybeSingle();
  if (!visivel) return resposta({ erro: 'Encontro não encontrado.' }, 404);

  const servidor = createClient(SUPABASE_URL, SERVICE_KEY);
  const { data: e } = await servidor.from('encontros').select('*').eq('id', id).single();
  if (!e) return resposta({ erro: 'Encontro não encontrado.' }, 404);
  if (evento === 'marcado' && e.situacao !== 'marcado') return resposta({ ok: true, enviado: false, motivo: 'não está marcado' });
  if (evento === 'desmarcado' && e.situacao !== 'desmarcado') return resposta({ ok: true, enviado: false, motivo: 'não foi desmarcado' });

  // Marca antes de enviar, para nunca mandar duas vezes
  const coluna = evento === 'marcado' ? 'aviso_marcado_em' : 'aviso_desmarcado_em';
  const { data: marcado } = await servidor.from('encontros').update({ [coluna]: new Date().toISOString() })
    .eq('id', id).is(coluna, null).select('id');
  if (!marcado?.length) return resposta({ ok: true, enviado: false, motivo: 'já avisado' });

  const [{ data: pessoa }, { data: esp }] = await Promise.all([
    servidor.from('clientes').select('nome, email').eq('id', e.cliente_id).single(),
    servidor.from('especialistas').select('nome_apresentacao, clientes(email, nome)').eq('cliente_id', e.especialista_id).single()
  ]);
  const espEmail = (esp as any)?.clientes?.email as string | undefined;
  const espNome = String(esp?.nome_apresentacao || 'a especialista');
  const espPrimeiro = (String((esp as any)?.clientes?.nome || espNome).split(' ')[0]) || espNome;
  const pessoaNome = String(pessoa?.nome || '').trim() || 'Uma pessoa da comunidade';
  const pessoaPrimeiro = pessoaNome.split(' ')[0];
  const data = quando(e.inicio);
  const minhaArea = `${SITE_URL}/minha-area.html#cartao-horas`;
  const agenda = `${SITE_URL}/agenda-especialista.html`;
  const link = e.link_chamada
    ? `O link da chamada: <a href="${escapar(e.link_chamada)}" style="color:#16304D;font-weight:bold">${escapar(e.link_chamada)}</a>`
    : 'O link da chamada vai aparecer na sua Minha área, junto do encontro.';

  const mensagens: [string | undefined, string, string][] = [];
  if (evento === 'marcado') {
    mensagens.push([pessoa?.email, `Seu encontro com ${espNome} está marcado ✨`, moldura('Encontro marcado', `
      <p style="margin:0 0 12px">Olá, ${escapar(pessoaPrimeiro)}!</p>
      <p style="margin:0 0 12px">O seu encontro individual com <strong>${escapar(espNome)}</strong>, especialista do Entre Estrelas, está marcado.</p>
      ${destaque(`<strong>${escapar(data)}</strong><br>Duração: 1 hora, por vídeo.`)}
      <p style="margin:0 0 12px">${link}</p>
      <p style="margin:0 0 12px">Se precisar desmarcar, faça isso pela sua Minha área com pelo menos 24 horas de antecedência: assim a hora volta para o seu saldo.</p>
      ${botao(minhaArea, 'Ver na minha área')}`)]);
    mensagens.push([espEmail, `Novo encontro: ${pessoaPrimeiro}, ${data}`, moldura('Novo encontro na sua agenda', `
      <p style="margin:0 0 12px">Olá, ${escapar(espPrimeiro)}!</p>
      <p style="margin:0 0 12px"><strong>${escapar(pessoaNome)}</strong> marcou um encontro de Horas de Acompanhamento com você.</p>
      ${destaque(`<strong>${escapar(data)}</strong><br>Duração: 1 hora, por vídeo.`)}
      <p style="margin:0 0 12px">${e.link_chamada ? 'O link fixo da sua sala já foi colocado no encontro.' : 'Lembre de colar o link da chamada (ex.: Google Meet) no encontro, na sua agenda.'}</p>
      ${botao(agenda, 'Abrir minha agenda')}`)]);
  } else {
    const porQuem = e.desmarcado_por === 'pessoa' ? pessoaPrimeiro : e.desmarcado_por === 'especialista' ? espNome : 'a equipe';
    const hora = e.hora_devolvida
      ? 'A hora voltou para o seu saldo: é só escolher um novo horário quando quiser.'
      : 'Como o encontro foi desmarcado com menos de 24 horas de antecedência, a hora não volta para o saldo. Se tiver acontecido um imprevisto, fale com a gente respondendo este e-mail.';
    mensagens.push([pessoa?.email, `Encontro desmarcado: ${data}`, moldura('Encontro desmarcado', `
      <p style="margin:0 0 12px">Olá, ${escapar(pessoaPrimeiro)}!</p>
      <p style="margin:0 0 12px">O seu encontro com <strong>${escapar(espNome)}</strong> de <strong>${escapar(data)}</strong> foi desmarcado${e.desmarcado_por === 'pessoa' ? '' : ` por ${escapar(porQuem)}`}.</p>
      ${e.motivo && e.desmarcado_por !== 'pessoa' ? destaque(escapar(e.motivo)) : ''}
      <p style="margin:0 0 12px">${hora}</p>
      ${botao(minhaArea, 'Escolher outro horário')}`)]);
    mensagens.push([espEmail, `Encontro desmarcado: ${pessoaPrimeiro}, ${data}`, moldura('Encontro desmarcado', `
      <p style="margin:0 0 12px">Olá, ${escapar(espPrimeiro)}!</p>
      <p style="margin:0 0 12px">O encontro com <strong>${escapar(pessoaNome)}</strong> de <strong>${escapar(data)}</strong> foi desmarcado por ${escapar(e.desmarcado_por === 'especialista' ? 'você' : porQuem)}. O horário voltou a ficar livre na sua agenda.</p>
      ${e.motivo ? destaque(escapar(e.motivo)) : ''}
      ${botao(agenda, 'Abrir minha agenda')}`)]);
  }

  const erros: string[] = [];
  for (const [para, assunto, html] of mensagens) {
    if (!para) continue;
    try { await enviar(para, assunto, html); } catch (erro) { erros.push(String(erro)); }
  }
  if (erros.length === mensagens.length) {
    await servidor.from('encontros').update({ [coluna]: null }).eq('id', id);
    return resposta({ ok: false, erro: erros.join(' | ') }, 502);
  }
  return resposta({ ok: true, enviado: true, erros });
});
