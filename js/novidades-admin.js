// Painel (admin.html): "Enviar as novidades do mês por e-mail" (supabase/106 e função email-novidades).
// Primeiro a prévia; só depois dela o botão de enviar aparece.
import { supabase, escapar, listarNovidades, mesAno, hojeISO, faltaSQL } from './novidades.js?v=20261218-novidades';

const cartao = document.querySelector('#cartao-novidades-admin');
const $ = (s) => cartao.querySelector(s);
const avisar = (texto, tipo = 'info') => { $('#nv-aviso').textContent = texto; $('#nv-aviso').className = `aviso aviso-${tipo}`; };
const pessoas = (n) => `${n} ${n === 1 ? 'pessoa' : 'pessoas'}`;
let previa = null;

async function chamar(acao, mes, extra = {}) {
  const { data, error } = await supabase.functions.invoke('email-novidades', { body: { acao, mes, ...extra } });
  if (error) {
    const corpo = await error.context?.json?.().catch(() => null);
    throw new Error(corpo?.erro || 'A função email-novidades não respondeu. Confira se ela já foi criada no Supabase (Edge Functions) com "Verify JWT" desligado.');
  }
  return data;
}

function limparPrevia() { previa = null; $('#nv-previa').innerHTML = ''; avisar(''); }

function mostrarPrevia(p) {
  const vao = p.vao_receber;
  $('#nv-previa').innerHTML = `<p style="margin:1rem 0 .4rem"><strong>Assunto:</strong> ${escapar(p.assunto)}</p>
    <iframe title="Prévia do e-mail" sandbox style="width:100%;height:560px;border:1px solid var(--linha);border-radius:12px;background:#F5F1EA"></iframe>
    <ul class="suave" style="font-size:.9rem;margin:.8rem 0">
      <li><strong>${pessoas(vao)}</strong> ${vao === 1 ? 'vai' : 'vão'} receber: ${p.fundadores ? `${p.fundadores} ${p.fundadores === 1 ? 'Membro Fundador' : 'Membros Fundadores'}, ` : ''}${p.aceitaram} ${p.aceitaram === 1 ? 'marcou' : 'marcaram'} "Quero receber novidades" e ${p.sem_resposta} nunca ${p.sem_resposta === 1 ? 'respondeu' : 'responderam'}.</li>
      <li>${pessoas(p.sairam)} ${p.sairam === 1 ? 'pediu para sair da lista e não recebe' : 'pediram para sair da lista e não recebem'}.</li>
      ${p.ja_receberam ? `<li>${pessoas(p.ja_receberam)} já ${p.ja_receberam === 1 ? 'recebeu este mês e não recebe' : 'receberam este mês e não recebem'} de novo.</li>` : ''}
    </ul>
    ${p.fundadores_sairam?.length ? `<div class="aviso aviso-info"><strong>Membros Fundadores que saíram pelo link do e-mail</strong> (vale conversar com cada um):
      <ul style="margin:.4rem 0 0">${p.fundadores_sairam.map((f) => `<li>${escapar(f.nome || 'Sem nome')} · ${escapar(f.email)}</li>`).join('')}</ul></div>` : ''}
    ${p.lista_resend ? '' : '<p class="aviso aviso-erro">O envio está travado: a chave do Resend que está no Supabase não deixa ver os contatos nem quem saiu da lista. No Resend, crie uma chave com acesso completo (Full access) e guarde no Supabase, em Edge Functions → Secrets, com o nome RESEND_LISTA_KEY.</p>'}
    ${p.mes === hojeISO().slice(0, 7) ? '<p class="aviso aviso-info">Este mês ainda não terminou. Quem receber agora não recebe as novidades que forem publicadas depois.</p>' : ''}
    <div style="display:flex;flex-wrap:wrap;gap:.6rem;margin-top:1rem">
      <button type="button" class="botao botao-leve" id="nv-teste">Mandar um teste só para mim</button>
      <button type="button" class="botao botao-dourado" id="nv-enviar"${vao && p.lista_resend ? '' : ' disabled style="cursor:not-allowed"'}>Enviar para ${pessoas(vao)}</button>
    </div>`;
  $('#nv-previa iframe').srcdoc = p.html;
}

async function fazer(botao, texto, tarefa) {
  const antes = botao.textContent;
  botao.disabled = true;
  botao.textContent = texto;
  try { await tarefa(); } catch (erro) { avisar(erro.message, 'erro'); }
  finally { if (botao.isConnected) { botao.disabled = false; botao.textContent = antes; } }
}

async function iniciar() {
  if (!cartao) return;
  const { data: admin } = await supabase.rpc('sou_admin');
  if (admin !== true) return;
  cartao.hidden = false;
  let publicadas;
  try { publicadas = await listarNovidades({ publico: 'membros', situacao: 'publicada' }); }
  catch (erro) { avisar(faltaSQL(erro) ? 'Falta um passo no banco: rode o arquivo supabase/106_novidades.sql no SQL Editor do Supabase.' : erro.message, 'erro'); return; }
  const meses = new Map();
  publicadas.forEach((n) => meses.set(n.dia.slice(0, 7), (meses.get(n.dia.slice(0, 7)) || 0) + 1));
  if (!meses.size) { avisar('Ainda não há novidades publicadas para os membros. Escreva e publique em Vídeos e textos → ✨ Novidades.'); return; }
  $('#nv-mes').innerHTML = [...meses].map(([m, n]) => `<option value="${m}">${escapar(mesAno(m))} (${n} ${n === 1 ? 'novidade' : 'novidades'})</option>`).join('');
  $('#nv-form').hidden = false;
  $('#nv-mes').addEventListener('change', limparPrevia);

  $('#nv-ver').addEventListener('click', (e) => fazer(e.target, 'Preparando a prévia…', async () => {
    limparPrevia();
    const mes = $('#nv-mes').value;
    const p = await chamar('previa', mes);
    if ($('#nv-mes').value !== mes) return; // trocou o mês enquanto carregava
    previa = { ...p, mes };
    mostrarPrevia(previa);
  }));
  $('#nv-previa').addEventListener('click', (e) => {
    if (!previa) return;
    const { mes, vao_receber: quantas, versao } = previa;
    if (e.target.id === 'nv-teste') {
      fazer(e.target, 'Enviando…', async () => { const r = await chamar('teste', mes); avisar(`✓ Teste enviado para ${r.para}.`, 'ok'); });
    }
    if (e.target.id === 'nv-enviar') {
      if (!confirm(`Enviar as novidades de ${mesAno(mes)} por e-mail para ${pessoas(quantas)}? Não dá para desfazer.`)) return;
      fazer(e.target, 'Preparando a lista e enviando… (até 2 minutos)', async () => {
        const r = await chamar('enviar', mes, { versao });
        previa = null;
        $('#nv-previa').innerHTML = '';
        const fora = r.recusados?.length ? ` O Resend não aceitou ${r.recusados.length === 1 ? 'este e-mail' : 'estes e-mails'}, confira o cadastro: ${r.recusados.join(', ')}.` : '';
        avisar(`✓ Pronto: o e-mail está saindo para ${pessoas(r.enviados)}. Pode levar alguns minutos para chegar a todos.${fora}`, 'ok');
      });
    }
  });
}
iniciar().catch((erro) => console.error(erro));
