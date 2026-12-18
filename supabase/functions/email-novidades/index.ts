// Newsletter do mês: junta num e-mail só as novidades publicadas para os membros (supabase/106).
// Painel → "Enviar as novidades do mês por e-mail".
//   { acao: 'previa', mes: 'AAAA-MM' } ... assunto, e-mail pronto e quantas pessoas recebem (administração)
//   { acao: 'teste',  mes } .............. manda só para quem pediu (administração)
//   { acao: 'enviar', mes, versao } ...... manda para a lista (administração). Cada pessoa recebe uma vez por mês.
//
// O envio é um Broadcast do Resend (a campanha do painel deles), que não gasta o limite diário dos outros e-mails
// do site. A função deixa o grupo "Novidades do mês (site)" com as pessoas certas, confere e só então envia.
// O link "Sair desta lista" é o do próprio Resend. Não tire: sem ele, as pessoas marcam como spam, e isso
// atrapalha também os e-mails de login e de compra.
//
// Quem recebe: membros com plano ativo, menos quem pediu para sair, no site (aceita_novidades desmarcado)
// ou pelo link dos e-mails (contatos "unsubscribed" no Resend). Para Membros Fundadores, receber faz parte
// (supabase/107): a marcação do site não conta, e quem sai pelo link aparece com nome no Painel.
//
// Publicar com "Verify JWT" DESLIGADO: quem pode usar é conferido aqui.
// Variáveis (Supabase → Edge Functions → Secrets), as mesmas das outras funções de e-mail:
//   RESEND_API_KEY, RESEND_FROM, SITE_URL
// e RESEND_LISTA_KEY: uma chave do Resend com acesso completo (Full access), para os contatos e o Broadcast.
// Só não precisa dela se a RESEND_API_KEY já tiver acesso completo.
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
const escapar = (t: unknown) => String(t ?? '').replace(/[&<>"'{]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '{': '&#123;' }[c]!));
const esperar = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const GRUPO = 'Novidades do mês (site)';

type Novidade = { id: string; dia: string; titulo: string; texto: string; link: string; link_texto: string; atualizado_em: string };
type Pessoa = { cliente_id: string; nome: string | null; email: string; escolha: 'fundador' | 'aceitou' | 'sem_resposta' | 'saiu' };

const servidor = createClient(SUPABASE_URL, SERVICE_KEY);

// ---------- O e-mail
const nomeDoMes = (mes: string) => new Date(`${mes}-15T12:00:00Z`).toLocaleDateString('pt-BR', { month: 'long', timeZone: 'UTC' });
const diaPorExtenso = (dia: string) => new Date(`${dia}T12:00:00Z`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const enderecoDe = (link: string) => (/^https:\/\//.test(link) ? link : `${SITE_URL}/${link}`);
const primeiroNome = (nome: string | null) => String(nome || '').replace(/[<>&"{}|]/g, '').trim().split(/\s+/)[0] || '';
const SEM_NOME = 'que bom ter você aqui'; // "Olá, que bom ter você aqui!"

// nome e linkSair entram como estão: no envio são os campos que o Resend preenche para cada pessoa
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
      <tr><td style="padding:24px 28px 2px;font-size:15px;line-height:1.6;color:#23303D">Olá, ${nome}! Veja o que chegou e o que melhorou na nossa comunidade.</td></tr>
      ${blocos}
      <tr><td style="padding:18px 28px 6px;text-align:center"><a href="${SITE_URL}/novidades.html" style="display:inline-block;background:#16304D;color:#F0C75E;text-decoration:none;font-weight:bold;padding:13px 26px;border-radius:999px">Ver todas as novidades</a></td></tr>
      <tr><td style="padding:18px 28px 26px;font-size:15px;line-height:1.6;color:#23303D">Com carinho,<br><strong style="color:#16304D">Equipe Entre Estrelas</strong>
        <p style="margin:22px 0 0;font-size:12px;line-height:1.6;color:#5F6672">Você recebe este e-mail porque faz parte da comunidade Entre Estrelas.<br>
        <a href="${linkSair}" style="color:#5F6672">Sair desta lista</a></p>
      </td></tr>
    </table></td></tr></table></body></html>`;
}

// ---------- Resend
async function resend(metodo: string, caminho: string, corpo?: unknown, chave = RESEND_LISTA_KEY) {
  for (let tentativa = 0; ; tentativa++) {
    const r = await fetch(`https://api.resend.com/${caminho}`, {
      method: metodo, headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
      ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) })
    });
    const dados = await r.json().catch(() => ({}));
    // 429 pode ser pressa (vale tentar de novo) ou limite do plano (não adianta)
    if (r.status === 429 && !/quota/.test(dados?.name || '') && tentativa < 5) { await esperar(1100); continue; }
    if (!r.ok) console.error('Resend:', metodo, caminho.split(/[/?]/)[0], r.status, dados?.name, dados?.message);
    return { ok: r.ok, status: r.status, dados };
  }
}
async function listarNoResend(caminho: string): Promise<any[] | null> {
  const tudo: any[] = [];
  for (;;) {
    const depois = tudo.length ? `&after=${tudo[tudo.length - 1].id}` : '';
    const { ok, dados } = await resend('GET', `${caminho}?limit=100${depois}`);
    if (!ok || !Array.isArray(dados?.data)) return null;
    tudo.push(...dados.data);
    if (!dados.has_more || !dados.data.length) return tudo;
    await esperar(150);
  }
}
const limpo = (email: unknown) => String(email || '').trim().toLowerCase();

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
async function montarLista(mes: string) {
  // contatos null = não deu para conferir quem saiu pelo Resend (e então nada é enviado)
  const [todos, recebidos, contatos] = await Promise.all([membros(), jaReceberam(mes), listarNoResend('contacts')]);
  // Tudo por e-mail: se duas pessoas usam o mesmo, vai uma mensagem só, e basta uma ter saído
  const fora = new Set((contatos || []).filter((c) => c.unsubscribed).map((c) => limpo(c.email)));
  // Fundadores que saíram pelo link do e-mail: a administração conversa com cada um
  const fundadores_sairam = todos.filter((p) => p.escolha === 'fundador' && fora.has(p.email)).map((p) => ({ nome: p.nome || '', email: p.email }));
  todos.filter((p) => p.escolha === 'saiu').forEach((p) => fora.add(p.email));
  const feitos = new Set(todos.filter((p) => recebidos.has(p.cliente_id)).map((p) => p.email));
  const vao = new Map<string, Pessoa>();
  for (const p of todos) if (!fora.has(p.email) && !feitos.has(p.email) && !vao.has(p.email)) vao.set(p.email, p);
  return {
    contatos,
    fundadores_sairam,
    sairam: todos.filter((p) => fora.has(p.email)).length,
    ja_receberam: todos.filter((p) => !fora.has(p.email) && feitos.has(p.email)).length,
    vao: [...vao.values()]
  };
}

// ---------- Envio
// Deixa o grupo do Resend só com quem vai receber. Pode ser repetida: continua de onde parou.
async function prepararGrupo(vao: Pessoa[], contatos: any[]) {
  const inicio = Date.now();
  const grupos = await listarNoResend('segments');
  if (!grupos) throw new Error('Não consegui ler os grupos do Resend. Nada foi enviado.');
  let grupo = grupos.find((g) => g.name === GRUPO)?.id;
  if (!grupo) {
    const r = await resend('POST', 'segments', { name: GRUPO });
    if (!r.ok) throw new Error('O Resend não deixou criar o grupo da newsletter. O plano gratuito aceita só 3 grupos (Segments): apague um que não usa e tente de novo. Nada foi enviado.');
    grupo = r.dados.id;
  }
  const envios = await listarNoResend('broadcasts');
  if (!envios) throw new Error('Não consegui ler os envios do Resend. Nada foi enviado.');
  if (envios.some((b) => (b.segment_id || b.audience_id) === grupo && ['queued', 'scheduled'].includes(b.status))) {
    throw new Error('O envio anterior ainda está saindo pelo Resend. Espere alguns minutos e tente de novo.');
  }
  const noGrupo = await listarNoResend(`segments/${grupo}/contacts`);
  if (!noGrupo) throw new Error('Não consegui ler as pessoas do grupo no Resend. Nada foi enviado.');

  const querem = new Set(vao.map((p) => p.email));
  const estao = new Set(noGrupo.map((c) => limpo(c.email)));
  const conhecidos = new Map(contatos.map((c) => [limpo(c.email), c]));
  const recusados: string[] = [];
  const passo = async () => {
    if (Date.now() - inicio > 90_000) throw new Error('A lista é grande e ainda está sendo preparada no Resend. Nada foi enviado: clique em Enviar de novo para continuar.');
    await esperar(130); // o Resend aceita até 10 pedidos por segundo
  };
  for (const c of noGrupo) {
    if (querem.has(limpo(c.email))) continue;
    const r = await resend('DELETE', `contacts/${c.id}/segments/${grupo}`);
    if (!r.ok) throw new Error('Não consegui tirar do grupo do Resend quem não deve receber. Nada foi enviado.');
    await passo();
  }
  for (const p of vao) {
    const nome = primeiroNome(p.nome), contato = conhecidos.get(p.email);
    if (contato && nome && !contato.first_name) { await resend('PATCH', `contacts/${contato.id}`, { first_name: nome }); await passo(); }
    if (estao.has(p.email)) continue;
    const r = contato
      ? await resend('POST', `contacts/${contato.id}/segments/${grupo}`)
      : await resend('POST', 'contacts', { email: p.email, ...(nome ? { first_name: nome } : {}), segments: [{ id: grupo }] });
    if (!r.ok) {
      // E-mail escrito errado no cadastro não pode travar o envio dos outros
      if (!contato && [400, 422].includes(r.status) && recusados.length < 5) recusados.push(p.email);
      else throw new Error('O Resend não aceitou os contatos (veja os Logs da função). Nada foi enviado.');
    }
    await passo();
  }

  // Confere: o grupo tem que ter exatamente quem deve receber
  const certos = new Set([...querem].filter((e) => !recusados.includes(e)));
  for (let vez = 0; vez < 5; vez++) {
    const agora = new Set(((await listarNoResend(`segments/${grupo}/contacts`)) || []).map((c) => limpo(c.email)));
    if (agora.size === certos.size && [...certos].every((e) => agora.has(e))) return { grupo, recusados };
    await esperar(1500);
  }
  throw new Error('O grupo no Resend não ficou igual à lista do site. Nada foi enviado: espere um minuto e tente de novo.');
}

async function enviar(mes: string, assunto: string, novidades: Novidade[], lista: Pessoa[], contatos: any[]) {
  const { grupo, recusados } = await prepararGrupo(lista, contatos);
  const vao = lista.filter((p) => !recusados.includes(p.email));
  if (!vao.length) throw new Error('O Resend não aceitou nenhum dos e-mails. Nada foi enviado.');
  const rascunho = await resend('POST', 'broadcasts', {
    segment_id: grupo, from: RESEND_FROM, subject: assunto, name: `Novidades ${mes} (site)`,
    html: montarEmail(mes, novidades, `{{{contact.first_name|${SEM_NOME}}}}`, '{{{RESEND_UNSUBSCRIBE_URL}}}')
  });
  if (!rascunho.ok || !rascunho.dados.id) throw new Error('O Resend não aceitou criar o envio (veja os Logs da função). Nada foi enviado.');
  const envio = `broadcasts/${rascunho.dados.id}`;

  // Marca antes de enviar: com dois cliques ao mesmo tempo, só um consegue marcar todo mundo e enviar
  const marcados: string[] = [];
  const desistir = async (motivo: string) => {
    for (let i = 0; i < marcados.length; i += 100) {
      const { error } = await servidor.from('novidades_envios').delete().eq('mes', `${mes}-01`).in('cliente_id', marcados.slice(i, i + 100));
      if (error) console.error('Não desmarcou quem não recebeu:', error);
    }
    await resend('DELETE', envio).catch(() => null);
    return new Error(motivo);
  };
  for (let i = 0; i < vao.length; i += 100) {
    const lote = vao.slice(i, i + 100);
    const { data, error } = await servidor.from('novidades_envios')
      .upsert(lote.map((p) => ({ mes: `${mes}-01`, cliente_id: p.cliente_id })), { onConflict: 'mes,cliente_id', ignoreDuplicates: true }).select('cliente_id');
    if (error) { console.error(error); throw await desistir('O banco não respondeu. Nada foi enviado.'); }
    marcados.push(...data.map((x: { cliente_id: string }) => x.cliente_id));
    if (marcados.length !== i + lote.length) throw await desistir('Esta newsletter já está sendo enviada em outra janela. Abra a prévia de novo para conferir.');
  }

  const saida = await resend('POST', `${envio}/send`, {}).catch((erro) => { console.error(erro); return null; });
  if (!saida?.ok) {
    // Sem um "sim" claro, pergunta ao Resend se o envio saiu, para não mandar duas vezes nem deixar ninguém sem
    await esperar(1500);
    const agora = await resend('GET', envio).catch(() => null);
    if (agora?.ok && agora.dados.status === 'draft') throw await desistir('O Resend não aceitou o envio (veja os Logs da função). Nada foi enviado.');
    if (!agora?.ok) throw new Error(`Não consegui confirmar se o e-mail saiu. Antes de tentar de novo, veja no Resend, em Broadcasts, o envio "Novidades ${mes} (site)".`);
  }
  return { enviados: vao.length, recusados };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return resposta({ erro: 'Método não permitido.' }, 405);

  try {
    let corpo: { acao?: string; mes?: string; versao?: string };
    try { corpo = (await req.json()) || {}; } catch { return resposta({ erro: 'Pedido inválido.' }, 400); }
    const { acao, mes = '' } = corpo;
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
      const { data: eu } = await servidor.from('clientes').select('nome, email').eq('user_id', user?.id || '').single();
      if (!eu?.email) return resposta({ erro: 'Não encontrei o seu e-mail no cadastro.' }, 400);
      const r = await resend('POST', 'emails', {
        from: RESEND_FROM, to: [eu.email], subject: `[Teste] ${assunto}`,
        html: montarEmail(mes, novidades, escapar(primeiroNome(eu.nome) || SEM_NOME), `${SITE_URL}/minha-area.html`)
      }, RESEND_API_KEY);
      if (!r.ok) return resposta({ erro: 'O Resend não aceitou o teste. Veja os Logs da função no Supabase.' }, 502);
      return resposta({ ok: true, para: eu.email });
    }

    const lista = await montarLista(mes);
    if (acao === 'previa') {
      return resposta({
        ok: true, assunto, versao, html: montarEmail(mes, novidades, 'Maria', '#'),
        vao_receber: lista.vao.length, fundadores: lista.vao.filter((p) => p.escolha === 'fundador').length, fundadores_sairam: lista.fundadores_sairam,
        aceitaram: lista.vao.filter((p) => p.escolha === 'aceitou').length,
        sem_resposta: lista.vao.filter((p) => p.escolha === 'sem_resposta').length,
        sairam: lista.sairam, ja_receberam: lista.ja_receberam, lista_resend: lista.contatos !== null
      });
    }
    if (!lista.contatos) return resposta({ erro: 'Não consegui conferir no Resend quem saiu da lista, então nada foi enviado.' }, 409);
    if (corpo.versao !== versao) return resposta({ erro: 'As novidades mudaram depois da prévia. Abra a prévia de novo antes de enviar.' }, 409);
    if (!lista.vao.length) return resposta({ erro: 'Não falta ninguém: quem está na lista já recebeu este mês.' }, 409);
    return resposta({ ok: true, ...(await enviar(mes, assunto, novidades, lista.vao, lista.contatos)) });
  } catch (erro) {
    console.error(erro);
    return resposta({ erro: (erro as Error).message || 'Algo deu errado.' }, 500);
  }
});
