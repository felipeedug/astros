// Newsletter do mês: junta num e-mail só as novidades publicadas para os membros (supabase/106).
// Painel → "Enviar as novidades do mês por e-mail".
//   { acao: 'previa', mes: 'AAAA-MM' } ... assunto, e-mail pronto e quantas pessoas recebem (administração)
//   { acao: 'teste',  mes } .............. manda só para quem pediu (administração)
//   { acao: 'enviar', mes, versao } ...... manda para a lista (administração). Cada pessoa recebe uma vez por mês.
//   { acao: 'sair', c, t } ............... página novidades-sair.html: a pessoa sai da lista, sem login
//   POST ?c=…&t=… ........................ "Cancelar inscrição" do próprio Gmail ou Outlook
//
// Quem recebe: membros com plano ativo, menos quem pediu para sair, aqui (aceita_novidades desmarcado)
// ou nos envios antigos feitos direto pelo Resend (contatos "unsubscribed").
//
// Publicar com "Verify JWT" DESLIGADO: quem pode usar cada opção é conferido aqui.
// Variáveis (Supabase → Edge Functions → Secrets), as mesmas das outras funções de e-mail:
//   RESEND_API_KEY, RESEND_FROM, SITE_URL
// Só se a RESEND_API_KEY for apenas de envio: RESEND_LISTA_KEY, uma chave do Resend com acesso completo,
// usada para conferir quem saiu da lista por lá.
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') || '';
const RESEND_LISTA_KEY = Deno.env.get('RESEND_LISTA_KEY') || RESEND_API_KEY;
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
const esperar = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const ehId = (v: unknown) => /^[0-9a-f-]{36}$/i.test(String(v || ''));

type Novidade = { id: string; dia: string; titulo: string; texto: string; link: string; link_texto: string; atualizado_em: string };
type Pessoa = { cliente_id: string; nome: string | null; email: string; escolha: 'aceitou' | 'sem_resposta' | 'saiu' };

const servidor = createClient(SUPABASE_URL, SERVICE_KEY);

// ---------- Link de sair: uma assinatura que só esta função sabe fazer, para ninguém tirar outra pessoa da lista
async function assinatura(id: string) {
  const chave = await crypto.subtle.importKey('raw', new TextEncoder().encode(SERVICE_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = new Uint8Array(await crypto.subtle.sign('HMAC', chave, new TextEncoder().encode(`sair-novidades:${id}`)));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function iguais(a: string, b: string) {
  if (a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i++) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
}
async function sair(c: unknown, t: unknown) {
  const id = String(c || '').toLowerCase();
  if (!ehId(id) || !iguais(String(t || ''), await assinatura(id))) return resposta({ erro: 'Link inválido.' }, 400);
  const { error } = await servidor.from('clientes')
    .update({ aceita_novidades: false, aceita_novidades_em: new Date().toISOString() }).eq('id', id);
  if (error) { console.error(error); return resposta({ erro: 'Não foi possível sair agora.' }, 500); }
  return resposta({ ok: true });
}

// ---------- O e-mail
const nomeDoMes = (mes: string) => new Date(`${mes}-15T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'long', timeZone: 'UTC' });
const diaPorExtenso = (dia: string) => new Date(`${dia}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const enderecoDe = (link: string) => (/^https:\/\//.test(link) ? link : `${SITE_URL}/${link}`);
const primeiroNome = (nome: string | null) => String(nome || '').trim().split(/\s+/)[0] || '';

function montarEmail(mes: string, novidades: Novidade[], nome: string, linkSair: string) {
  const blocos = novidades.map((n) => `<tr><td style="padding:18px 28px 4px">
      <div style="font-size:12px;font-weight:bold;color:#8A6A12">★ ${escapar(diaPorExtenso(n.dia))}</div>
      <div style="font:bold 20px Georgia,serif;color:#16304D;margin:4px 0 8px">${escapar(n.titulo)}</div>
      ${n.texto.trim().split(/\n\s*\n/).filter(Boolean).map((p) => `<p style="margin:0 0 10px;font-size:15px;line-height:1.6;color:#23303D">${escapar(p.trim()).replace(/\n/g, '<br>')}</p>`).join('')}
      ${n.link ? `<p style="margin:0 0 10px;font-size:15px"><a href="${escapar(enderecoDe(n.link))}" style="color:#8A6A12;font-weight:bold">${escapar(n.link_texto || 'Ver a página')} →</a></p>` : ''}
    </td></tr>`).join('<tr><td style="padding:6px 28px"><div style="border-top:1px solid #E6DFD2;font-size:0;line-height:0">&nbsp;</div></td></tr>');
  return `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#F5F1EA;font-family:Arial,Helvetica,sans-serif;color:#23303D">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F1EA;padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#FFFDF8;border-radius:16px;overflow:hidden;border:1px solid #E6DFD2">
      <tr><td style="background:#16304D;padding:26px 28px;text-align:center">
        <div style="color:#F0C75E;font:bold 12px Arial,sans-serif;letter-spacing:3px">ENTRE ESTRELAS</div>
        <div style="color:#FAF7F0;font:bold 28px Georgia,serif;margin-top:8px">As novidades de ${escapar(nomeDoMes(mes))}</div>
      </td></tr>
      <tr><td style="padding:24px 28px 2px;font-size:15px;line-height:1.6;color:#23303D">${nome ? `Olá, ${escapar(nome)}!` : 'Olá!'} Veja o que chegou e o que melhorou na nossa comunidade.</td></tr>
      ${blocos}
      <tr><td style="padding:18px 28px 6px;text-align:center"><a href="${SITE_URL}/novidades.html" style="display:inline-block;background:#16304D;color:#F0C75E;text-decoration:none;font-weight:bold;padding:13px 26px;border-radius:999px">Ver todas as novidades</a></td></tr>
      <tr><td style="padding:18px 28px 26px;font-size:15px;line-height:1.6;color:#23303D">Com carinho,<br><strong style="color:#16304D">Equipe Entre Estrelas</strong>
        <p style="margin:22px 0 0;font-size:12px;line-height:1.6;color:#5F6672">Você recebe este e-mail porque faz parte da comunidade Entre Estrelas.<br>
        <a href="${escapar(linkSair)}" style="color:#5F6672">Não quero mais receber estes e-mails</a></p>
      </td></tr>
    </table></td></tr></table></body></html>`;
}

async function mensagemPara(mes: string, assunto: string, novidades: Novidade[], p: { cliente_id: string; nome: string | null; email: string }) {
  const parametros = `c=${p.cliente_id}&t=${await assinatura(p.cliente_id)}`;
  return {
    from: RESEND_FROM, to: [p.email], subject: assunto,
    html: montarEmail(mes, novidades, primeiroNome(p.nome), `${SITE_URL}/novidades-sair.html?${parametros}`),
    headers: {
      'List-Unsubscribe': `<${SUPABASE_URL}/functions/v1/email-novidades?${parametros}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click'
    }
  };
}
const resend = (caminho: string, corpo: unknown) => fetch(`https://api.resend.com/${caminho}`, {
  method: 'POST', headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo)
});

// ---------- Quem recebe
async function membros() {
  const todos: Pessoa[] = [];
  for (let de = 0; ; de += 500) {
    const { data, error } = await servidor.rpc('novidades_destinatarios').range(de, de + 499);
    if (error) throw new Error(`Não foi possível montar a lista (o SQL 106 já foi rodado?): ${error.message}`);
    todos.push(...(data as Pessoa[]));
    if (data.length < 500) return todos;
  }
}
async function jaReceberam(mes: string) {
  const ids = new Set<string>();
  for (let de = 0; ; de += 500) {
    const { data, error } = await servidor.from('novidades_envios').select('cliente_id').eq('mes', `${mes}-01`).order('cliente_id').range(de, de + 499);
    if (error) throw new Error(error.message);
    data.forEach((l: { cliente_id: string }) => ids.add(l.cliente_id));
    if (data.length < 500) return ids;
  }
}
// E-mails que saíram da lista pelo próprio Resend. null = não deu para conferir (e então nada é enviado)
async function sairamNoResend(): Promise<Set<string> | null> {
  const emails = new Set<string>();
  let depois = '', tentativas = 0;
  for (;;) {
    const r = await fetch(`https://api.resend.com/contacts?limit=100${depois ? `&after=${depois}` : ''}`, { headers: { Authorization: `Bearer ${RESEND_LISTA_KEY}` } });
    if (r.status === 429 && tentativas++ < 5) { await esperar(1100); continue; }
    if (!r.ok) { console.error('Contatos do Resend:', r.status, await r.text()); return null; }
    const corpo = await r.json();
    if (!Array.isArray(corpo?.data)) return null;
    for (const c of corpo.data) if (c.unsubscribed) emails.add(String(c.email).trim().toLowerCase());
    if (!corpo.has_more || !corpo.data.length) return emails;
    depois = corpo.data[corpo.data.length - 1].id;
    await esperar(250);
  }
}
async function montarLista(mes: string) {
  const [todos, recebidos, fora] = await Promise.all([membros(), jaReceberam(mes), sairamNoResend()]);
  const saiu = (p: Pessoa) => p.escolha === 'saiu' || Boolean(fora?.has(p.email));
  return {
    conferida: fora !== null,
    sairam: todos.filter(saiu).length,
    ja_receberam: todos.filter((p) => !saiu(p) && recebidos.has(p.cliente_id)).length,
    vao: todos.filter((p) => !saiu(p) && !recebidos.has(p.cliente_id))
  };
}

// ---------- Envio, em grupos de até 100
async function enviar(mes: string, assunto: string, novidades: Novidade[], vao: Pessoa[]) {
  let enviados = 0;
  const inicio = Date.now();
  for (let i = 0; i < vao.length; i += 100) {
    if (Date.now() - inicio > 100_000) return { enviados, motivo: 'o tempo da função acabou' };
    const lote = vao.slice(i, i + 100);
    // Marca antes de enviar: com dois cliques ao mesmo tempo, cada pessoa continua recebendo uma vez só
    const { data: marcados, error } = await servidor.from('novidades_envios')
      .upsert(lote.map((p) => ({ mes: `${mes}-01`, cliente_id: p.cliente_id })), { onConflict: 'mes,cliente_id', ignoreDuplicates: true }).select('cliente_id');
    if (error) { console.error(error); return { enviados, motivo: 'o banco não respondeu' }; }
    const meus = new Set((marcados || []).map((x: { cliente_id: string }) => x.cliente_id));
    const para = lote.filter((p) => meus.has(p.cliente_id));
    if (!para.length) continue;
    const mensagens = await Promise.all(para.map((p) => mensagemPara(mes, assunto, novidades, p)));
    let r: Response;
    try { r = await resend('emails/batch', mensagens); }
    catch (erro) {
      // Sem resposta, o grupo pode ter saído: fica marcado, para não mandar duas vezes
      console.error(erro);
      return { enviados, motivo: 'a conexão com o Resend caiu; confira no Resend se o último grupo saiu' };
    }
    if (!r.ok) {
      console.error('Resend:', r.status, await r.text());
      const { error: e2 } = await servidor.from('novidades_envios').delete().eq('mes', `${mes}-01`).in('cliente_id', [...meus]);
      if (e2) console.error('Não desmarcou o grupo que falhou:', e2);
      return { enviados, motivo: r.status === 429 ? 'o limite de envios do Resend foi atingido' : 'o Resend não aceitou o envio (veja os Logs da função)' };
    }
    enviados += para.length;
    if (i + 100 < vao.length) await esperar(600);
  }
  return { enviados, motivo: '' };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return resposta({ erro: 'Método não permitido.' }, 405);

  try {
    const url = new URL(req.url);
    if (url.searchParams.has('c')) return await sair(url.searchParams.get('c'), url.searchParams.get('t'));

    let corpo: { acao?: string; mes?: string; versao?: string; c?: string; t?: string };
    try { corpo = (await req.json()) || {}; } catch { return resposta({ erro: 'Pedido inválido.' }, 400); }
    const { acao, mes = '' } = corpo;
    if (acao === 'sair') return await sair(corpo.c, corpo.t);
    if (!['previa', 'teste', 'enviar'].includes(acao || '') || !/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return resposta({ erro: 'Pedido inválido.' }, 400);

    // Daqui para baixo, só a administração
    const comoQuemChamou = createClient(SUPABASE_URL, Deno.env.get('SUPABASE_ANON_KEY')!, {
      global: { headers: { Authorization: req.headers.get('Authorization') || '' } }
    });
    const { data: admin } = await comoQuemChamou.rpc('sou_admin');
    if (admin !== true) return resposta({ erro: 'Só a administração pode enviar as novidades.' }, 403);
    if (!RESEND_API_KEY) return resposta({ erro: 'A chave RESEND_API_KEY não está configurada no Supabase.' }, 500);

    const [ano, m] = mes.split('-').map(Number);
    const proximo = m === 12 ? `${ano + 1}-01-01` : `${ano}-${String(m + 1).padStart(2, '0')}-01`;
    const { data, error } = await servidor.from('novidades').select('id, dia, titulo, texto, link, link_texto, atualizado_em')
      .eq('publico', 'membros').eq('situacao', 'publicada').gte('dia', `${mes}-01`).lt('dia', proximo)
      .order('dia', { ascending: false }).order('criado_em');
    if (error) throw new Error(`Não foi possível ler as novidades (o SQL 106 já foi rodado?): ${error.message}`);
    const novidades = data as Novidade[];
    if (!novidades.length) return resposta({ erro: 'Não há novidades publicadas para os membros nesse mês.' }, 400);
    const assunto = `As novidades de ${nomeDoMes(mes)} no Entre Estrelas ✨`;
    // Se algo mudar entre a prévia e o envio, é preciso ver a prévia de novo
    const versao = novidades.map((n) => `${n.id}@${n.atualizado_em}`).join('|');

    if (acao === 'teste') {
      const { data: { user } } = await comoQuemChamou.auth.getUser((req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, ''));
      const { data: eu } = await servidor.from('clientes').select('id, nome, email').eq('user_id', user?.id || '').single();
      if (!eu?.email) return resposta({ erro: 'Não encontrei o seu e-mail no cadastro.' }, 400);
      const r = await resend('emails', await mensagemPara(mes, `[Teste] ${assunto}`, novidades, { cliente_id: eu.id, nome: eu.nome, email: eu.email }));
      if (!r.ok) { console.error(await r.text()); return resposta({ erro: 'O Resend não aceitou o teste. Veja os Logs da função no Supabase.' }, 502); }
      return resposta({ ok: true, para: eu.email });
    }

    const lista = await montarLista(mes);
    if (acao === 'previa') {
      return resposta({
        ok: true, assunto, versao, html: montarEmail(mes, novidades, 'Maria', `${SITE_URL}/novidades-sair.html`),
        vao_receber: lista.vao.length, aceitaram: lista.vao.filter((p) => p.escolha === 'aceitou').length,
        sem_resposta: lista.vao.filter((p) => p.escolha === 'sem_resposta').length,
        sairam: lista.sairam, ja_receberam: lista.ja_receberam, lista_resend: lista.conferida
      });
    }
    if (!lista.conferida) return resposta({ erro: 'Não consegui conferir no Resend quem saiu da lista, então nada foi enviado.' }, 409);
    if (corpo.versao !== versao) return resposta({ erro: 'As novidades mudaram depois da prévia. Abra a prévia de novo antes de enviar.' }, 409);
    return resposta({ ok: true, ...(await enviar(mes, assunto, novidades, lista.vao)) });
  } catch (erro) {
    console.error(erro);
    return resposta({ erro: (erro as Error).message || 'Algo deu errado.' }, 500);
  }
});
