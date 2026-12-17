// Minha área: cartão "Minhas horas de acompanhamento" (supabase/085).
// Mostra o saldo (compras menos as horas usadas), a validade de cada pacote, os encontros
// e deixa a pessoa marcar sozinha: escolhe a especialista e um horário livre dela.
// Também põe a "Minha agenda de acompanhamento" no menu da equipe, para quem atende.
// O cartão só aparece para quem já comprou horas ou já teve um encontro.
import {
  escapar, diaCurto, diaLongo, hora, quando, chaveDia, dataSimples, textoHoras, SITUACAO,
  minhasHoras, meusEncontros, especialistasParaAgendar, horariosDisponiveis, marcarEncontro, desmarcarEncontro,
  souEspecialista, fotoOuIniciais, paragrafos
} from './acompanhamento.js?v=20261217';

const css = `
#cartao-horas .h-saldo { display: flex; flex-wrap: wrap; gap: 1rem 1.4rem; align-items: center; }
#cartao-horas .h-numero { flex: none; padding: .9rem 1.3rem; border-radius: 18px; background: linear-gradient(170deg, #24476E, #16304D); color: #FAF7F0; text-align: center; }
#cartao-horas .h-numero b { display: block; font: 800 2.4rem/1 'Playfair Display', serif; color: #F0C75E; }
#cartao-horas .h-numero small { font-size: .78rem; }
#cartao-horas .h-pacotes { flex: 1 1 260px; margin: 0; padding: 0; list-style: none; display: grid; gap: .35rem; font-size: .88rem; }
#cartao-horas .h-pacotes li { padding: .45rem .7rem; border-radius: 10px; background: #FBF7EE; }
#cartao-horas .h-pacotes li.h-vencido { background: #F3F3F3; color: #8A8F98; }
#cartao-horas .h-acoes { display: flex; flex-wrap: wrap; gap: .6rem; align-items: center; margin-top: 1.1rem; }
#cartao-horas h3 { margin: 1.5rem 0 .6rem; font-size: 1.1rem; }
#cartao-horas .h-encontro { display: flex; flex-wrap: wrap; gap: .6rem 1rem; align-items: center; justify-content: space-between; padding: .8rem 1rem;
  border: 1px solid var(--linha); border-left: 4px solid #F0C75E; border-radius: 12px; background: #fff; }
#cartao-horas .h-encontro + .h-encontro { margin-top: .6rem; }
#cartao-horas .h-encontro > div { display: flex; gap: .8rem; align-items: center; min-width: 0; }
#cartao-horas .h-encontro p { margin: 0; }
#cartao-horas .h-passado { border-left-color: #C9D4E0; }
#cartao-horas .esp-foto { width: 52px; height: 52px; border-radius: 50%; object-fit: cover; border: 2px solid #F0C75E; flex: none; }
#cartao-horas .esp-foto--iniciais { display: grid; place-items: center; background: #1E3A5F; color: #F0C75E; font: 700 1rem 'Playfair Display', serif; }
#cartao-horas .h-marcar { margin-top: 1.2rem; padding: 1.1rem; border-radius: 16px; background: #FBF3DC; border: 1px solid #EBD9A6; }
#cartao-horas .h-especialistas { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr)); gap: .8rem; }
#cartao-horas .h-especialista { display: grid; gap: .5rem; align-content: start; padding: 1rem; border: 2px solid transparent; border-radius: 14px; background: #fff; }
#cartao-horas .h-especialista:hover, #cartao-horas .h-especialista:has([aria-pressed="true"]) { border-color: #F0C75E; }
#cartao-horas .h-especialista blockquote { margin: 0; font-style: italic; font-size: .88rem; line-height: 1.5; color: #4A5562; }
#cartao-horas .h-especialista details { font-size: .84rem; line-height: 1.5; color: #4A5562; }
#cartao-horas .h-especialista summary { cursor: pointer; font-weight: 700; color: #1E3A5F; }
#cartao-horas .h-especialista details p { margin: .5rem 0 0; }
#cartao-horas .h-especialista .botao { justify-self: start; }
#cartao-horas .h-especialista .esp-foto { width: 72px; height: 72px; }
#cartao-horas .h-especialista strong { font: 700 1.05rem 'Playfair Display', serif; color: #1E3A5F; }
#cartao-horas .h-especialista span.suave { font-size: .84rem; line-height: 1.45; }
#cartao-horas .h-dia { margin-top: .8rem; }
#cartao-horas .h-dia h4 { margin: 0 0 .4rem; font: 700 .9rem Montserrat, sans-serif; color: #1E3A5F; }
#cartao-horas .h-dia h4::first-letter { text-transform: uppercase; }
#cartao-horas .h-horarios { display: flex; flex-wrap: wrap; gap: .4rem; }
#cartao-horas .h-horarios button { padding: .45rem .9rem; border: 1px solid #C9A227; border-radius: 999px; background: #fff; color: #1E3A5F; font: 700 .88rem Montserrat, sans-serif; cursor: pointer; }
#cartao-horas .h-horarios button:hover { background: #F0C75E; }
#cartao-horas .h-confirmar { margin-top: 1rem; padding: 1rem; border-radius: 12px; background: #fff; border: 2px solid #F0C75E; }
#cartao-horas .etiqueta { display: inline-block; padding: .1rem .55rem; border-radius: 999px; font-size: .75rem; font-weight: 700; background: #EEF2F6; color: #1E3A5F; }
#cartao-horas .etiqueta--aconteceu { background: #e8f4ea; color: #1d5a2c; }
#cartao-horas .etiqueta--desmarcado, #cartao-horas .etiqueta--faltou { background: #fbeae6; color: #8a2f1c; }
`;

const cartao = document.querySelector('#cartao-horas');
let pacotes = [], encontros = [], especialistas = null, escolhida = null;

const saldo = () => pacotes.filter((p) => !p.vencido).reduce((s, p) => s + Number(p.restantes), 0);

function htmlPacote(p) {
  const validade = p.valido_ate
    ? (p.vencido ? `venceu em ${dataSimples(p.valido_ate)}` : `vale até ${dataSimples(p.valido_ate)}`)
    : 'sem prazo para usar';
  const nome = String(p.produto || '').replace(/^Horas de Acompanhamento\s*·\s*/, '');
  return `<li class="${p.vencido ? 'h-vencido' : ''}"><strong>${escapar(nome)}</strong> · comprado em ${dataSimples(p.comprado_em)} · ${validade}<br>
    ${p.vencido ? `${textoHoras(p.restantes)} não usadas` : `${textoHoras(p.restantes)} de ${textoHoras(p.horas)} para usar`}</li>`;
}

function htmlProximo(e) {
  const faltaH = (new Date(e.inicio) - Date.now()) / 3600000;
  return `<div class="h-encontro" data-encontro="${e.id}">
    <div>${fotoOuIniciais(e.especialista_foto, e.especialista)}
      <p><strong>${escapar(quando(e.inicio))}</strong><br><span class="suave">com ${escapar(e.especialista)} · 1 hora, por vídeo</span></p></div>
    <div style="flex-wrap:wrap">
      ${e.link_chamada ? `<a class="botao botao-dourado botao-pequeno" href="${escapar(e.link_chamada)}" target="_blank" rel="noopener">Entrar na chamada</a>`
        : '<small class="suave">O link da chamada aparece aqui antes do encontro.</small>'}
      ${faltaH > 0 ? `<button class="botao botao-leve botao-pequeno" type="button" data-desmarcar="${e.id}" data-perto="${faltaH < 24 ? '1' : ''}">Desmarcar</button>` : ''}
    </div>
  </div>`;
}

const htmlPassado = (e) => `<div class="h-encontro h-passado">
  <p><strong>${escapar(diaCurto(e.inicio))}, ${hora(e.inicio)}</strong> <span class="suave">com ${escapar(e.especialista)}</span></p>
  <span class="etiqueta etiqueta--${e.situacao}">${e.situacao === 'marcado' ? 'Aguardando registro' : SITUACAO[e.situacao]}${e.situacao === 'desmarcado' ? (e.hora_devolvida ? ' · hora devolvida' : ' · com menos de 24h') : ''}</span>
</div>`;

function desenhar(mensagem = '') {
  const agora = Date.now();
  const proximos = encontros.filter((e) => e.situacao === 'marcado' && new Date(e.inicio).getTime() + 3600000 > agora)
    .sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
  const passados = encontros.filter((e) => !proximos.includes(e)).slice(0, 6);
  const total = saldo();
  cartao.innerHTML = `<h2>🗓️ Minhas horas de acompanhamento</h2>
    <div class="h-saldo">
      <div class="h-numero"><small>Você tem</small><b>${Number(total).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}</b><small>${total === 1 ? 'hora para usar' : 'horas para usar'}</small></div>
      <ul class="h-pacotes">${pacotes.map(htmlPacote).join('')}</ul>
    </div>
    <div class="h-acoes">
      ${total >= 1 ? '<button class="botao botao-dourado" type="button" id="h-abrir">Marcar um encontro</button>' : ''}
      <a class="botao botao-leve" href="produto.html?p=horas-de-acompanhamento">${total >= 1 ? 'Adquirir mais horas' : 'Adquirir horas'}</a>
    </div>
    <p class="aviso" id="h-aviso" role="status"></p>
    <div class="h-marcar" id="h-marcar" hidden></div>
    ${proximos.length ? `<h3>Encontros marcados</h3>${proximos.map(htmlProximo).join('')}
      <p class="suave" style="font-size:.82rem;margin-top:.6rem">Precisa desmarcar? Com pelo menos 24 horas de antecedência, a hora volta para o seu saldo.</p>` : ''}
    ${passados.length ? `<h3>Encontros anteriores</h3>${passados.map(htmlPassado).join('')}` : ''}`;
  if (mensagem) aviso(mensagem);
}
const aviso = (texto, tipo = 'ok') => { const el = cartao.querySelector('#h-aviso'); el.textContent = texto; el.className = `aviso aviso-${tipo}`; };

async function carregar() {
  [pacotes, encontros] = await Promise.all([minhasHoras(), meusEncontros()]);
  pacotes ||= []; encontros ||= [];
}

// ---------- Marcar: especialista → horário → confirmar ----------
async function abrirMarcacao() {
  const painel = cartao.querySelector('#h-marcar');
  painel.hidden = false;
  painel.innerHTML = '<p class="suave">Carregando as especialistas…</p>';
  try { especialistas ??= await especialistasParaAgendar(); }
  catch (e) { painel.innerHTML = `<p class="aviso aviso-erro">${escapar(e.message)}</p>`; return; }
  if (!especialistas.length) { painel.innerHTML = '<p>No momento nenhuma especialista está com a agenda aberta. Fale com a equipe pelo Contato, logo abaixo, que a gente te ajuda a marcar.</p>'; return; }
  painel.innerHTML = `<p style="margin:0 0 .8rem"><strong>1. Com quem você quer conversar?</strong></p>
    <div class="h-especialistas">${especialistas.map((s) => `<div class="h-especialista">
      ${fotoOuIniciais(s.foto_url, s.nome)}<strong>${escapar(s.nome)}</strong>
      <span class="suave">Especialista do Entre Estrelas</span>
      ${s.frase ? `<blockquote>“${escapar(s.frase)}”</blockquote>` : ''}
      ${s.sobre ? `<details><summary>Conhecer ${escapar(String(s.nome).split(' ')[0])}</summary>${paragrafos(s.sobre)}</details>` : ''}
      <button type="button" class="botao botao-leve botao-pequeno" data-especialista="${s.id}" aria-pressed="false">Ver horários</button></div>`).join('')}</div>
    <div id="h-horarios"></div>`;
  if (especialistas.length === 1) mostrarHorarios(especialistas[0].id);
  painel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function mostrarHorarios(id) {
  escolhida = especialistas.find((s) => s.id === id);
  cartao.querySelectorAll('[data-especialista]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.especialista === id)));
  const lugar = cartao.querySelector('#h-horarios');
  lugar.innerHTML = '<p class="suave" style="margin-top:1rem">Procurando os horários livres…</p>';
  let lista;
  try { lista = await horariosDisponiveis(id); }
  catch (e) { lugar.innerHTML = `<p class="aviso aviso-erro">${escapar(e.message)}</p>`; return; }
  if (!lista.length) {
    lugar.innerHTML = `<p style="margin-top:1rem">${escapar(escolhida.nome)} não tem horários livres nas próximas semanas. ${especialistas.length > 1 ? 'Que tal ver outra especialista?' : 'Fale com a equipe pelo Contato, logo abaixo, que a gente te ajuda.'}</p>`;
    return;
  }
  const porDia = new Map();
  for (const h of lista) { const k = chaveDia(h); porDia.set(k, [...(porDia.get(k) || []), h]); }
  lugar.innerHTML = `<p style="margin:1.2rem 0 0"><strong>2. Escolha o dia e o horário</strong> <span class="suave" style="font-size:.85rem">(horário de Brasília)</span></p>
    ${[...porDia.values()].map((hs) => `<div class="h-dia"><h4>${escapar(diaLongo(hs[0]))}</h4>
      <div class="h-horarios">${hs.map((h) => `<button type="button" data-horario="${h}">${hora(h)}</button>`).join('')}</div></div>`).join('')}
    <div id="h-confirmar"></div>`;
}

function pedirConfirmacao(inicio) {
  const lugar = cartao.querySelector('#h-confirmar');
  lugar.innerHTML = `<div class="h-confirmar">
    <p style="margin:0 0 .6rem"><strong>3. Confirme o seu encontro</strong></p>
    <p style="margin:0 0 .8rem">Com <strong>${escapar(escolhida.nome)}</strong>, ${escapar(quando(inicio))} (horário de Brasília). 1 hora, por vídeo. Vai usar 1 hora do seu saldo.</p>
    <button class="botao botao-dourado" type="button" data-confirmar="${inicio}">Confirmar encontro</button>
    <button class="botao botao-leve" type="button" data-cancelar>Escolher outro horário</button>
  </div>`;
  lugar.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

cartao?.addEventListener('click', async (ev) => {
  const alvo = ev.target.closest('button');
  if (!alvo) return;
  if (alvo.id === 'h-abrir') { abrirMarcacao(); return; }
  if (alvo.dataset.especialista) { mostrarHorarios(alvo.dataset.especialista); return; }
  if (alvo.dataset.horario) { pedirConfirmacao(alvo.dataset.horario); return; }
  if (alvo.hasAttribute('data-cancelar')) { cartao.querySelector('#h-confirmar').innerHTML = ''; return; }
  if (alvo.dataset.confirmar) {
    alvo.disabled = true; alvo.textContent = 'Marcando…';
    try {
      await marcarEncontro(escolhida.id, alvo.dataset.confirmar);
      const inicio = alvo.dataset.confirmar;
      await carregar();
      desenhar(`Encontro marcado: ${quando(inicio)}, com ${escolhida.nome}. Você vai receber um e-mail com os detalhes.`);
    } catch (e) {
      alvo.disabled = false; alvo.textContent = 'Confirmar encontro';
      aviso(e.message, 'erro');
      if (escolhida) mostrarHorarios(escolhida.id); // o horário pode ter sido pego por outra pessoa
    }
    return;
  }
  if (alvo.dataset.desmarcar) {
    const perto = alvo.dataset.perto === '1';
    const texto = perto
      ? 'Faltam menos de 24 horas para este encontro. Se desmarcar agora, a hora NÃO volta para o seu saldo.\n\nDesmarcar mesmo assim?'
      : 'Desmarcar este encontro? A hora volta para o seu saldo e você pode escolher outro horário.';
    if (!confirm(texto)) return;
    alvo.disabled = true;
    try {
      const r = await desmarcarEncontro(alvo.dataset.desmarcar);
      await carregar();
      desenhar(r?.hora_devolvida ? 'Encontro desmarcado. A hora voltou para o seu saldo.' : 'Encontro desmarcado.');
    } catch (e) { alvo.disabled = false; aviso(e.message, 'erro'); }
  }
});

// Especialistas: "Minha agenda de acompanhamento" no menu e na Área da equipe
async function linkDaEquipe() {
  if (!(await souEspecialista())) return;
  const grupo = '<div class="equipe-grupo"><h3>🗓️ Acompanhamento</h3><ul><li><a href="agenda-especialista.html">Minha agenda de acompanhamento</a></li></ul></div>';
  document.querySelectorAll('[data-menu-equipe]').forEach((lugar) => {
    if (!lugar.querySelector('a[href="agenda-especialista.html"]')) lugar.insertAdjacentHTML('afterbegin', grupo);
  });
  const menu = document.querySelector('#menu-equipe');
  const area = document.querySelector('#cartao-equipe');
  if (menu?.hidden) {
    menu.hidden = false;
    document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });
  }
  if (area) area.hidden = false;
}

async function iniciar() {
  if (!cartao) return;
  // Espera a Minha área terminar de carregar (ela mostra #area quando a pessoa está logada)
  const area = document.querySelector('#area');
  if (area?.hidden) await new Promise((ok) => { const o = new MutationObserver(() => { if (!area.hidden) { o.disconnect(); ok(); } }); o.observe(area, { attributes: true, attributeFilter: ['hidden'] }); });
  linkDaEquipe().catch(() => {});
  try { await carregar(); }
  catch { return; } // banco sem o SQL 085, ou sem login: o cartão fica escondido
  if (!pacotes.length && !encontros.length) return;
  const estilo = document.createElement('style');
  estilo.textContent = css;
  document.head.append(estilo);
  desenhar();
  cartao.hidden = false;
  if (location.hash === '#cartao-horas') cartao.scrollIntoView({ behavior: 'smooth' });
}
iniciar();
