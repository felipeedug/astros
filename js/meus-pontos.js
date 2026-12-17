// Minha área: cartão "⭐ Seus pontos" (supabase/091).
// Mostra a média da jornada (últimos 3 meses fechados) com a barra até o ideal,
// os pontos de cada mês, a mensagem do momento, a posição, os 3 primeiros,
// o que ainda dá para fazer (com link) e o campo da palavra-chave da live.
// Os números (pontos de cada ação, ideal, limites) vêm do banco: tabela pontos_regras.
// O cartão aparece para quem participa (membro) e para a equipe (só para conferir).
import { supabase, escapar } from './portal.js?v=20261130-foto';

const PREMIO = 'produto.html?p=leitura-de-runas-com-a-mara';

const css = `
#cartao-pontos .pt-topo { display: flex; flex-wrap: wrap; gap: 1rem 1.4rem; align-items: center; }
#cartao-pontos .pt-numero { flex: none; padding: .9rem 1.3rem; border-radius: 18px; background: linear-gradient(170deg, #24476E, #16304D); color: #FAF7F0; text-align: center; min-width: 150px; }
#cartao-pontos .pt-numero b { display: block; font: 800 2.4rem/1 'Playfair Display', serif; color: #F0C75E; }
#cartao-pontos .pt-numero small { font-size: .78rem; }
#cartao-pontos .pt-barra-bloco { flex: 1 1 280px; }
#cartao-pontos .pt-barra { position: relative; height: 16px; border-radius: 999px; background: #EEF2F6; overflow: hidden; }
#cartao-pontos .pt-barra span { position: absolute; inset: 0 auto 0 0; border-radius: 999px; background: linear-gradient(90deg, #F0C75E, #E0A93B); }
#cartao-pontos .pt-barra-legenda { display: flex; justify-content: space-between; font-size: .8rem; color: #4A5562; margin-top: .3rem; }
#cartao-pontos .pt-mensagem { margin: .8rem 0 0; font-size: 1rem; line-height: 1.5; }
#cartao-pontos .pt-meses { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: .6rem; margin-top: 1.1rem; }
#cartao-pontos .pt-mes { padding: .6rem .8rem; border-radius: 12px; background: #FBF7EE; text-align: center; }
#cartao-pontos .pt-mes b { display: block; font: 700 1.4rem 'Playfair Display', serif; color: #1E3A5F; }
#cartao-pontos .pt-mes small { font-size: .78rem; color: #4A5562; }
#cartao-pontos .pt-mes::first-letter { text-transform: uppercase; }
#cartao-pontos .pt-mes.pt-parcial { background: #fff; border: 1px dashed #E0C57A; }
#cartao-pontos h3 { margin: 1.4rem 0 .6rem; font-size: 1.08rem; }
#cartao-pontos .pt-sintonia { margin-top: 1rem; padding: 1rem 1.1rem; border-radius: 16px; background: #FBF3DC; border: 1px solid #EBD9A6; }
#cartao-pontos .pt-sintonia p { margin: 0 0 .7rem; }
#cartao-pontos .pt-duas { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 1rem 1.4rem; }
#cartao-pontos .pt-top3 { margin: 0; padding: 0; list-style: none; display: grid; gap: .35rem; }
#cartao-pontos .pt-top3 li { display: flex; justify-content: space-between; gap: .6rem; padding: .45rem .8rem; border-radius: 10px; background: #FBF7EE; }
#cartao-pontos .pt-fazer { margin: 0; padding: 0; list-style: none; display: grid; gap: .4rem; }
#cartao-pontos .pt-fazer li { display: flex; justify-content: space-between; align-items: center; gap: .8rem; padding: .55rem .8rem; border: 1px solid var(--linha); border-radius: 12px; background: #fff; }
#cartao-pontos .pt-fazer li a { font-weight: 700; color: #1E3A5F; }
#cartao-pontos .pt-fazer li small { display: block; font-size: .8rem; color: #4A5562; }
#cartao-pontos .pt-fazer li.pt-feito { opacity: .6; }
#cartao-pontos .pt-ganho { flex: none; padding: .15rem .6rem; border-radius: 999px; background: #F0C75E; color: #1E3A5F; font-weight: 800; font-size: .85rem; white-space: nowrap; }
#cartao-pontos .pt-live { margin-top: 1.2rem; padding: 1rem 1.1rem; border-radius: 16px; background: linear-gradient(170deg, #24476E, #16304D); color: #FAF7F0; }
#cartao-pontos .pt-live strong { color: #F0C75E; }
#cartao-pontos .pt-live form { display: flex; flex-wrap: wrap; gap: .5rem; margin-top: .6rem; }
#cartao-pontos .pt-live input { flex: 1 1 200px; padding: .6rem .8rem; border-radius: 10px; border: 0; font: inherit; }
#cartao-pontos .pt-live .aviso { margin: .6rem 0 0; }
#cartao-pontos details { margin-top: .8rem; font-size: .9rem; }
#cartao-pontos summary { cursor: pointer; font-weight: 700; color: #1E3A5F; }
#cartao-pontos table { width: 100%; border-collapse: collapse; margin-top: .5rem; }
#cartao-pontos td { padding: .35rem .2rem; border-bottom: 1px solid var(--linha); }
#cartao-pontos td:last-child { text-align: right; font-weight: 700; white-space: nowrap; }
#cartao-pontos .pt-equipe { margin: 0 0 .8rem; padding: .6rem .8rem; border-radius: 10px; background: #EEF2F6; font-size: .88rem; }
`;

const cartao = document.querySelector('#cartao-pontos');
const num = (v) => Math.round(Number(v) || 0).toLocaleString('pt-BR');
const nomeMes = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('pt-BR', { month: 'long' });
const ordinal = (n) => `${n}º`;

// O que dá para fazer: cada ação, o link e um texto simples.
// Os pontos e os limites vêm do banco (regras), para mudar num lugar só.
const ACOES = [
  { acao: 'live_presenca', texto: 'Participar de uma live', dica: 'Digite a palavra-chave aqui embaixo, no dia da live', link: '#pt-live' },
  { acao: 'inscricao_evento', texto: 'Se inscrever numa live ou encontro', link: 'minha-area.html#cartao-agenda' },
  { acao: 'video_assistido', texto: 'Assistir a um vídeo no Hoje ou no Inspira·Ação', dica: 'Dentro da página do site, 1 por dia', link: 'inspiracao/' },
  { acao: 'video_comentado', texto: 'Comentar um vídeo no Hoje ou no Inspira·Ação', link: 'hoje/' },
  { acao: 'foto_publica', texto: 'Mostrar a sua foto no site', dica: 'Todo mês, enquanto ela estiver à mostra', link: '#foto-trocar', foto: true },
  { acao: 'indicacao_entrou', texto: 'Indicar alguém', dica: 'Vale quando a pessoa entra na comunidade', link: 'indicar.html' },
  { acao: 'presente_comprado', texto: 'Presentear alguém', dica: 'E mais pontos quando a pessoa abrir o presente', extra: 'presente_aberto', link: 'minha-area.html#cartao-presentear' },
  { acao: 'conteudo_aberto', texto: 'Abrir uma análise ou um conteúdo pela primeira vez', link: 'index.html#servicos' },
  { acao: 'voto', texto: 'Votar no que você quer que a gente lance', link: 'index.html#servicos' },
  { acao: 'inscricao_lancamento', texto: 'Se inscrever num lançamento', link: 'minha-area.html#cartao-em-breve' },
  { acao: 'comentario', texto: 'Comentar a gravação de uma live ou responder a pesquisa do Mapa da Vida', link: 'minha-area.html#cartao-agenda' },
  { acao: 'comprou_horas', texto: 'Horas de Acompanhamento', dica: 'Na compra, e mais pontos a cada hora usada', extra: 'hora_usada', link: 'produto.html?p=horas-de-acompanhamento' },
  { acao: 'encontro_grupo', texto: 'Participar de um encontro em grupo', link: 'produto.html?p=acompanhamento-em-grupo' }
];

function situacao(d) {
  const ideal = Number(d.ideal) || 250;
  const pc = (Number(d.media) / ideal) * 100;
  if (pc >= (Number(d.acima_percentual) || 120)) return 'acima';
  if (pc >= 100) return 'ideal';
  if (pc >= (Number(d.perto_percentual) || 80)) return 'perto';
  return 'abaixo';
}

function mensagem(d, sit) {
  const falta = num(d.falta);
  const base = d.meses_na_media ? 'A média é dos últimos meses fechados, então o que vale é continuar em movimento.' : 'Este é o seu primeiro mês: a média vai se formando mês a mês.';
  return {
    abaixo: `Você está a <strong>${falta} pontos</strong> do ideal. Veja abaixo o que você pode explorar para avançar. ✨`,
    perto: `Você está pertinho do ideal: faltam <strong>${falta} pontos</strong>. Mais um passo e você chega lá! ✨`,
    ideal: `Você está no ideal! 🌟 ${base}`,
    acima: `Você está acima do ideal! 🌟 Que bonito ver a sua jornada em movimento. ${base}`
  }[sit];
}

function htmlSintonia(d) {
  const s = d.sintonia;
  const regra = d.regras?.sintonia;
  const max = Math.round(100 * (Number(regra?.pontos) || 2));
  if (!s) {
    return `<div class="pt-sintonia"><p><strong>Comece pelo Sintonia.</strong> Ele é a base dos seus pontos: o seu Índice de Sintonia vale até ${max} pontos por mês, durante 90 dias.</p>
      <a class="botao" href="sintonia/">Faça a sua avaliação agora</a></div>`;
  }
  if (!s.valida) {
    return `<div class="pt-sintonia"><p><strong>Hora de refazer o Sintonia.</strong> A sua última avaliação já passou dos 90 dias. Refaça para ela voltar a contar nos seus pontos (até ${max} por mês) e veja a sua evolução.</p>
      <a class="botao" href="sintonia/">Refazer a minha avaliação</a></div>`;
  }
  const dias = Math.ceil((new Date(s.vale_ate) - Date.now()) / 864e5);
  return `<p class="suave" style="margin:.9rem 0 0">✨ O seu Sintonia (${num(s.indice)}%) vale <strong>${num(s.indice * (Number(regra?.pontos) || 2))} pontos</strong> por mês${dias <= 20 ? `, por mais ${dias} ${dias === 1 ? 'dia' : 'dias'}. <a href="sintonia/">Refazer a avaliação</a>` : '.'}</p>`;
}

function htmlMeses(meses) {
  return `<div class="pt-meses">${meses.map((m) => `<div class="pt-mes${m.parcial ? ' pt-parcial' : ''}">
    <small>${escapar(nomeMes(m.mes))}${m.parcial ? ' · parcial' : ''}</small><b>${num(m.pontos)}</b><small>pontos</small></div>`).join('')}</div>`;
}

function htmlDetalhe(meses) {
  const atual = meses.find((m) => m.parcial);
  if (!atual?.detalhe?.length) return '';
  return `<details><summary>De onde vieram os pontos de ${escapar(nomeMes(atual.mes))}</summary>
    <table>${atual.detalhe.map((x) => `<tr><td>${escapar(textoDaAcao(x.acao, x.descricao))}${Number(x.vezes) > 1 ? ` <span class="suave">(${num(x.vezes)}×)</span>` : ''}</td><td>+${num(x.pontos)}</td></tr>`).join('')}</table></details>`;
}

function textoDaAcao(acao, descricao) {
  if (acao === 'sintonia') return 'Sintonia';
  const a = ACOES.find((x) => x.acao === acao);
  if (a) return a.texto;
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
    const extra = a.extra && r[a.extra] ? ` (+${num(r[a.extra].pontos)})` : '';
    const cada = a.foto && usado ? 'à mostra · valendo este mês ✓' : limite ? `cada vez, até ${limite} por mês${restam === 0 ? ' · feito este mês ✓' : ` · faltam ${restam}`}` : '';
    const dica = [a.dica, cada].filter(Boolean).join(' · ');
    return `<li class="${restam === 0 ? 'pt-feito' : ''}"><span><a href="${a.link}">${escapar(a.texto)}</a>${dica ? `<small>${escapar(dica)}</small>` : ''}</span>
      <span class="pt-ganho">+${num(regra.pontos)}${extra}</span></li>`;
  });
  return `<ul class="pt-fazer">${itens.join('')}</ul>`;
}

function htmlTop3(top, d) {
  const premio = `<p class="suave" style="margin:.6rem 0 0">Quando o mês fecha, as 3 maiores médias ganham uma <a href="${PREMIO}">Leitura de Runas com a Mara</a>. Quem ganhou passa a vez por 3 meses, para o prêmio circular.</p>`;
  if (!top.length) return `<p class="suave" style="margin:0">Os 3 primeiros aparecem aqui assim que os pontos começarem a contar.</p>${premio}`;
  const minha = d.participa && d.posicao ? `<p style="margin:.6rem 0 0">Você está em <strong>${ordinal(d.posicao)} lugar</strong>${d.participantes ? ` entre ${num(d.participantes)} membros` : ''}.</p>` : '';
  return `<ol class="pt-top3">${top.map((t) => `<li><span>${['🥇', '🥈', '🥉'][t.posicao - 1] || ordinal(t.posicao)} ${escapar(t.nome)}</span><strong>${num(t.media)}</strong></li>`).join('')}</ol>${minha}${premio}`;
}

function desenhar(d, top) {
  const ideal = Number(d.ideal) || 250;
  const sit = situacao(d);
  const largura = Math.min(100, (Number(d.media) / ideal) * 100);
  cartao.innerHTML = `<h2>⭐ Seus pontos</h2>
    ${d.equipe ? '<p class="pt-equipe">Você é da equipe: os seus pontos aparecem aqui só para você conferir a conta. Eles não entram no ranking nem no prêmio.</p>' : ''}
    ${!d.sintonia?.valida ? htmlSintonia(d) : ''}
    <div class="pt-topo" style="margin-top:1rem">
      <div class="pt-numero"><small>Média da sua jornada</small><b>${num(d.media)}</b><small>o ideal é ${num(ideal)} por mês</small></div>
      <div class="pt-barra-bloco">
        <div class="pt-barra" role="progressbar" aria-valuemin="0" aria-valuemax="${ideal}" aria-valuenow="${Math.round(d.media)}" aria-label="Média até o ideal"><span style="width:${largura}%"></span></div>
        <div class="pt-barra-legenda"><span>0</span><span>ideal: ${num(ideal)}${Number(d.media) > ideal ? ` · você: ${num(d.media)} 🌟` : ''}</span></div>
        <p class="pt-mensagem">${mensagem(d, sit)}</p>
      </div>
    </div>
    ${htmlMeses(d.meses || [])}
    ${d.sintonia?.valida ? htmlSintonia(d) : ''}
    ${htmlDetalhe(d.meses || [])}
    <div class="pt-duas">
      <div><h3>🏆 Os 3 primeiros agora</h3>${htmlTop3(top, d)}</div>
      <div><h3>✨ O que você pode explorar</h3>${htmlFazer(d)}</div>
    </div>
    <div class="pt-live" id="pt-live">
      <strong>Esteve na live?</strong> Digite a palavra-chave que foi dita durante a live (vale no dia da live).
      <form id="pt-form-live"><input id="pt-palavra" maxlength="60" autocomplete="off" placeholder="Palavra-chave" aria-label="Palavra-chave da live" required>
        <button class="botao botao-dourado" type="submit">Registrar presença</button></form>
      <p class="aviso" id="pt-aviso-live" role="status" hidden></p>
    </div>
    <p class="suave" style="margin:1rem 0 0;font-size:.84rem">Como funciona: os pontos fecham por mês e o que vale é a média dos últimos 3 meses. Nada acumula para sempre: o mês mais antigo sai da conta, então o que conta é continuar em movimento.</p>`;

  cartao.querySelector('#pt-form-live').addEventListener('submit', registrarLive);
}

async function registrarLive(e) {
  e.preventDefault();
  const campo = cartao.querySelector('#pt-palavra');
  const aviso = cartao.querySelector('#pt-aviso-live');
  const botao = e.target.querySelector('button');
  botao.disabled = true;
  const mostrar = (texto, tipo) => { aviso.textContent = texto; aviso.className = `aviso aviso-${tipo}`; aviso.hidden = false; };
  try {
    const { data, error } = await supabase.rpc('registrar_presenca_live', { p_palavra: campo.value });
    if (error) throw error;
    if (data?.ja_registrada) mostrar(`A sua presença em "${data.titulo}" já estava registrada. ✨`, 'ok');
    else {
      mostrar(`Presença registrada em "${data.titulo}"! +${num(data.pontos)} pontos. ✨`, 'ok');
      setTimeout(carregarEDesenhar, 2500);
    }
    campo.value = '';
  } catch (erro) {
    mostrar(erro?.message && !/fetch|JWT/i.test(erro.message) ? erro.message : 'Não foi possível registrar agora. Tente de novo.', 'erro');
  } finally { botao.disabled = false; }
}

async function carregarEDesenhar() {
  const [{ data, error }, top3] = await Promise.all([
    supabase.rpc('meus_pontos'),
    supabase.rpc('top3_pontos')
  ]);
  if (error || !data) return false;            // banco sem o SQL 091: o cartão fica escondido
  if (!data.participa && !data.equipe) return false; // ainda não é membro
  desenhar(data, top3.data || []);
  return true;
}

async function iniciar() {
  if (!cartao) return;
  // Espera a Minha área terminar de carregar (ela mostra #area quando a pessoa está logada)
  const area = document.querySelector('#area');
  if (area?.hidden) await new Promise((ok) => { const o = new MutationObserver(() => { if (!area.hidden) { o.disconnect(); ok(); } }); o.observe(area, { attributes: true, attributeFilter: ['hidden'] }); });
  const estilo = document.createElement('style');
  estilo.textContent = css;
  document.head.append(estilo);
  if (!(await carregarEDesenhar().catch(() => false))) return;
  cartao.hidden = false;
  if (location.hash === '#cartao-pontos' || location.hash === '#pt-live') cartao.scrollIntoView({ behavior: 'smooth' });
}
iniciar();
