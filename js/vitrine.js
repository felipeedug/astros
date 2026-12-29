// Vitrine "Para você": as ofertas do momento, com o destaque em cima e as outras embaixo.
// É a mesma vitrine na página Para você (index.html#para-voce) e logo abaixo da abertura do Início.
// Para trocar o destaque ou as ofertas (ex.: quando a campanha de Membro Fundador acabar), mude só aqui.
// Uso: logo depois de <div data-vitrine></div>, coloque <script src="js/vitrine.js?v=..."></script>
// Roda antes do app.js: os links com data-view trocam a seção sem recarregar a página.
(function () {
  const script = document.currentScript;
  const lugar = script && script.previousElementSibling;
  if (!lugar || !lugar.matches('[data-vitrine]')) return;

  const destaque = new Date() >= new Date('2026-12-30T00:00:00-03:00') ? {
    selo: 'Faça parte', titulo: 'A comunidade Entre Estrelas', imagem: 'images/ofertas/mini/constelacao.jpg',
    texto: 'Uma comunidade de autoconhecimento: você descobre como está, acompanha o seu caminho e tem gente por perto.',
    acao: 'Conhecer a comunidade →', link: 'comunidade/'
  } : {
    selo: 'Últimos dias', titulo: 'Membro Fundador', imagem: 'images/ofertas/mini/membro-fundador.jpg',
    texto: 'Entre na comunidade de autoconhecimento contínuo do Entre Estrelas desde o começo. Valor único de R$ 49,85: o seu Mapa da Vida, mais um para presentear, as vivências e tudo o que vem pela frente.',
    acao: 'Quero ser Membro Fundador →', link: '#fundador', view: 'fundador'
  };
  const ofertas = [
    { titulo: 'Mapa da Vida', imagem: 'images/ofertas/mini/mapa-da-vida.jpg', texto: 'Quem você é: seus talentos, desafios e caminhos.', link: 'produto.html?p=mapa-da-vida' },
    { titulo: 'Mapa do Ano', selo: 'Novo', imagem: 'images/ofertas/mini/mapa-do-ano.jpg', texto: 'O seu ano, mês a mês. Acesso antecipado em dezembro.', link: 'produto.html?p=mapa-do-ano' },
    { titulo: 'Vivências ao vivo', imagem: 'images/ofertas/mini/vivencias.jpg', texto: 'Encontros para viver o autoconhecimento junto.', link: '?aba=comunidade&filtro=vivencias#servicos' }
  ];

  const view = (o) => (o.view ? ` data-view="${o.view}"` : '');
  lugar.innerHTML = `
    <a class="vitrine-destaque" href="${destaque.link}"${view(destaque)}>
      <img src="${destaque.imagem}" alt="">
      <span class="vitrine-texto">
        <span class="vitrine-selo">${destaque.selo}</span>
        <strong>${destaque.titulo}</strong>
        <span>${destaque.texto}</span>
        <span class="vitrine-cta">${destaque.acao}</span>
      </span>
    </a>
    <div class="vitrine-grade">
      ${ofertas.map((o) => `<a class="vitrine-item" href="${o.link}"${view(o)}>
        <img src="${o.imagem}" alt="">
        ${o.selo ? `<span class="vitrine-selo vitrine-selo--novo">${o.selo}</span>` : ''}
        <strong>${o.titulo}</strong>
        <span>${o.texto}</span>
      </a>`).join('')}
    </div>
    <a class="vitrine-tudo" href="#servicos" data-view="servicos">Ver tudo o que oferecemos →</a>`;
})();
