// Manda por e-mail o resultado da Sintonia (Avaliação de Autoconhecimento) logo que a pessoa termina.
// Chamada pela página sintonia/ com o id que registrar_sintonia devolveu. Não precisa de login:
// só envia uma vez por avaliação e só nos primeiros 30 minutos depois de ela ser feita.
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

type Pergunta = { id: string; planeta: number; area: string; pontos: number };

function frase(pontos: number) {
  if (pontos >= 180) return 'Que sintonia! Você se conhece muito bem. Agora é aprofundar e brilhar ainda mais.';
  if (pontos >= 140) return 'Você está em boa sintonia consigo. Tem alguns territórios esperando para ser explorados.';
  if (pontos >= 90) return 'Você já se conhece em várias áreas, e tem um caminho bonito pela frente para se descobrir.';
  return 'Tem muito de você esperando para ser descoberto. E essa é a parte mais bonita da jornada.';
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return resposta({ erro: 'Método não permitido.' }, 405);
  if (!RESEND_API_KEY) return resposta({ ok: false, motivo: 'RESEND_API_KEY não configurada' });

  let id = '';
  try { id = String((await req.json())?.id || ''); } catch { /* corpo inválido */ }
  if (!/^[0-9a-f-]{36}$/i.test(id)) return resposta({ erro: 'Pedido inválido.' }, 400);

  const servidor = createClient(SUPABASE_URL, SERVICE_KEY);
  const { data: a } = await servidor.from('sintonia_avaliacoes').select('*').eq('id', id).single();
  if (!a) return resposta({ erro: 'Avaliação não encontrada.' }, 404);
  if (a.email_enviado_em) return resposta({ ok: true, enviado: false, motivo: 'já enviado' });
  if (Date.now() - new Date(a.criado_em).getTime() > 30 * 60 * 1000) return resposta({ ok: true, enviado: false, motivo: 'fora do prazo' });

  // Marca antes de enviar, para nunca mandar duas vezes
  const { data: marcado } = await servidor.from('sintonia_avaliacoes').update({ email_enviado_em: new Date().toISOString() })
    .eq('id', id).is('email_enviado_em', null).select('id');
  if (!marcado?.length) return resposta({ ok: true, enviado: false, motivo: 'já enviado' });

  // Percentual por área, a partir do mesmo banco de perguntas da página
  const banco = await fetch(`${SITE_URL}/data/sintonia.json`).then((r) => r.json()).catch(() => null);
  const grupos: { areas: string[]; pontos: number; max: number }[] = [];
  const porPlaneta = new Map<number, { areas: string[]; pontos: number; max: number }>();
  for (const q of (banco?.perguntas || []) as Pergunta[]) {
    let g = porPlaneta.get(q.planeta);
    if (!g) { g = { areas: [], pontos: 0, max: 0 }; porPlaneta.set(q.planeta, g); grupos.push(g); }
    g.areas.push(q.area); g.max += q.pontos;
    const r = a.respostas?.[q.id]; // v2 guarda os pontos de cada situação (inclui 75% e 50%); v1 só dizia se estava em sintonia
    g.pontos += typeof r?.pontos === 'number' ? r.pontos : r?.sintonia ? q.pontos : 0;
  }
  const abertas = [...grupos].filter((g) => g.pontos < g.max).sort((x, y) => (y.max - y.pontos) - (x.max - x.pontos)).slice(0, 2)
    .map((g) => g.areas[0]);

  const nome = String(a.nome || '').split(' ')[0] || 'estrela';
  const pontos = a.pontos as number, total = (a.total as number) || 200;
  const pct = Math.round((pontos / total) * 100);
  const cena = pontos >= 180 ? 'pessoa-em-paz' : pontos >= 120 ? 'pessoa-ajustando' : 'pessoa-buscando';
  const imagem = `${SITE_URL}/images/sintonia/${cena}${Math.random() < .5 ? '' : '-2'}.jpg`;
  const linhasAreas = grupos.map((g) => {
    const pct = Math.round((g.pontos / g.max) * 100);
    return `<tr><td style="padding:8px 0 2px;font-size:14px;color:#16304D;font-weight:bold">${escapar([...new Set(g.areas)].join(' · '))}</td>
      <td style="padding:8px 0 2px;font-size:14px;color:#8A6A12;font-weight:bold;text-align:right;white-space:nowrap">${pct}%${pct === 100 ? ' ✨' : ''}</td></tr>
      <tr><td colspan="2" style="padding:0 0 6px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EFE7D6;border-radius:6px"><tr>
        ${pct ? `<td width="${pct}%" style="background:${pct === 100 ? '#F0C75E' : '#9FB4CB'};height:8px;border-radius:6px;font-size:0;line-height:0">&nbsp;</td>` : ''}
        ${pct < 100 ? `<td style="height:8px;font-size:0;line-height:0">&nbsp;</td>` : ''}</tr></table></td></tr>`;
  }).join('');
  const muitoBem = pontos >= 180;
  const convite = muitoBem
    ? `Você já se conhece muito bem${pontos < total ? `, e ainda tem ${100 - pct}% para explorar` : ''}. Venha para a comunidade do Entre Estrelas e compartilhe a sua jornada: quando você ajuda alguém a crescer, cresce junto. Cada pessoa que se conhece melhor ilumina o caminho de quem está ao lado.`
    : pontos < total
    ? `Os seus maiores territórios a explorar agora são <strong>${abertas.map(escapar).join('</strong> e <strong>')}</strong>. É aí que mora a parte de você que ainda pode se revelar. Na comunidade do Entre Estrelas você se conhece um pouco mais a cada passo, e a sua sintonia cresce junto.`
    : 'Você já se reconhece muito bem. Na comunidade do Entre Estrelas você aprofunda esse conhecimento, entende o porquê de cada traço e caminha com quem está na mesma busca.';

  const html = `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#F5F1EA;font-family:Arial,Helvetica,sans-serif;color:#23303D">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F1EA;padding:24px 12px"><tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#FFFDF8;border-radius:16px;overflow:hidden;border:1px solid #E6DFD2">
      <tr><td style="background:#16304D;padding:26px 28px;text-align:center">
        <div style="color:#F0C75E;font:bold 12px Arial,sans-serif;letter-spacing:3px">AVALIAÇÃO DE AUTOCONHECIMENTO</div>
        <div style="color:#FAF7F0;font:bold 34px Georgia,serif;margin:8px 0 2px">Sintonia</div>
        <div style="color:#F0C75E;font:bold 13px Arial,sans-serif;letter-spacing:2px;margin-top:14px">SEU ÍNDICE DE SINTONIA</div>
        <div style="color:#F0C75E;font:bold 56px Georgia,serif;line-height:1.1">${pct}<span style="font-size:30px">%</span></div>
        <div style="color:#FAF7F0;font-size:15px;line-height:1.5;margin-top:8px">${escapar(nome)}, ${escapar(frase(pontos).charAt(0).toLowerCase() + frase(pontos).slice(1))}</div>
        ${pontos < total ? `<div style="color:#F0C75E;font-weight:bold;font-size:15px;margin-top:8px">Faltam ${100 - pct}% para a sintonia plena.</div>` : ''}
      </td></tr>
      <tr><td><img src="${imagem}" width="580" alt="" style="display:block;width:100%;height:auto"></td></tr>
      <tr><td style="padding:24px 28px 8px">
        <div style="font:bold 20px Georgia,serif;color:#16304D;margin-bottom:6px">O seu resultado por área</div>
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${linhasAreas}</table>
      </td></tr>
      <tr><td style="padding:16px 20px 8px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F0C75E;border-radius:14px"><tr><td style="padding:22px;text-align:center;color:#16304D">
          <div style="font:bold 21px Georgia,serif;margin-bottom:8px">${escapar(nome)}, ${muitoBem ? 'que tal compartilhar essa sintonia?' : `vamos conquistar esses ${100 - pct}% juntos?`}</div>
          <div style="font-size:15px;line-height:1.55;margin-bottom:12px">${convite}</div>
          <div style="font-size:14px;line-height:1.7;text-align:left;display:inline-block">
            🌟 Comece pelo seu <strong>Mapa da Vida</strong>, a leitura completa de quem você é<br>
            🎥 Ações, vídeos e vivências ao vivo para se conhecer na prática<br>
            ⭐ Acesso a tudo do Entre Estrelas, com gente caminhando junto<br>
            🎁 Um Mapa da Vida para presentear quem você quiser</div>
          <div style="font-weight:bold;font-size:16px;margin:12px 0 14px">Membro Fundador · valor único de R$ 49,85</div>
          <a href="${SITE_URL}/minha-area.html?comprar=membro-fundador" style="display:inline-block;background:#16304D;color:#F0C75E;text-decoration:none;font-weight:bold;padding:14px 26px;border-radius:999px">⭐ Quero ser Membro Fundador</a>
        </td></tr></table>
      </td></tr>
      <tr><td style="padding:18px 28px 26px;font-size:14px;line-height:1.6;color:#4A5562">
        Daqui a 3 meses, refaça a avaliação em <a href="${SITE_URL}/sintonia/" style="color:#8A6A12;font-weight:bold">entreestrelas.com/sintonia</a> e veja o quanto a sua sintonia cresceu.<br><br>
        Com carinho,<br><strong style="color:#16304D">Equipe Entre Estrelas</strong>
        <p style="margin:20px 0 0;font-size:12px;color:#8A8F98">Você recebeu este e-mail porque fez a Sintonia em ${new Date(a.criado_em).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })} e informou este endereço.</p>
      </td></tr>
    </table></td></tr></table></body></html>`;

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: RESEND_FROM, to: [a.email], subject: `${nome}, o seu Índice de Sintonia: ${pct}% ✨`, html })
  });
  if (!r.ok) {
    await servidor.from('sintonia_avaliacoes').update({ email_enviado_em: null }).eq('id', id);
    return resposta({ ok: false, erro: await r.text() }, 502);
  }
  return resposta({ ok: true, enviado: true });
});
