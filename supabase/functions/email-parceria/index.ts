// E-mail semanal da parceria: cada pessoa da parceria recebe onde está na meta, quem chegou pelo link dela
// e o quadro geral da parceria (meta somada e quanto cada pessoa bateu). Sem valores em reais.
//
// Quem pode chamar:
//   - o agendamento semanal (pg_cron, arquivo 065), com o cabeçalho x-segredo = PARCERIA_SEGREDO → envia para todo mundo
//   - a administração logada no Painel:
//       { previa: true }  → manda todos os e-mails só para o seu próprio endereço, para conferir
//       { enviar: true }  → envia agora para todo mundo
//
// Publicar com "Verify JWT" DESLIGADO: quem pode usar é conferido aqui.
// Segredos (Edge Functions → Secrets): RESEND_API_KEY, RESEND_FROM, SITE_URL (já existem) e PARCERIA_SEGREDO (novo).
import { createClient } from 'npm:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') || '';
const RESEND_FROM = Deno.env.get('RESEND_FROM') || 'Entre Estrelas <contato@entreestrelas.com>';
const SITE_URL = (Deno.env.get('SITE_URL') || 'https://entreestrelas.com').replace(/\/$/, '');
const SEGREDO = Deno.env.get('PARCERIA_SEGREDO') || '';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-segredo',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};
const resposta = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const esc = (t: unknown) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const primeiroNome = (nome: string) => (nome || '').trim().split(/\s+/)[0] || '';
const nomeCurto = (nome: string) => (nome || '').trim().split(/\s+/).slice(0, 2).join(' ');
const dataBR = (d: string | null) => (d ? new Date(d).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'America/Sao_Paulo' }) : '');

// Mesma regra das páginas (js/parceiras.js): 1ª meta igual para todo mundo, depois 2ª = dobro, 3ª = triplo…
function etapa(feitos: number, meta: number) {
  const base = meta || 25;
  const batidas = Math.floor(feitos / base);
  const alvo = (batidas + 1) * base;
  return { base, feitos, batidas, proxima: batidas + 1, alvo, faltam: alvo - feitos, pct: Math.round((feitos / base) * 100) };
}
type Etapa = ReturnType<typeof etapa>;
const numero = (e: Etapa) => (e.batidas ? `${e.feitos} · ${e.pct}%` : `${e.feitos} de ${e.base} · ${e.pct}%`);
const textoEtapa = (e: Etapa) => (e.batidas
  ? `🎉 ${e.batidas === 1 ? '1ª meta batida' : `${e.batidas} metas batidas`} · rumo à ${e.proxima}ª: ${e.feitos} de ${e.alvo} (faltam ${e.faltam})`
  : `Faltam ${e.faltam} para a 1ª meta`);

// Barra feita de tabela (funciona em qualquer programa de e-mail)
function barra(e: Etapa, cor: string, fundo: string, altura = 10) {
  const p = Math.max(0, Math.min(100, Math.round((e.feitos / e.alvo) * 100)));
  const cel = (w: number, c: string) => (w > 0 ? `<td width="${w}%" style="background:${c};height:${altura}px;font-size:0;line-height:0">&nbsp;</td>` : '');
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-radius:4px;overflow:hidden;margin:6px 0"><tr>${cel(p, cor)}${cel(100 - p, fundo)}</tr></table>`;
}

type Pessoa = { nome: string; desde: string; fundador: boolean; fundador_pago: boolean; fundador_desde: string | null };
type Dados = { id: string; nome: string; codigo: string; totais: { meta: number; fundadores_pagos: number; pessoas: number }; indicacoes: Pessoa[] };

function montarEmail(d: Dados, geral: { nome: string; e: Etapa; eu: boolean }[], somado: { feitos: number; meta: number }) {
  const e = etapa(Number(d.totais.fundadores_pagos || 0), Number(d.totais.meta || 25));
  const semanaAtras = Date.now() - 7 * 24 * 3600 * 1000;
  const novos = d.indicacoes.filter((i) => new Date(i.desde).getTime() >= semanaAtras);
  const novosFundadores = d.indicacoes.filter((i) => i.fundador_pago && i.fundador_desde && new Date(i.fundador_desde).getTime() >= semanaAtras);
  const link = `${SITE_URL}/?indicacao=${encodeURIComponent(d.codigo || '')}`;
  const pctGeral = somado.meta ? Math.round((somado.feitos / somado.meta) * 100) : 0;

  const novidades = (novos.length || novosFundadores.length)
    ? `<ul style="margin:6px 0 0;padding-left:18px;font-size:15px;line-height:1.6">
        ${novos.map((i) => `<li><strong>${esc(i.nome)}</strong> chegou pelo seu link (${dataBR(i.desde)})</li>`).join('')}
        ${novosFundadores.map((i) => `<li>⭐ <strong>${esc(i.nome)}</strong> virou Membro Fundador (${dataBR(i.fundador_desde)})</li>`).join('')}
      </ul>`
    : `<p style="margin:6px 0 0;font-size:15px;line-height:1.55">Nesta semana ninguém novo chegou pelo seu link. Que tal compartilhar de novo?<br>
        <a href="${link}" style="color:#16304D;font-weight:bold">${esc(link)}</a></p>`;

  const lista = [...d.indicacoes].sort((a, b) => Number(b.fundador_pago) - Number(a.fundador_pago) || b.desde.localeCompare(a.desde));
  const pessoas = lista.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">
        ${lista.map((i) => `<tr><td style="padding:7px 0;border-bottom:1px solid #EEE7DA">${esc(i.nome)}<br><span style="color:#8A8F98;font-size:12px">chegou em ${dataBR(i.desde)}</span></td>
          <td align="right" style="padding:7px 0;border-bottom:1px solid #EEE7DA;white-space:nowrap">${i.fundador_pago
            ? '<span style="background:#FBF0CF;color:#16304D;border:1px solid #E2CB80;border-radius:99px;padding:3px 9px;font-size:12px;font-weight:bold">★ Membro Fundador</span>'
            : '<span style="color:#8A8F98;font-size:12px">ainda não é Membro Fundador</span>'}</td></tr>`).join('')}
      </table>`
    : '<p style="margin:0;font-size:15px">Ninguém chegou pelo seu link ainda.</p>';

  const quadro = geral.map((g) => `<tr><td style="padding:6px 0 0;font-size:14px${g.eu ? ';font-weight:bold' : ''}">${esc(g.nome)}${g.eu ? ' (você)' : ''}</td>
      <td align="right" style="padding:6px 0 0;font-size:14px;font-weight:bold;color:#16304D;white-space:nowrap">${numero(g.e)}${g.e.batidas ? ' 🎉' : ''}</td></tr>
    <tr><td colspan="2">${barra(g.e, g.e.batidas ? '#C9A227' : '#16304D', '#E6EBF1', 8)}</td></tr>`).join('');

  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#F5F1EA;font-family:Arial,Helvetica,sans-serif;color:#23303D">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F1EA;padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFDF8;border-radius:14px;overflow:hidden;border:1px solid #E6DFD2">
      <tr><td style="background:#16304D;padding:22px 28px;color:#F0C75E;font:bold 18px Georgia,serif">✦ Entre Estrelas · Parceria</td></tr>
      <tr><td style="padding:28px">
        <p style="margin:0 0 16px;font-size:16px">Olá, ${esc(primeiroNome(d.nome))}! Este é o seu resumo da semana na parceria.</p>

        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#16304D;border-radius:12px"><tr><td style="padding:16px 18px;color:#DCE6F2">
          <div style="font-size:13px;font-weight:bold">Sua 1ª meta: ${e.base} Membros Fundadores com pagamento</div>
          <div style="font:bold 24px Arial,sans-serif;color:#F0C75E;margin-top:4px">${numero(e)}</div>
          ${barra(e, '#F0C75E', '#3A5472')}
          <div style="font-size:13px">${textoEtapa(e)}</div>
        </td></tr></table>

        <p style="margin:22px 0 0;font:bold 17px Georgia,serif;color:#16304D">Novidades da semana</p>
        ${novidades}

        <p style="margin:22px 0 6px;font:bold 17px Georgia,serif;color:#16304D">Quem chegou pelo seu link (${lista.length})</p>
        ${pessoas}

        <p style="margin:24px 0 2px;font:bold 17px Georgia,serif;color:#16304D">Como está a parceria</p>
        <p style="margin:0 0 6px;font-size:14px;color:#5A6270">Somando a 1ª meta de todo mundo: <strong style="color:#16304D">${somado.feitos} de ${somado.meta} · ${pctGeral}%</strong></p>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${quadro}</table>

        <p style="margin:26px 0 0"><a href="${SITE_URL}/parceria.html" style="display:inline-block;background:#F0C75E;color:#16304D;text-decoration:none;font-weight:bold;padding:13px 24px;border-radius:999px">Ver minha página da parceria</a></p>
        <p style="margin:22px 0 0;font-size:12px;color:#8A8F98">Você recebe este resumo uma vez por semana porque faz parte da parceria do Entre Estrelas.</p>
      </td></tr>
    </table></td></tr></table></body></html>`;

  const assunto = e.batidas
    ? `Parceria: ${e.feitos} Membros Fundadores · rumo à ${e.proxima}ª meta`
    : `Parceria: ${e.feitos} de ${e.base} na sua 1ª meta`;
  return { assunto, html };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return resposta({ erro: 'Método não permitido.' }, 405);
  if (!RESEND_API_KEY) return resposta({ erro: 'RESEND_API_KEY não configurada.' }, 500);

  let corpo: { previa?: boolean; enviar?: boolean } = {};
  try { corpo = await req.json(); } catch { /* agendamento pode vir sem corpo */ }
  const servidor = createClient(SUPABASE_URL, SERVICE_KEY);

  // Quem está pedindo: o agendamento (segredo) ou a administração logada
  let previaPara = '';
  const segredo = req.headers.get('x-segredo') || '';
  if (!(SEGREDO && segredo === SEGREDO)) {
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
    const { data } = await servidor.auth.getUser(token);
    if (!data?.user) return resposta({ erro: 'Entre no site.' }, 401);
    const { data: eu } = await servidor.from('clientes').select('papel, email').eq('user_id', data.user.id).single();
    if (eu?.papel !== 'admin') return resposta({ erro: 'Só a administração pode enviar este e-mail.' }, 403);
    if (corpo.previa) previaPara = eu.email;
    else if (!corpo.enviar) return resposta({ erro: 'Pedido inválido.' }, 400);
  }

  // Pessoas da parceria (canais ficam de fora: não têm meta)
  const { data: parceiros, error } = await servidor.from('clientes')
    .select('id, nome, email, tipo_parceiro').eq('parceiro', true);
  if (error) return resposta({ erro: error.message }, 500);
  const lista = (parceiros || []).filter((p) => (p.tipo_parceiro || 'parceira') !== 'canal');

  const todos: { email: string; dados: Dados }[] = [];
  for (const p of lista) {
    const { data, error: e } = await servidor.rpc('dados_da_parceira', { p_parceiro: p.id, p_admin: false });
    if (e) return resposta({ erro: e.message }, 500);
    todos.push({ email: p.email, dados: data as Dados });
  }

  const comMeta = todos.filter((t) => t.dados.totais.meta);
  const somado = {
    feitos: comMeta.reduce((s, t) => s + Number(t.dados.totais.fundadores_pagos || 0), 0),
    meta: comMeta.reduce((s, t) => s + Number(t.dados.totais.meta), 0)
  };
  const ordenado = comMeta
    .map((t) => ({ id: t.dados.id, nome: nomeCurto(t.dados.nome), e: etapa(Number(t.dados.totais.fundadores_pagos || 0), Number(t.dados.totais.meta)) }))
    .sort((a, b) => b.e.pct - a.e.pct || b.e.feitos - a.e.feitos);

  const enviados: string[] = [];
  const falhas: string[] = [];
  for (const t of todos) {
    const para = previaPara || t.email;
    if (!para) { falhas.push(`${t.dados.nome}: sem e-mail`); continue; }
    const { assunto, html } = montarEmail(t.dados, ordenado.map((g) => ({ nome: g.nome, e: g.e, eu: g.id === t.dados.id })), somado);
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: RESEND_FROM, to: [para], subject: previaPara ? `[Prévia: ${primeiroNome(t.dados.nome)}] ${assunto}` : assunto, html })
    });
    if (r.ok) enviados.push(primeiroNome(t.dados.nome));
    else falhas.push(`${t.dados.nome}: ${await r.text()}`);
    await new Promise((ok) => setTimeout(ok, 600)); // o Resend aceita poucos envios por segundo
  }
  return resposta({ ok: falhas.length === 0, previa: Boolean(previaPara), enviados, falhas });
});
