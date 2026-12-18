// Minha área: "✨ 3 novidades desde a sua última visita" (supabase/106).
// Sem nenhuma novidade publicada (ou sem o SQL no banco), o cartão não aparece.
import { sessaoAtual } from './portal.js?v=20261130-foto';
import { rpcNovidades } from './novidades.js?v=20261218-novidades';

const cartao = document.querySelector('#cartao-novidades');
const css = `
#cartao-novidades { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .6rem 1rem; padding: .9rem 1.1rem; }
#cartao-novidades[hidden] { display: none; }
#cartao-novidades.tem-novas { background: linear-gradient(135deg, #1B3A5C 0%, #0F2238 100%); border-color: transparent; }
#cartao-novidades strong { color: var(--azul-marca); }
#cartao-novidades.tem-novas strong { color: #F0C75E; font-size: 1.05rem; }
#cartao-novidades p { margin: 0; flex: 1 1 220px; }
#cartao-novidades small { display: block; color: #4A5562; font-size: .84rem; }
#cartao-novidades.tem-novas small { color: #D5DFEB; }
#cartao-novidades .nov-acoes { display: flex; flex-wrap: wrap; align-items: center; gap: .5rem .9rem; }
#cartao-novidades .nov-equipe { font-size: .84rem; font-weight: 600; color: var(--azul-marca); }
#cartao-novidades.tem-novas .nov-equipe { color: #F0C75E; }`;

async function iniciar() {
  if (!cartao || !(await sessaoAtual())) return;
  const { membros, equipe } = (await rpcNovidades('minhas_novidades')) || {};
  if (!membros?.total && !equipe?.total) return;
  const novas = membros?.novas || 0;
  const plural = novas === 1 ? 'novidade' : 'novidades';
  const titulo = !novas ? '✨ Novidades' : membros.ja_visitou ? `✨ ${novas} ${plural} desde a sua última visita` : `✨ ${novas} ${plural} para você conhecer`;
  cartao.innerHTML = `<style>${css}</style>
    <p><strong>${titulo}</strong><small>${novas ? 'Veja o que chegou e o que melhorou na comunidade.' : membros?.total ? 'Você já viu tudo. Reveja quando quiser.' : 'O que mudou para a equipe.'}</small></p>
    <span class="nov-acoes">${equipe?.total ? `<a class="nov-equipe" href="novidades-equipe.html">📣 Da equipe${equipe.novas ? ` (${equipe.novas} ${equipe.novas === 1 ? 'nova' : 'novas'})` : ''}</a>` : ''}
    ${membros?.total ? `<a class="botao ${novas ? 'botao-dourado' : 'botao-leve'} botao-pequeno" href="novidades.html">Ver novidades</a>` : ''}</span>`;
  cartao.classList.toggle('tem-novas', novas > 0);
  cartao.hidden = false;
}
iniciar().catch((erro) => console.warn('Novidades:', erro?.message || erro));
