// Página de Novidades: dos membros (novidades.html) ou da equipe (novidades-equipe.html).
import { sessaoAtual, configurado } from './portal.js?v=20261130-foto';
import { listarNovidades, htmlPorMes, rpcNovidades, faltaSQL } from './novidades.js?v=20261218-novidades';

const publico = document.querySelector('script[data-publico]').dataset.publico;
const aviso = document.querySelector('#carregando');
const mostrar = (texto, tipo = 'info') => { aviso.textContent = texto; aviso.className = `aviso aviso-${tipo}`; aviso.hidden = false; };

async function iniciar() {
  if (!configurado) return mostrar('O login ainda está sendo configurado. Volte em breve.');
  if (!(await sessaoAtual())) return location.replace(`entrar.html?voltar=${publico === 'equipe' ? 'novidades-equipe.html' : 'novidades.html'}`);
  if (publico === 'equipe' && !(await rpcNovidades('sou_da_equipe'))) return mostrar('Esta página é só da equipe e das especialistas do Entre Estrelas.');
  const lista = await listarNovidades({ publico, situacao: 'publicada' });
  if (!lista.length) return mostrar('Ainda não há novidades por aqui. Em breve, a gente conta o que mudou.');
  // A visita só é guardada depois que a lista chegou. Se falhar, a página abre do mesmo jeito.
  const desde = await rpcNovidades('marcar_novidades_vistas', { p_publico: publico }).catch(() => null);
  document.querySelector('#novidades').innerHTML = htmlPorMes(lista, { desde });
  document.querySelector('#assinatura').hidden = false;
  aviso.hidden = true;
}
iniciar().catch((erro) => {
  console.error(erro);
  mostrar(faltaSQL(erro) ? 'As novidades estão chegando. Volte em breve.' : 'Não foi possível carregar as novidades agora. Atualize a página em alguns minutos.', faltaSQL(erro) ? 'info' : 'erro');
});
