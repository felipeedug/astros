// "Em destaque agora": os produtos da campanha do momento, em cartões com ilustração.
// Para trocar o que está em destaque, edite só a lista DESTAQUES.
// Uso: <div data-em-destaque="mapa-da-vida"></div> (o valor marca o item da página atual).
const hojeBR = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const ehNatal = hojeBR.slice(5) >= '11-30' && hojeBR.slice(5) <= '12-25'; // a frase de Natal sai sozinha depois do dia 25
const DESTAQUES = [
  { id: 'membro-fundador', nome: 'Membro Fundador', frase: 'Acesso a tudo, valor único', href: 'index.html#fundador', imagem: 'images/ofertas/mini/membro-fundador.jpg' },
  { id: 'mapa-da-vida', nome: 'Mapa da Vida', frase: ehNatal ? '🎁 Para você ou para dar no Natal' : 'Quem você é desde sempre', href: 'produto.html?p=mapa-da-vida', imagem: 'images/ofertas/mini/mapa-da-vida.jpg' },
  { id: 'mapa-do-ano', nome: 'Mapa do Ano', frase: 'Novo: o seu ano, mês a mês', href: 'produto.html?p=mapa-do-ano', imagem: 'images/ofertas/mini/mapa-do-ano.jpg' }
].filter((d) => d.id !== 'membro-fundador' || new Date() < new Date('2026-12-30T00:00:00-03:00')); // depois, só por convite

function desenhar(alvo) {
  const atual = alvo.dataset.emDestaque || '';
  alvo.classList.add('em-destaque');
  alvo.innerHTML = `<p class="em-destaque-rotulo">✨ Em destaque agora</p>
    <div class="em-destaque-lista">${DESTAQUES.map((d) => {
      const aqui = d.id === atual;
      return `<a class="em-destaque-item${aqui ? ' em-destaque-item--aqui' : ''}" href="${d.href}"${aqui ? ' aria-current="page"' : ''}>
        <img src="${d.imagem}" alt="" loading="lazy" decoding="async">
        <span><b>${d.nome}</b><small>${aqui ? 'Você está aqui' : d.frase}</small></span></a>`;
    }).join('')}</div>`;
}

document.querySelectorAll('[data-em-destaque]').forEach(desenhar);
