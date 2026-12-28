// A Jornada (pontos da comunidade, supabase/091), em pontos e em percentual do ideal (250 pontos = 100%).
// - Medidor "Jornada" na faixa azul (#ma-indicadores), na Minha área e na Minha Jornada: leva para minha-jornada.html.
// - Detalhe (#cartao-pontos, só na página Minha Jornada): barra, meses, de onde veio e o que dá para explorar.
// - Destaques do mês (#cartao-destaques-mes): os 3 primeiros, a posição, os prêmios e a palavra-chave da live.
// Os números vêm das tabelas pontos_regras e pontos_premios.
import { supabase, escapar } from './portal.js?v=20261130-foto';
import { mostrarMedidor, niveisHTML, fotoNivelHTML, NA_ROTA } from './medidor.js?v=20261220-rota90';

// Prêmios do mês: um por posição, mudam de mês para mês (tabela pontos_premios, supabase/093)
const mesAtualISO = () => `${new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }).slice(0, 7)}-01`;
async function premiosDoMes() {
  try {
    const { data, error } = await supabase.from('pontos_premios').select('posicao, premio, link').eq('mes', mesAtualISO()).order('posicao');
    return error ? [] : (data || []);
  } catch { return []; }
}

const css = `
#cartao-pontos .pt-cabeca { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: baseline; gap: .3rem 1rem; }
#cartao-pontos .pt-cabeca h2 { margin: 0; }
#cartao-pontos .pt-fechar { margin: 0; padding: .3rem .9rem; font-size: .82rem; }
#cartao-pontos .pt-posicao { font-size: .88rem; font-weight: 700; color: #1E3A5F; }
#cartao-pontos .pt-barra-bloco { flex: 1 1 280px; }
#cartao-pontos .pt-barra { position: relative; height: 12px; border-radius: 999px; background: #EEF2F6; overflow: hidden; }
#cartao-pontos .pt-barra span { position: absolute; inset: 0 auto 0 0; border-radius: 999px; background: #E0A93B; }
#cartao-pontos .pt-barra i { position: absolute; top: 0; bottom: 0; width: 2px; margin-left: -1px; background: #16304D; opacity: .55; }
#cartao-pontos .pt-barra-legenda { position: relative; }
#cartao-pontos .pt-barra-legenda .pt-corte { position: absolute; transform: translateX(-50%); }
#cartao-pontos .pt-barra .pt-barra--na-rota { background: #E0A93B; }
#cartao-pontos .pt-barra .pt-barra--voltando { background: #6F8FB3; }
#cartao-pontos .pt-barra .pt-barra--fora { background: #A9BCD1; }
#cartao-pontos .pt-rota { display: inline-block; margin: 0 0 .2rem; padding: .15rem .7rem; border-radius: 999px; background: #FBF3DC; color: #16304D; font-weight: 700; font-size: .86rem; }
#cartao-pontos { border: 2px solid #F0C75E; }
#cartao-pontos .pt-barra-bloco { margin-top: .8rem; }
#cartao-destaques-mes .pt-top { list-style: none; margin: 0 0 .6rem; padding: 0; display: grid; gap: .3rem; }
#cartao-destaques-mes .pt-top li { display: flex; justify-content: space-between; gap: .6rem; padding: .35rem .6rem; border-radius: 10px; background: #FBF7EE; font-size: .9rem; }
#cartao-destaques-mes .pt-top b { color: #1E3A5F; }
#cartao-destaques-mes .pt-voce { margin: 0 0 .5rem; font-size: .86rem; }
#cartao-destaques-mes .pt-premios { margin: .3rem 0 .7rem; padding: .6rem .7rem; border-radius: 12px; background: #FBF3DC; border: 1px solid #EBD9A6; font-size: .86rem; }
#cartao-destaques-mes .pt-premios strong { display: block; margin-bottom: .25rem; color: #1E3A5F; }
#cartao-destaques-mes .pt-premios ol { list-style: none; margin: 0; padding: 0; display: grid; gap: .2rem; }
#cartao-destaques-mes .pt-live { flex-direction: column; align-items: stretch; padding-top: .7rem; border-top: 1px solid var(--linha); }
#cartao-destaques-mes .pt-live input { flex: none; }
#cartao-pontos .pt-barra-legenda { display: flex; justify-content: space-between; font-size: .8rem; color: #4A5562; margin-top: .3rem; }
#cartao-pontos .pt-mensagem { margin: .45rem 0 0; font-size: .92rem; line-height: 1.45; }
#cartao-pontos .pt-meses { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: .6rem; margin-top: 1.1rem; }
#cartao-pontos .pt-mes { padding: .6rem .8rem; border-radius: 12px; background: #FBF7EE; text-align: center; }
#cartao-pontos .pt-mes b { display: block; font: 700 1.4rem Montserrat, sans-serif; color: #1E3A5F; }
#cartao-pontos .pt-mes small { font-size: .78rem; color: #4A5562; }
#cartao-pontos .pt-mes::first-letter { text-transform: uppercase; }
#cartao-pontos .pt-mes.pt-parcial { background: #fff; border: 1px dashed #E0C57A; }
#cartao-pontos h3 { margin: 1.4rem 0 .6rem; font-size: 1.08rem; }
#cartao-pontos .pt-sintonia { margin-top: .7rem; padding: .8rem 1rem; border-radius: 16px; background: #FBF3DC; border: 1px solid #EBD9A6; }
#cartao-pontos .pt-sintonia p { margin: 0 0 .7rem; }
#cartao-pontos .pt-fazer { margin: 0; padding: 0; list-style: none; display: grid; gap: .4rem; }
#cartao-pontos .pt-fazer li { display: flex; justify-content: space-between; align-items: center; gap: .8rem; padding: .55rem .8rem; border: 1px solid var(--linha); border-radius: 12px; background: #fff; }
#cartao-pontos .pt-fazer li a { font-weight: 700; color: #1E3A5F; }
#cartao-pontos .pt-fazer li small { display: block; font-size: .8rem; color: #4A5562; }
#cartao-pontos .pt-fazer li.pt-feito { opacity: .6; }
#cartao-pontos .pt-valor { flex: none; text-align: right; }
#cartao-pontos .pt-valor small { margin-top: .2rem; }
#cartao-pontos .pt-ganho { display: inline-block; flex: none; padding: .15rem .6rem; border-radius: 999px; background: #F0C75E; color: #1E3A5F; font-weight: 800; font-size: .85rem; white-space: nowrap; }
#cartao-destaques-mes .pt-live { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem .6rem; margin-top: .7rem; font-size: .88rem; }
#cartao-destaques-mes .pt-live label { font-weight: 700; color: #1E3A5F; }
#cartao-destaques-mes .pt-live .aviso { flex-basis: 100%; }
#cartao-destaques-mes .pt-live input { flex: none; padding: .4rem .7rem; border-radius: 10px; border: 1px solid var(--linha); font: inherit; }
#cartao-destaques-mes .pt-live .aviso { margin: .6rem 0 0; }
#cartao-pontos details { margin-top: .8rem; font-size: .9rem; }
#cartao-pontos .pt-mais > summary { font-size: .92rem; }
#cartao-pontos summary { cursor: pointer; font-weight: 700; color: #1E3A5F; }
#cartao-pontos table { width: 100%; border-collapse: collapse; margin-top: .5rem; }
#cartao-pontos td { padding: .35rem .2rem; border-bottom: 1px solid var(--linha); }
#cartao-pontos td:last-child { text-align: right; font-weight: 700; white-space: nowrap; }
#cartao-pontos .pt-equipe { margin: .5rem 0 0; padding: .4rem .7rem; font-size: .8rem !important; border-radius: 10px; background: #EEF2F6; font-size: .88rem; }
`;

const num = (v) => Math.round(Number(v) || 0).toLocaleString('pt-BR');
const nomeMes = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { month: 'long' });
const ordinal = (n) => `${n}º`;

// O que dá para fazer: cada ação, o link e um texto simples.
// Os pontos e os limites vêm do banco (regras), para mudar num lugar só. "por" completa a frase "5 pontos por vídeo".
const ACOES = [
  { acao: 'live_presenca', texto: 'Participar de uma live', dica: 'No dia da live, digite a palavra-chave em Destaques do mês', link: '#pt-live' },
  { acao: 'inscricao_evento', texto: 'Se inscrever numa live ou encontro', por: 'por inscrição', link: 'minha-area.html#cartao-topo' },
  { acao: 'video_assistido', texto: 'Assistir a um vídeo no Hoje ou no Inspira·Ação', por: 'por vídeo', dica: 'Dentro da página do site', link: 'inspiracao/' },
  { acao: 'video_comentado', texto: 'Comentar um vídeo no Hoje ou no Inspira·Ação', por: 'por comentário', link: 'hoje/' },
  { acao: 'artigo_curtido', texto: 'Curtir um artigo da Mara', por: 'por artigo', dica: 'Entre na sua conta antes de curtir', link: 'mara/#textos' },
  { acao: 'artigo_comentado', texto: 'Comentar um artigo da Mara', por: 'por artigo', link: 'mara/#textos' },
  { acao: 'foto_publica', texto: 'Mostrar a sua foto no site', dica: 'Todo mês, enquanto ela estiver à mostra', link: 'minha-area.html#foto-trocar', foto: true },
  { acao: 'indicacao_enviada', texto: 'Indicar alguém', por: 'por indicação enviada', extra: 'indicacao_entrou', quando: 'quando a pessoa entra na comunidade', link: 'indicar.html' },
  { acao: 'presente_comprado', texto: 'Presentear alguém', por: 'por presente', extra: 'presente_aberto', quando: 'quando a pessoa abre o presente', link: 'minha-area.html#cartao-presentear' },
  { acao: 'conteudo_aberto', texto: 'Abrir uma análise ou um conteúdo pela primeira vez', link: 'index.html#servicos' },
  { acao: 'voto', texto: 'Votar no que você quer que a gente lance', por: 'por voto', link: 'index.html#servicos' },
  { acao: 'inscricao_lancamento', texto: 'Se inscrever num lançamento', por: 'por inscrição', link: 'minha-area.html#cartao-em-breve' },
  { acao: 'comentario', texto: 'Comentar a gravação de uma live ou responder a pesquisa do Mapa da Vida', por: 'cada vez', link: 'minha-area.html#cartao-agenda' },
  { acao: 'comprou_horas', texto: 'Horas de Acompanhamento', por: 'na compra', extra: 'hora_usada', quando: 'a cada hora usada', link: 'produto.html?p=horas-de-acompanhamento' },
  { acao: 'encontro_grupo', texto: 'Participar de um encontro em grupo', link: 'produto.html?p=acompanhamento-em-grupo' }
];

let IDEAL = 250;
// O que a pessoa faz aparece em PONTOS (é o que a gente divulga); o percentual do ideal fica só no medidor, no título, nos níveis e nos destaques
// Arredonda para baixo: 124 de 250 mostra 49% (fora da rota), e não 50%; 249 mostra 99%, e não 100%
const pcDe = (pontos) => Math.floor((Number(pontos) || 0) * 100 / IDEAL);
const pct = (pontos) => `${pcDe(pontos)}%`;
const pts = (pontos) => {
  const v = Math.round((Number(pontos) || 0) * 10) / 10;
  return `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${Math.abs(v) === 1 ? 'ponto' : 'pontos'}`;
};
const pctFino = (pontos) => `${(Math.round((Number(pontos) || 0) * 1000 / IDEAL) / 10).toLocaleString('pt-BR')}%`; // 5 pontos = 2%
const painel = document.querySelector('#cartao-pontos');
const lateral = document.querySelector('#cartao-destaques-mes');

// Régua da Jornada: abaixo de 50% do ideal (125 de 250) = fora da rota; de 50% a 89% = voltando; 90% ou mais (225) = na rota (NA_ROTA, em medidor.js).
// O número que vale é o do banco (pontos_regras, _perto_percentual); o 50 daqui é só reserva.
const corteVoltando = (d) => Number(d.perto_percentual) || 50;

function situacao(d) {
  const ideal = Number(d.ideal) || 250;
  const pc = Number(d.media) * 100 / ideal;
  if (pc >= (Number(d.acima_percentual) || 120)) return 'acima';
  if (pc >= 100) return 'ideal';
  if (pc >= NA_ROTA) return 'quase';
  if (pc >= corteVoltando(d)) return 'perto';
  return 'abaixo';
}

function mensagem(d, sit) {
  const falta = pts(Math.ceil(Number(d.falta) || 0));
  const faltam = Math.ceil(Number(d.falta) || 0) === 1 ? 'falta' : 'faltam';
  const base = d.meses_na_media ? 'Vale a média dos últimos meses fechados, então o que conta é continuar em movimento.' : 'Este é o seu primeiro mês: a média vai se formando mês a mês.';
  return {
    abaixo: `${faltam.replace('f', 'F')} <strong>${falta}</strong> para o ideal. Veja aqui embaixo o que você pode explorar. ✨`,
    perto: `Você está voltando para a rota: ${faltam} <strong>${falta}</strong> para o ideal. Continue em movimento! ✨`,
    quase: `Você está na rota! 🌟 ${faltam.replace('f', 'F')} <strong>${falta}</strong> para o ideal. ${base}`,
    ideal: `Você está no ideal! 🌟 ${base}`,
    acima: `Você está acima do ideal! 🌟 Que bonito ver a sua jornada em movimento. ${base}`
  }[sit];
}

function htmlSintonia(d) {
  const s = d.sintonia;
  const regra = d.regras?.sintonia;
  const max = pts(100 * (Number(regra?.pontos) || 2));
  if (!s) {
    return `<div class="pt-sintonia"><p><strong>Comece pelo Sintonia.</strong> Ele é a base da sua Jornada: o seu Índice de Sintonia conta até ${max} por mês, durante 90 dias.</p>
      <a class="botao" href="sintonia/">Faça a sua avaliação agora</a></div>`;
  }
  if (!s.valida) {
    return `<div class="pt-sintonia"><p><strong>Hora de refazer o Sintonia.</strong> A sua última avaliação já passou dos 90 dias. Refaça para ela voltar a contar na sua Jornada (até ${max} por mês) e veja a sua evolução.</p>
      <a class="botao" href="sintonia/">Refazer a minha avaliação</a></div>`;
  }
  const dias = Math.ceil((new Date(s.vale_ate) - Date.now()) / 864e5);
  return `<p class="suave" style="margin:.9rem 0 0">✨ O seu Sintonia (${num(s.indice)}%) conta <strong>${pts(s.indice * (Number(regra?.pontos) || 2))}</strong> na sua Jornada todo mês${dias <= 20 ? `, por mais ${dias} ${dias === 1 ? 'dia' : 'dias'}. <a href="sintonia/">Refazer a avaliação</a>` : '.'}</p>`;
}

function htmlMeses(meses) {
  return `<div class="pt-meses">${meses.map((m) => `<div class="pt-mes${m.parcial ? ' pt-parcial' : ''}">
    <small>${escapar(nomeMes(m.mes))}${m.parcial ? ' · parcial' : ''}</small><b>${num(m.pontos)}</b><small>${Math.round(m.pontos) === 1 ? 'ponto' : 'pontos'}</small></div>`).join('')}</div>`;
}

function htmlDetalhe(meses) {
  const atual = meses.find((m) => m.parcial);
  if (!atual?.detalhe?.length) return '';
  return `<details><summary>De onde veio a sua Jornada de ${escapar(nomeMes(atual.mes))}</summary>
    <table>${atual.detalhe.map((x) => `<tr><td>${escapar(textoDaAcao(x.acao, x.descricao))}${Number(x.vezes) > 1 ? ` <span class="suave">(${num(x.vezes)}×)</span>` : ''}</td><td>+${pts(x.pontos)}</td></tr>`).join('')}</table></details>`;
}

function textoDaAcao(acao, descricao) {
  if (acao === 'sintonia') return 'Sintonia';
  const a = ACOES.find((x) => x.acao === acao);
  if (a) return a.texto;
  if (acao === 'indicacao_entrou') return 'Quem você indicou entrou na comunidade';
  if (acao === 'presente_aberto') return 'O presente foi aberto';
  if (acao === 'hora_usada') return 'Hora de acompanhamento usada';
  return descricao || acao;
}

function htmlFazer(d) {
  const r = d.regras || {};
  const usos = d.usos_do_mes || {};
  const itens = ACOES.filter((a) => r[a.acao]).map((a) => {
    const regra = r[a.acao];
    const limite = regra.limite_mes;
    const usado = Number(usos[a.acao]) || 0;
    const restam = a.foto ? (usado ? 0 : null) : limite ? Math.max(0, limite - usado) : null;
    // Ex.: "5 pontos por vídeo, até 10 por mês" e "mais 20 pontos (8% do ideal) quando a pessoa entra na comunidade"
    const mais = a.extra && r[a.extra] ? `, e mais ${pts(r[a.extra].pontos)} (${pctFino(r[a.extra].pontos)} do ideal) ${a.quando}` : '';
    const valor = a.por || limite ? `${pts(regra.pontos)} ${a.por || 'cada vez'}${limite ? `, até ${limite} por mês` : ''}${mais}` : '';
    const situacaoMes = a.foto && usado ? 'à mostra · valendo este mês ✓' : restam === 0 ? 'feito este mês ✓' : limite && usado ? `${restam === 1 ? 'falta' : 'faltam'} ${restam} este mês` : '';
    const dica = [valor, a.dica, situacaoMes].filter(Boolean).join(' · ');
    return `<li class="${restam === 0 ? 'pt-feito' : ''}"><span><a href="${a.link}">${escapar(a.texto)}</a>${dica ? `<small>${escapar(dica)}</small>` : ''}</span>
      <span class="pt-valor"><span class="pt-ganho">+${pts(regra.pontos)}</span><small>${pctFino(regra.pontos)} do ideal</small></span></li>`;
  });
  return `<ul class="pt-fazer">${itens.join('')}</ul>`;
}

// Situação na rota: 90% do ideal ou mais = na rota; perto (50% a 89%) = voltando para a rota; abaixo = fora da rota
const NIVEL = { acima: 'na-rota', ideal: 'na-rota', quase: 'na-rota', perto: 'voltando', abaixo: 'fora' };
const ROTA = { 'na-rota': '★ Na rota', voltando: '↗ Voltando para a rota', fora: '🧭 Fora da rota' };

// Medidor da Jornada na faixa azul: leva para a página Minha Jornada
function indicador(d, sit) {
  mostrarMedidor(document.querySelector('#ma-indicadores'), {
    id: 'jornada', rotulo: 'Jornada', pc: pcDe(d.media), situacao: NIVEL[sit],
    href: 'minha-jornada.html#jornada', ordem: 2, dica: d.equipe ? 'só para conferir' : ''
  });
}

function desenhar(d, top, premios = []) {
  IDEAL = Number(d.ideal) || 250;
  const sit = situacao(d);
  const largura = Math.min(100, (Number(d.media) / IDEAL) * 100);
  indicador(d, sit);

  if (painel) painel.innerHTML = `<div class="pt-cabeca"><h2>⭐ Sua Jornada: ${pts(Math.round(d.media))} <small class="suave" style="font:600 .9rem Montserrat,sans-serif;white-space:nowrap">${pct(d.media)} do ideal</small></h2></div>
    ${d.equipe ? '<p class="pt-equipe">Você é da equipe: a sua Jornada aparece só para você conferir; não entra nos destaques.</p>' : ''}
    ${!d.sintonia?.valida ? htmlSintonia(d) : ''}
    <div class="nivel-lado"><div class="pt-barra-bloco">
      <div class="pt-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(largura)}" aria-label="Jornada até o ideal"><span class="pt-barra--${NIVEL[sit]}" style="width:${largura}%"></span><i style="left:${corteVoltando(d)}%"></i><i style="left:${NA_ROTA}%" title="Daqui em diante: na rota"></i></div>
      <div class="pt-barra-legenda"><span>0</span><span class="pt-corte" style="left:${corteVoltando(d)}%" title="Daqui em diante: voltando para a rota">${num(IDEAL * corteVoltando(d) / 100)}</span><span>${num(IDEAL)} = ideal</span></div>
      <p class="pt-mensagem"><span class="pt-rota">${ROTA[NIVEL[sit]]}</span><br>${mensagem(d, sit)}</p>
    </div>${painel?.dataset.completo != null ? fotoNivelHTML(NIVEL[sit]) : ''}</div>
    ${htmlMeses(d.meses || [])}
    ${d.sintonia?.valida ? htmlSintonia(d) : ''}
    ${htmlDetalhe(d.meses || [])}
    ${painel?.dataset.completo != null ? niveisHTML('jornada', NIVEL[sit], corteVoltando(d)) : ''}
    <h3>✨ O que você pode explorar</h3>${htmlFazer(d)}
    <p class="suave" style="margin:1rem 0 0;font-size:.84rem">Como funciona: cada coisa que você faz na comunidade soma pontos na sua Jornada, e ${num(IDEAL)} pontos é o ideal do mês. O mês fecha e o que vale é a média dos últimos 3 meses: nada acumula para sempre, então o que conta é continuar em movimento. Quando o mês fecha, as 3 maiores médias ganham um prêmio (cada mês tem os seus: veja em Destaques do mês); quem ganhou passa a vez por 3 meses.</p>`;
  if (painel) painel.hidden = false;

  if (!lateral) return;
  const medalha = ['🥇', '🥈', '🥉'];
  const posicao = d.participa && d.posicao ? `Você está em <strong>${ordinal(d.posicao)} lugar</strong>${d.participantes ? ` de ${num(d.participantes)}` : ''}.` : '';
  lateral.innerHTML = `<h2>🏆 Destaques do mês</h2>
    ${top.length ? `<ol class="pt-top">${top.map((t) => `<li><span>${medalha[t.posicao - 1] || ordinal(t.posicao)} ${escapar(t.nome)}</span><b>${pct(t.media)}</b></li>`).join('')}</ol>`
      : '<p class="suave" style="margin:0 0 .5rem;font-size:.88rem">Os 3 primeiros aparecem aqui assim que a Jornada começar a contar.</p>'}
    ${posicao ? `<p class="pt-voce">${posicao} ${painel ? '' : '<a href="minha-jornada.html#jornada">Ver a minha Jornada</a>'}</p>` : ''}
    <div class="pt-premios"><strong>🎁 Prêmios de ${escapar(nomeMes(mesAtualISO()))}</strong>
      ${premios.length ? `<ol>${premios.map((p) => `<li>${medalha[p.posicao - 1] || ordinal(p.posicao)} ${p.link ? `<a href="${escapar(p.link)}">${escapar(p.premio)}</a>` : escapar(p.premio)}</li>`).join('')}</ol>`
        : 'Os 3 primeiros do mês ganham um presente da equipe. ✨'}</div>
    <form class="pt-live" id="pt-live"><label for="pt-palavra">Esteve na live? Digite a palavra-chave:</label>
      <input id="pt-palavra" maxlength="60" autocomplete="off" placeholder="Palavra-chave da live" required>
      <button class="botao botao-dourado botao-pequeno" type="submit">Registrar presença</button>
      <p class="aviso" id="pt-aviso-live" role="status" hidden></p></form>`;
  lateral.querySelector('#pt-live').addEventListener('submit', registrarLive);
  lateral.hidden = false;
}

async function registrarLive(e) {
  e.preventDefault();
  const campo = lateral.querySelector('#pt-palavra');
  const aviso = lateral.querySelector('#pt-aviso-live');
  const botao = e.target.querySelector('button');
  botao.disabled = true;
  const mostrar = (texto, tipo) => { aviso.textContent = texto; aviso.className = `aviso aviso-${tipo}`; aviso.hidden = false; };
  try {
    const { data, error } = await supabase.rpc('registrar_presenca_live', { p_palavra: campo.value });
    if (error) throw error;
    if (data?.ja_registrada) mostrar(`A sua presença em "${data.titulo}" já estava registrada. ✨`, 'ok');
    else {
      mostrar(`Presença registrada em "${data.titulo}"! +${pts(data.pontos)} na sua Jornada. ✨`, 'ok');
      setTimeout(carregarEDesenhar, 2500);
    }
    campo.value = '';
  } catch (erro) {
    mostrar(erro?.message && !/fetch|JWT/i.test(erro.message) ? erro.message : 'Não foi possível registrar agora. Tente de novo.', 'erro');
  } finally { botao.disabled = false; }
}

async function carregarEDesenhar() {
  const [{ data, error }, top3, premios] = await Promise.all([
    supabase.rpc('meus_pontos'),
    supabase.rpc('top3_pontos'),
    premiosDoMes()
  ]);
  if (error || !data) return false;            // banco sem o SQL 091: nada aparece
  if (!data.participa && !data.equipe) return false; // ainda não é membro
  desenhar(data, top3.data || [], premios);
  return true;
}

async function iniciar() {
  if (!painel && !lateral && !document.querySelector('#ma-indicadores')) return;
  // Espera a Minha área terminar de carregar (ela mostra #area quando a pessoa está logada)
  const area = document.querySelector('#area');
  if (area?.hidden) await new Promise((ok) => { const o = new MutationObserver(() => { if (!area.hidden) { o.disconnect(); ok(); } }); o.observe(area, { attributes: true, attributeFilter: ['hidden'] }); });
  const estilo = document.createElement('style');
  estilo.textContent = css;
  document.head.append(estilo);
  if (!(await carregarEDesenhar().catch(() => false))) return;
  if (location.hash === '#jornada') painel?.scrollIntoView({ behavior: 'smooth' });
  if (location.hash === '#pt-live') lateral?.scrollIntoView({ behavior: 'smooth' });
}
iniciar();
