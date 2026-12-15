// Botão "Precisa de ajuda?": a pessoa escolhe o problema, preenche o que for preciso e a
// mensagem já sai pronta no WhatsApp do Entre Estrelas (com o e-mail do cadastro).
// Também abre por qualquer link com [data-suporte] ou pelo endereço #ajuda.
const WHATSAPP = '5511959386070';

// No site principal, só aparece nas telas do mapa (que passam pela conta)
const noIndex = !/\/[^/]+\.html$/.test(location.pathname) || /\/index\.html$/.test(location.pathname);
const viaConta = ['acesso-mapas', 'meu-mapa', 'cliente', 'ferramenta'].some((p) => new URLSearchParams(location.search).has(p));
const mostrarBotao = !noIndex || viaConta;

const ASSUNTOS = [
  {
    id: 'dados', titulo: 'Errei minha data, hora ou cidade de nascimento',
    dica: 'Depois de salvos, os dados ficam travados para o mapa não mudar por engano. Mande os dados certos que a gente corrige para você.',
    campos: [['Data certa', 'date'], ['Hora certa', 'time'], ['Cidade certa (e estado)', 'text']]
  },
  {
    id: 'cidade', titulo: 'Não encontrei a minha cidade',
    dica: 'Tente digitar só o começo do nome, sem acento. Se mesmo assim não aparecer, mande para a gente.',
    campos: [['Cidade e estado (ou país)', 'text']]
  },
  {
    id: 'pagamento', titulo: 'Paguei e não liberou',
    dica: 'A liberação costuma ser na hora. Confira se você entrou com o mesmo e-mail que usou na compra.',
    campos: [['O que você comprou?', 'text']]
  },
  {
    id: 'presente', titulo: 'Presente: não chegou ou não consigo abrir',
    dica: '',
    campos: [['Para quem era o presente?', 'text']]
  },
  {
    id: 'entrar', titulo: 'Não consigo entrar (o e-mail não chega)',
    dica: 'O e-mail de entrada pode levar alguns minutos. Olhe também o spam, o Lixo Eletrônico (Outlook e Hotmail) e a aba "Promoções" (Gmail).',
    campos: []
  },
  {
    id: 'duvida-mapa', titulo: 'Tenho uma dúvida sobre o meu Mapa da Vida',
    dica: 'A gente junta as dúvidas para responder a toda a comunidade, sem dizer de quem são. Não é um atendimento individual: para um olhar só para você, existem as Horas de Acompanhamento.',
    campos: [['Qual é a sua dúvida?', 'text']]
  },
  { id: 'outro', titulo: 'Outra coisa', dica: '', campos: [] }
];

const css = `
.suporte-botao{position:fixed;right:18px;bottom:18px;z-index:900;display:flex;align-items:center;gap:8px;padding:12px 18px;border:0;border-radius:999px;background:#1E3A5F;color:#fff;font:600 14px/1 Montserrat,sans-serif;box-shadow:0 8px 24px rgba(13,27,42,.28);cursor:pointer}
.suporte-botao:hover{background:#16304D}
.suporte-botao span{font-size:18px}
@media print{.suporte-botao{display:none}}
@media (max-width:600px){.suporte-botao{right:12px;bottom:12px;padding:10px 14px;font-size:13px}}
.suporte-dialogo{width:min(520px,94vw);max-height:92vh;padding:0;border:0;border-radius:18px;background:#F7F3EE;color:#2C3E50;box-shadow:0 24px 70px rgba(13,27,42,.45);font-family:Montserrat,sans-serif}
.suporte-dialogo::backdrop{background:rgba(13,27,42,.6)}
.suporte-dialogo form{padding:26px 24px 22px}
.suporte-dialogo h2{margin:0 0 6px;font:700 24px/1.2 'Playfair Display',serif;color:#1E3A5F}
.suporte-dialogo .suporte-sub{margin:0 0 16px;color:#5A6270;font-size:14px}
.suporte-opcoes{display:grid;gap:8px;margin:0;padding:0;border:0}
.suporte-opcoes label{display:flex;gap:10px;align-items:flex-start;padding:11px 13px;border:1px solid rgba(44,62,80,.18);border-radius:12px;background:#fff;cursor:pointer;font-size:14px;line-height:1.35}
.suporte-opcoes label:has(input:checked){border-color:#C9A227;box-shadow:0 0 0 2px rgba(201,162,39,.35)}
.suporte-opcoes input{margin-top:2px;accent-color:#1E3A5F}
.suporte-detalhes{margin-top:16px;display:grid;gap:10px}
.suporte-detalhes[hidden]{display:none}
.suporte-dica{margin:0;padding:10px 12px;border-radius:10px;background:#FBF3DC;color:#5A4A1A;font-size:13px;line-height:1.45}
.suporte-dica:empty{display:none}
.suporte-detalhes label{display:grid;gap:4px;font-size:13px;font-weight:600;color:#1E3A5F}
.suporte-detalhes input,.suporte-detalhes textarea{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid rgba(44,62,80,.25);border-radius:10px;background:#fff;color:#2C3E50;font:400 15px Montserrat,sans-serif}
.suporte-acoes{display:flex;gap:10px;justify-content:flex-end;margin-top:18px;flex-wrap:wrap}
.suporte-acoes button{padding:12px 18px;border-radius:999px;font:700 14px Montserrat,sans-serif;cursor:pointer}
.suporte-enviar{border:0;background:#F0C75E;color:#16304D}
.suporte-enviar:disabled{opacity:.5;cursor:not-allowed}
.suporte-fechar{border:1px solid rgba(44,62,80,.3);background:transparent;color:#1E3A5F}
`;

let dialogo = null;
let emailDaSessao = '';

async function descobrirEmail() {
  try {
    const portal = await import('./portal.js');
    const sessao = await portal.sessaoAtual();
    emailDaSessao = sessao?.user?.email || '';
  } catch { emailDaSessao = ''; }
  if (!emailDaSessao) {
    try { emailDaSessao = localStorage.getItem('ee-email-compra') || ''; } catch { /* sem acesso */ }
  }
}

function montar() {
  const estilo = document.createElement('style');
  estilo.textContent = css;
  document.head.append(estilo);

  dialogo = document.createElement('dialog');
  dialogo.className = 'suporte-dialogo';
  dialogo.setAttribute('aria-labelledby', 'suporte-titulo');
  dialogo.innerHTML = `
    <form method="dialog">
      <h2 id="suporte-titulo">Precisa de ajuda? 💛</h2>
      <p class="suporte-sub">Escolha o que aconteceu. A mensagem sai pronta no nosso WhatsApp.</p>
      <fieldset class="suporte-opcoes">
        <legend class="so-leitor" style="position:absolute;left:-9999px">Assunto</legend>
        ${ASSUNTOS.map((a) => `<label><input type="radio" name="assunto" value="${a.id}"> ${a.titulo}</label>`).join('')}
      </fieldset>
      <div class="suporte-detalhes" hidden>
        <p class="suporte-dica"></p>
        <div class="suporte-campos"></div>
        <label>E-mail do seu cadastro<input type="email" name="email" autocomplete="email" placeholder="seu@email.com"></label>
        <label>Quer contar mais alguma coisa?<textarea name="mais" rows="3" maxlength="800"></textarea></label>
      </div>
      <div class="suporte-acoes">
        <button type="button" class="suporte-fechar">Fechar</button>
        <button type="submit" class="suporte-enviar" disabled>Enviar pelo WhatsApp</button>
      </div>
    </form>`;
  document.body.append(dialogo);

  const form = dialogo.querySelector('form');
  const detalhes = dialogo.querySelector('.suporte-detalhes');
  dialogo.querySelector('.suporte-fechar').addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(); });

  form.addEventListener('change', (e) => {
    if (e.target.name !== 'assunto') return;
    const a = ASSUNTOS.find((x) => x.id === e.target.value);
    detalhes.hidden = false;
    detalhes.querySelector('.suporte-dica').textContent = a.dica;
    detalhes.querySelector('.suporte-campos').innerHTML = a.campos.map(([rotulo, tipo], i) =>
      `<label style="margin-bottom:10px">${rotulo}<input type="${tipo}" name="campo${i}" data-rotulo="${rotulo}"></label>`).join('');
    if (!form.email.value) form.email.value = emailDaSessao;
    form.querySelector('.suporte-enviar').disabled = false;
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const a = ASSUNTOS.find((x) => x.id === form.assunto.value);
    if (!a) return;
    const linhas = ['Olá! Preciso de ajuda no site do Entre Estrelas.', '', `*${a.titulo}*`];
    detalhes.querySelectorAll('[data-rotulo]').forEach((campo) => {
      let valor = campo.value.trim();
      if (campo.type === 'date' && valor) valor = valor.split('-').reverse().join('/');
      if (valor) linhas.push(`${campo.dataset.rotulo}: ${valor}`);
    });
    if (form.email.value.trim()) linhas.push(`E-mail do cadastro: ${form.email.value.trim()}`);
    if (form.mais.value.trim()) linhas.push('', form.mais.value.trim());
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(linhas.join('\n'))}`, '_blank', 'noopener');
    dialogo.close();
  });
}

function abrir() {
  if (!dialogo) montar();
  if (!dialogo.open) dialogo.showModal();
}

if (mostrarBotao) {
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'suporte-botao';
  botao.innerHTML = '<span aria-hidden="true">💬</span> Precisa de ajuda?';
  botao.addEventListener('click', abrir);
  if (!dialogo) montar();
  document.body.append(botao);
  document.body.classList.add('tem-suporte');
}
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-suporte]');
  if (link) { e.preventDefault(); abrir(); }
});
if (location.hash === '#ajuda') abrir();
descobrirEmail();
