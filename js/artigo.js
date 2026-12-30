// Página de um artigo (artigos/<nome>/): curtir, comentar e compartilhar. O texto já vem pronto no HTML.
import { supabase, EMOJIS, reacoesDosArtigos, reagirAoArtigo } from './paginas-especialistas.js?v=20261229-artigos';
import { configurarVideos, ligarVideos } from './video-comunidade.js?v=20261228-curtir';

const artigo = document.querySelector('[data-artigo]');
const { artigo: id, endereco } = artigo.dataset;
const volta = `publicacoes.html#texto-${id}`;
configurarVideos({ supabase, base: '../../', voltar: volta });

// Abre a lista de aplicativos do celular; onde isso não existe, copia o link
artigo.querySelector('[data-compartilhar]').addEventListener('click', async (e) => {
  const aviso = e.currentTarget.firstElementChild;
  const url = document.querySelector('link[rel="canonical"]').href, title = artigo.querySelector('h1').textContent;
  if (navigator.share) { try { await navigator.share({ title, text: title, url }); return; } catch (erro) { if (erro.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); aviso.textContent = 'Link copiado: é só colar'; setTimeout(() => { aviso.textContent = 'Compartilhar'; }, 4000); }
  catch { prompt('Copie o link do artigo:', url); }
});

const conversa = artigo.querySelector('.n-conversa');
const reacoes = await reacoesDosArtigos(endereco).catch(() => null);
if (reacoes) {
  conversa.hidden = false;
  ligarVideos(conversa);
  const botoes = conversa.querySelector('.n-reacoes'), dica = conversa.querySelector('.n-dica');
  let r = reacoes.get(id) || { total: {}, minha: null }, salvando = false;
  const desenhar = () => {
    botoes.innerHTML = EMOJIS.map(([c, emoji, nome]) => `<button type="button" data-emoji="${c}" aria-pressed="${r.minha === c}"><span aria-hidden="true">${emoji}</span> ${nome}${r.total[c] ? ` <b>${r.total[c]}</b>` : ''}</button>`).join('');
  };
  desenhar();
  // Um toque marca, outro tira, outro emoji troca
  botoes.addEventListener('click', async (e) => {
    const c = e.target.closest('[data-emoji]')?.dataset.emoji;
    if (!c || salvando) return;
    salvando = true;
    const antes = r, novo = r.minha === c ? null : c, total = { ...r.total };
    if (r.minha) total[r.minha] -= 1;
    if (novo) total[novo] = (total[novo] || 0) + 1;
    r = { ...r, total, minha: novo };
    desenhar();
    botoes.querySelector(`[data-emoji="${c}"]`).focus({ preventScroll: true });
    try {
      await reagirAoArtigo(id, novo);
      const entrou = Boolean((await supabase.auth.getSession()).data?.session);
      dica.hidden = !novo || entrou;
      dica.innerHTML = `Que bom! Já faz parte da comunidade? <a href="../../entrar.html?voltar=${encodeURIComponent(volta)}">Entre na sua conta</a> e curta de novo: vale pontos na sua Jornada.`;
    } catch (erro) { r = antes; desenhar(); dica.textContent = erro.message; dica.hidden = false; }
    salvando = false;
  });
}

// Só para a equipe: o atalho que transforma este artigo em posts
const { data: entrada } = await supabase.auth.getSession();
if (entrada?.session) {
  const { data: eu } = await supabase.from('clientes').select('papel, parceiro').eq('user_id', entrada.session.user.id).maybeSingle();
  if (eu?.papel === 'admin' || eu?.parceiro) artigo.querySelector('[data-compartilhar]').insertAdjacentHTML('afterend', ` <a class="botao" href="../../posts.html?artigo=${encodeURIComponent(id)}">✨ Transformar em posts</a>`);
}
