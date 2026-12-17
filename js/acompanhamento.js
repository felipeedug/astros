// Horas de Acompanhamento: agenda das especialistas (supabase/085).
// Funções usadas pela Minha área (js/minhas-horas.js), pela agenda da especialista
// (agenda-especialista.html) e pelo Painel (js/acompanhamento-admin.js).
// Todos os horários aparecem no horário de Brasília, seja qual for o fuso do aparelho.
import { supabase, escapar, sessaoAtual } from './portal.js?v=20261130-foto';

export { supabase, escapar };
const FUSO = 'America/Sao_Paulo';

function falha(error, texto) {
  if (!error) return;
  // As mensagens das funções do banco já vêm em português, prontas para mostrar
  const msg = error.message || '';
  if (/does not exist|schema cache|Could not find the function/i.test(msg)) throw new Error('A agenda ainda não foi ativada no banco (falta rodar o SQL 085).');
  throw new Error(msg && !/^(fetch|Failed|JWT)/i.test(msg) ? msg : texto);
}
const rpc = async (nome, args, texto = 'Não foi possível carregar. Tente de novo.') => {
  const { data, error } = await supabase.rpc(nome, args);
  falha(error, texto);
  return data;
};

// ---------- Datas no horário de Brasília ----------
// "qui., 18/12" · "quinta-feira, 18 de dezembro" · "14h" / "14h30"
export const diaCurto = (iso) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: FUSO, weekday: 'short', day: '2-digit', month: '2-digit' });
export const diaLongo = (iso) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: FUSO, weekday: 'long', day: 'numeric', month: 'long' });
export const dataSimples = (iso) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: FUSO });
export function hora(iso) {
  const [h, m] = new Date(iso).toLocaleTimeString('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' }).split(':');
  return `${Number(h)}h${m === '00' ? '' : m}`;
}
export const quando = (iso) => `${diaLongo(iso)}, às ${hora(iso)}`;
// Chave do dia em Brasília (AAAA-MM-DD), para agrupar horários
export const chaveDia = (iso) => new Date(iso).toLocaleDateString('en-CA', { timeZone: FUSO });
// Data (AAAA-MM-DD) + hora (HH:MM) digitadas, no horário de Brasília → ISO. O Brasil não tem horário de verão desde 2019.
export const deBrasilia = (dia, horaMin) => new Date(`${dia}T${horaMin}:00-03:00`).toISOString();
export const hojeEmBrasilia = () => chaveDia(new Date().toISOString());
export const somarDias = (dia, n) => { const d = new Date(`${dia}T12:00:00-03:00`); d.setUTCDate(d.getUTCDate() + n); return chaveDia(d.toISOString()); };
export const textoHoras = (n) => { const v = Number(n); return `${v.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${v === 1 ? 'hora' : 'horas'}`; };
export const fimDoEncontro = (e) => new Date(new Date(e.inicio).getTime() + (e.duracao_min || 60) * 60000);

export const SITUACAO = {
  marcado: 'Marcado', aconteceu: 'Aconteceu', faltou: 'A pessoa não veio', desmarcado: 'Desmarcado'
};

// ---------- Avisos por e-mail (nunca travam a tela) ----------
export async function avisarEncontro(id, evento) {
  try {
    const { data, error } = await supabase.functions.invoke('email-encontro', { body: { id, evento } });
    if (error) { console.warn('Aviso por e-mail não enviado:', error); return null; }
    return data;
  } catch (e) { console.warn('Aviso por e-mail não enviado:', e); return null; }
}

// ---------- Quem comprou ----------
export const minhasHoras = () => rpc('minhas_horas');
export const meusEncontros = () => rpc('meus_encontros');
export const especialistasParaAgendar = () => rpc('especialistas_para_agendar');
export const horariosDisponiveis = (especialista, dias = 45) =>
  rpc('horarios_disponiveis', { p_especialista: especialista, p_dias: dias }).then((l) => (l || []).map((x) => x.inicio));
export async function marcarEncontro(especialista, inicio) {
  const id = await rpc('marcar_encontro', { p_especialista: especialista, p_inicio: inicio }, 'Não foi possível marcar. Tente de novo.');
  avisarEncontro(id, 'marcado');
  return id;
}
export async function desmarcarEncontro(id, motivo = null) {
  const r = await rpc('desmarcar_encontro', { p_id: id, p_motivo: motivo }, 'Não foi possível desmarcar. Tente de novo.');
  avisarEncontro(id, 'desmarcado');
  return r;
}

// ---------- Especialista ----------
export const souEspecialista = async () => {
  if (!(await sessaoAtual().catch(() => null))) return false;
  const { data, error } = await supabase.rpc('sou_especialista');
  return !error && data === true;
};
export const agendaDaEspecialista = (desde) => rpc('agenda_da_especialista', desde ? { p_desde: desde } : {});
export const registrarEncontro = (id, situacao) => rpc('registrar_encontro', { p_id: id, p_situacao: situacao }, 'Não foi possível registrar.');
export const salvarLinkEncontro = (id, link) => rpc('salvar_link_encontro', { p_id: id, p_link: link }, 'Não foi possível salvar o link.');
export const salvarMinhaSala = (link) => rpc('salvar_minha_sala', { p_link: link }, 'Não foi possível salvar o link.');
export async function meuCadastroDeEspecialista() {
  const { data, error } = await supabase.from('especialistas').select('cliente_id, nome_apresentacao, sobre, frase, foto_url, link_sala, atende').maybeSingle();
  falha(error, 'Não foi possível carregar o seu cadastro de especialista.');
  return data;
}
export async function meusHorariosLivres(especialistaId) {
  const { data, error } = await supabase.from('horarios_livres').select('id, inicio, duracao_min')
    .eq('especialista_id', especialistaId).gte('inicio', new Date(Date.now() - 12 * 3600000).toISOString()).order('inicio');
  falha(error, 'Não foi possível carregar os seus horários.');
  return data || [];
}
export async function abrirHorarios(especialistaId, janelas) {
  const { error } = await supabase.from('horarios_livres').insert(janelas.map((j) => ({ especialista_id: especialistaId, ...j })));
  falha(error, 'Não foi possível abrir os horários.');
}
export async function tirarHorario(id) {
  const { error } = await supabase.from('horarios_livres').delete().eq('id', id);
  falha(error, 'Não foi possível tirar o horário.');
}

// ---------- Administração ----------
export const admEspecialistas = () => rpc('adm_especialistas');
export const admSalvarEspecialista = ({ email, nome, sobre, frase, foto_url, atende, ordem }) =>
  rpc('adm_salvar_especialista', { p_email: email, p_nome: nome, p_sobre: sobre, p_frase: frase || null, p_foto_url: foto_url, p_atende: atende, p_ordem: ordem ?? 100 }, 'Não foi possível salvar.');
// Check "Especialista" do Editar cadastro (supabase/086): cria com a foto, a bio e a frase do Quem somos, se ainda não existir
export const admMarcarEspecialista = (clienteId, atende) =>
  rpc('adm_marcar_especialista', { p_cliente: clienteId, p_atende: atende }, 'Não foi possível mudar o check de especialista.');
// Bio em parágrafos (separados por linha em branco)
export const paragrafos = (texto) => String(texto || '').split(/\n\s*\n/).filter((p) => p.trim()).map((p) => `<p>${escapar(p.trim())}</p>`).join('');
export const admEncontros = (de, ate) => rpc('adm_encontros', { p_de: de, p_ate: ate });
export const admHorasDoMes = (mes) => rpc('adm_horas_do_mes', { p_mes: mes });
// Foto da especialista: quadrado leve (o mesmo preparo da foto de perfil), em fotos/especialistas/<id>-<hora>.webp
export async function admEnviarFotoEspecialista(clienteId, blob) {
  const caminho = `especialistas/${clienteId}-${Date.now()}.${blob.type === 'image/jpeg' ? 'jpg' : 'webp'}`;
  const { error } = await supabase.storage.from('fotos').upload(caminho, blob, { contentType: blob.type, upsert: true });
  falha(error, 'Não foi possível enviar a foto.');
  return supabase.storage.from('fotos').getPublicUrl(caminho).data.publicUrl;
}

// Iniciais para quando não há foto
export const iniciais = (nome) => String(nome || '?').split(/\s+/).filter(Boolean).map((p) => p[0]).slice(0, 2).join('').toUpperCase();
export const fotoOuIniciais = (url, nome, classe = 'esp-foto') => url
  ? `<img class="${classe}" src="${escapar(url)}" alt="" loading="lazy">`
  : `<span class="${classe} ${classe}--iniciais" aria-hidden="true">${escapar(iniciais(nome))}</span>`;
