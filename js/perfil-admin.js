// Painel → Editar cadastro: perfil público da pessoa (supabase/087) e check "Especialista" (supabase/086).
// O perfil (nome, cargo, selo, foto, bio, frase, redes) alimenta o Quem somos (js/quem-somos.js)
// e a lista de especialistas das Horas de Acompanhamento.
// Só a especialista (quem atende) precisa de foto, bio e frase, porque a pessoa escolhe com quem marcar; o banco também exige.
// Para parceira é opcional: sem foto e bio, ela só não aparece no Quem somos.
// Este módulo só acrescenta ao diálogo do Painel: quem salva o resto do cadastro continua sendo o admin.html.
import { ajustarFoto } from './ajustar-foto.js?v=20261230';
import { supabase, escapar, fotoOuIniciais, admEspecialistas, admMarcarEspecialista } from './acompanhamento.js?v=20261217';
import { admDefinirPagina, enderecoDaPagina, paraEndereco } from './paginas-especialistas.js?v=20261218';

const dialogo = document.querySelector('#dialogo-editar');
const $ = (s) => document.querySelector(s);
let clienteId = null;
let perfil = null;          // o que está no banco (null = ainda não tem)
let especialistaAntes = false;
let socioAntes = null;     // marcação Sócio(a) do Entre Estrelas (supabase/118); null = não deu para ler, então não mexe
let fotoNova = null;        // foto escolhida agora, enviada ao salvar
let fotoOriginal = null;    // { arquivo, posicao }: para reabrir o ajuste da foto escolhida agora
let carregando = null;      // promessa do carregamento do perfil
let pagina = null;          // página própria (supabase/104); null = nunca teve
// O nome se digita uma vez só, no cadastro: "Nome no site" e "Quem disse a frase" acompanham
// enquanto forem iguais. Quem escreve algo diferente em um deles fica com o que escreveu.
let nomeSegue = false;      // "Nome no site" acompanha o "Nome completo"
let autorSegue = false;     // "Quem disse a frase" acompanha o "Nome no site"

const css = `
.perfil-publico { margin: .4rem 0 1rem; padding: .7rem .9rem; border: 1px solid var(--linha); border-radius: 12px; background: #FBF7EE; }
.perfil-publico summary { cursor: pointer; font-weight: 700; }
.perfil-publico summary span { font-weight: 400; font-size: .82rem; }
.perfil-publico textarea { width: 100%; font: inherit; padding: .5rem; border: 1px solid var(--linha); border-radius: 8px; }
.perfil-publico .esp-foto { width: 64px; height: 64px; border-radius: 50%; object-fit: cover; border: 2px solid #F0C75E; display: block; }
.perfil-publico .esp-foto--iniciais { display: grid; place-items: center; background: #1E3A5F; color: #F0C75E; font: 700 1.1rem 'Playfair Display', serif; }
.perfil-publico .faltando { outline: 2px solid #D98C7A; outline-offset: 1px; }
#dialogo-editar select { width: 100%; max-width: 100%; min-width: 0; text-overflow: ellipsis; } /* opções compridas não alargam o diálogo */
`;

const aviso = (texto, tipo = 'erro') => { const el = $('#perfil-aviso'); el.textContent = texto; el.className = `aviso aviso-${tipo}`; el.hidden = !texto; };

// Redes: "https://..." ou "@perfil | https://..." (uma por linha) ⇄ [{ url, texto }]
function textoDaRede(url) {
  const m = url.match(/(?:instagram\.com|tiktok\.com)\/(@?[\w.]+)/i);
  if (m) return m[1].startsWith('@') ? m[1] : `@${m[1]}`;
  return url.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '');
}
const redesParaTexto = (redes) => (redes || []).map((r) => (r.texto && r.texto !== textoDaRede(r.url) ? `${r.texto} | ${r.url}` : r.url)).join('\n');
function textoParaRedes(texto) {
  return String(texto || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
    const [a, b] = l.includes('|') ? l.split('|').map((x) => x.trim()) : [null, l];
    if (!/^https:\/\//.test(b)) throw new Error(`Rede inválida: "${l}". O link precisa começar com https://`);
    return { url: b, texto: a || textoDaRede(b) };
  });
}

const ehParceira = () => Boolean($('#editar-parceiro')?.checked && $('#editar-tipo-parceiro')?.value !== 'canal');
const precisaDePerfil = () => Boolean($('#editar-especialista')?.checked);
function desenharFoto() {
  const url = fotoNova ? URL.createObjectURL(fotoNova) : perfil?.foto_url;
  $('#perfil-previa').innerHTML = fotoOuIniciais(url, $('#perfil-nome').value || '?');
}
// Abre o ajuste (mover e aproximar). Cancelar mantém a foto que estava
async function ajeitarFoto(arquivo, posicao) {
  try {
    const pronta = await ajustarFoto(arquivo, posicao);
    if (!pronta) return;
    fotoNova = pronta.blob;
    fotoOriginal = { arquivo, posicao: pronta.posicao };
    $('#perfil-ajeitar').hidden = false;
    desenharFoto();
    $('#perfil-previa').classList.remove('faltando');
    aviso('');
  } catch { aviso('Não foi possível ler esta imagem. Tente outra (JPG ou PNG).'); }
}
const valor = (s) => $(s).value.trim();
function verOQueAcompanha() {
  nomeSegue = !valor('#perfil-nome') || valor('#perfil-nome') === valor('#editar-nome');
  // Sem autor numa frase que já estava salva: pode ser de propósito, então não preenche
  autorSegue = valor('#perfil-frase-autor') ? valor('#perfil-frase-autor') === valor('#perfil-nome') : !valor('#perfil-frase');
}
function acompanharNome() {
  if (nomeSegue) $('#perfil-nome').value = valor('#editar-nome');
  if (autorSegue) $('#perfil-frase-autor').value = valor('#perfil-frase') ? valor('#perfil-nome') : '';
  if (!fotoNova && !perfil?.foto_url) desenharFoto();
}
function desenharPagina() {
  const ligada = $('#pagina-situacao').value !== 'desligada';
  $('#pagina-endereco-rotulo').hidden = !ligada;
  if (ligada && !$('#pagina-endereco').value) $('#pagina-endereco').value = paraEndereco($('#perfil-nome').value.trim().split(/\s+/)[0]);
  $('#pagina-links').hidden = !pagina;
  if (pagina) $('#pagina-links').innerHTML = `<a href="${enderecoDaPagina(pagina.endereco)}" target="_blank" rel="noopener">Ver a página</a> · <a href="minha-pagina.html?de=${encodeURIComponent(clienteId)}" target="_blank" rel="noopener">Editar os textos</a>`;
}
function atualizarResumo() {
  const obrigatorio = precisaDePerfil();
  $('#perfil-resumo').textContent = obrigatorio ? '· obrigatório para especialista' : ehParceira() ? '· opcional: sem foto e bio, só não aparece no Quem somos' : perfil ? '' : '· opcional';
  if (obrigatorio) $('#perfil-detalhes').open = true;
}

async function abrir(id) {
  clienteId = id; perfil = null; fotoNova = null; fotoOriginal = null; $('#perfil-ajeitar').hidden = true; nomeSegue = false; autorSegue = false; aviso('');
  document.querySelectorAll('.perfil-publico .faltando').forEach((el) => el.classList.remove('faltando'));
  ['#perfil-nome', '#perfil-cargo', '#perfil-selo', '#perfil-sobre', '#perfil-frase', '#perfil-frase-autor', '#perfil-redes'].forEach((s) => { $(s).value = ''; });
  $('#perfil-ordem').value = 100; $('#perfil-quem-somos').checked = true; $('#perfil-foto').value = '';
  $('#editar-especialista').checked = false;
  socioAntes = null; $('#editar-socio').checked = false; $('#editar-socio').disabled = true;
  $('#perfil-detalhes').open = false;
  pagina = null; $('#pagina-situacao').value = 'desligada'; $('#pagina-endereco').value = ''; desenharPagina();
  carregando = (async () => {
    const [{ data: perfis, error }, especialistas, { data: paginaDoBanco }, casa] = await Promise.all([
      supabase.rpc('adm_perfil', { p_cliente: id }),
      admEspecialistas().catch(() => []),
      supabase.from('paginas_especialistas').select('endereco, situacao').eq('cliente_id', id).maybeSingle(),
      Promise.resolve(supabase.rpc('adm_e_socio', { p_cliente: id })).catch(() => null)
    ]);
    if (error) throw new Error(/adm_perfil|schema cache|does not exist/i.test(error.message) ? 'O perfil público ainda não foi ativado no banco (falta rodar o SQL 087).' : error.message);
    if (clienteId !== id) return; // abriram outro cadastro no meio do caminho
    perfil = perfis?.[0] || null;
    if (typeof casa?.data === 'boolean') { socioAntes = casa.data; $('#editar-socio').checked = socioAntes; $('#editar-socio').disabled = false; }
    especialistaAntes = Boolean((especialistas || []).find((s) => s.cliente_id === id)?.atende);
    $('#editar-especialista').checked = especialistaAntes;
    $('#perfil-nome').value = perfil?.nome || $('#editar-nome').value.trim();
    $('#perfil-cargo').value = perfil?.cargo || '';
    $('#perfil-selo').value = perfil?.selo || '';
    $('#perfil-sobre').value = perfil?.sobre || '';
    $('#perfil-frase').value = perfil?.frase || '';
    $('#perfil-frase-autor').value = perfil?.frase_autor || '';
    verOQueAcompanha();
    $('#perfil-redes').value = redesParaTexto(perfil?.redes);
    $('#perfil-ordem').value = perfil?.ordem ?? 100;
    $('#perfil-quem-somos').checked = perfil ? perfil.no_quem_somos : true;
    pagina = paginaDoBanco || null;
    $('#pagina-situacao').value = pagina?.situacao || 'desligada';
    $('#pagina-endereco').value = pagina?.endereco || '';
    desenharFoto();
    desenharPagina();
    atualizarResumo();
  })();
  carregando.catch((e) => aviso(e.message));
}

// O que falta para salvar (vazio = pode salvar)
function faltando() {
  if (!precisaDePerfil()) return [];
  const campos = [['#perfil-nome', 'nome'], ['#perfil-sobre', 'bio'], ['#perfil-frase', 'frase']];
  const falta = campos.filter(([s]) => !$(s).value.trim());
  const semFoto = !fotoNova && !perfil?.foto_url;
  document.querySelectorAll('.perfil-publico .faltando').forEach((el) => el.classList.remove('faltando'));
  falta.forEach(([s]) => $(s).classList.add('faltando'));
  if (semFoto) $('#perfil-previa').classList.add('faltando');
  return [...(semFoto ? ['foto'] : []), ...falta.map(([, n]) => n)];
}
// Algo foi preenchido? (para não criar perfil vazio em quem não precisa)
const temConteudo = () => Boolean(perfil || fotoNova || ['#perfil-cargo', '#perfil-selo', '#perfil-sobre', '#perfil-frase', '#perfil-redes'].some((s) => $(s).value.trim()));

async function enviarFoto(blob) {
  const caminho = `perfis/${clienteId}-${Date.now()}.${blob.type === 'image/jpeg' ? 'jpg' : 'webp'}`;
  const { error } = await supabase.storage.from('fotos').upload(caminho, blob, { contentType: blob.type, upsert: true });
  if (error) throw new Error('Não foi possível enviar a foto.');
  return supabase.storage.from('fotos').getPublicUrl(caminho).data.publicUrl;
}

async function salvar(id) {
  const redes = textoParaRedes($('#perfil-redes').value);
  if (temConteudo() || precisaDePerfil()) {
    const foto = fotoNova ? await enviarFoto(fotoNova) : perfil?.foto_url || null;
    const { error } = await supabase.rpc('adm_salvar_perfil', { p_cliente: id, p_dados: {
      nome: $('#perfil-nome').value, cargo: $('#perfil-cargo').value, selo: $('#perfil-selo').value, foto_url: foto,
      sobre: $('#perfil-sobre').value.replace(/\r/g, ''), frase: $('#perfil-frase').value.replace(/^[“"]+|[”"]+$/g, ''),
      frase_autor: $('#perfil-frase-autor').value, redes, no_quem_somos: $('#perfil-quem-somos').checked,
      ordem: parseInt($('#perfil-ordem').value, 10) || 100
    } });
    if (error) throw new Error(error.message);
  }
  const especialista = $('#editar-especialista').checked;
  if (especialista !== especialistaAntes) await admMarcarEspecialista(id, especialista);
  const socio = $('#editar-socio').checked;
  if (socioAntes !== null && socio !== socioAntes) {
    const { error } = await supabase.rpc('adm_marcar_socio', { p_cliente: id, p_ligar: socio });
    if (error) throw new Error(error.message);
  }
  const situacao = $('#pagina-situacao').value;
  const endereco = paraEndereco($('#pagina-endereco').value);
  if (situacao !== (pagina?.situacao || 'desligada') || (situacao !== 'desligada' && endereco !== pagina?.endereco)) await admDefinirPagina(id, situacao, endereco);
  document.dispatchEvent(new CustomEvent('perfil-salvo', { detail: { clienteId: id } }));
}

function iniciar() {
  if (!dialogo || !$('#perfil-detalhes')) return;
  const estilo = document.createElement('style');
  estilo.textContent = css;
  document.head.append(estilo);

  // Antes do Painel abrir o diálogo, descobre de quem é o cadastro
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-acao="editar"]');
    if (b) abrir(b.dataset.id);
  }, true);

  ['#editar-parceiro', '#editar-tipo-parceiro', '#editar-especialista'].forEach((s) => $(s)?.addEventListener('change', atualizarResumo));
  $('#pagina-situacao').addEventListener('change', desenharPagina);
  $('#editar-nome').addEventListener('input', acompanharNome);
  $('#perfil-frase').addEventListener('input', acompanharNome);
  $('#perfil-nome').addEventListener('input', () => { nomeSegue = false; acompanharNome(); });
  $('#perfil-frase-autor').addEventListener('input', () => { autorSegue = false; });
  $('#perfil-foto').addEventListener('change', (ev) => {
    const arquivo = ev.target.files?.[0];
    ev.target.value = ''; // deixa escolher o mesmo arquivo de novo
    if (arquivo) ajeitarFoto(arquivo);
  });
  $('#perfil-ajeitar').addEventListener('click', () => { if (fotoOriginal) ajeitarFoto(fotoOriginal.arquivo, fotoOriginal.posicao); });

  // "Salvar": confere o perfil antes de o diálogo fechar (se faltar algo, não fecha e não salva nada)
  dialogo.querySelector('form').addEventListener('submit', (ev) => {
    if (ev.submitter?.value !== 'ok') return;
    const falta = faltando();
    let redesOk = true;
    try { textoParaRedes($('#perfil-redes').value); } catch (e) { redesOk = false; aviso(e.message); }
    if (!falta.length && redesOk) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    $('#perfil-detalhes').open = true;
    if (falta.length) aviso(`Para ser especialista (atender com hora marcada), o perfil público precisa de: ${falta.join(', ')}.`);
    $('#perfil-detalhes').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, true);

  dialogo.addEventListener('close', async () => {
    if (dialogo.returnValue !== 'ok' || !clienteId) return;
    const id = clienteId;
    try { await carregando; await salvar(id); }
    catch (e) { alert(`O perfil público não foi salvo: ${e.message}`); }
  });
}
iniciar();
