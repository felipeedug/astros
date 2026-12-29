// Inspira e Ação são sobre a mensagem, não sobre quem grava (Felipe, 29/12/2026): qualquer colunista pode gravar as duas.
// Inspira = um convite para olhar para dentro. Ação = um passo para fazer agora.
// Vale o nome da série ("Inspira com a Jussara", "Ação da Ana Lia"); sem ele, o modelo de roteiro da série.
export const MODELOS = { inspira: ['produto', 'convite', 'reflexao'], acao: ['bom-dia', 'semana'] };
export function grupoDoVideo(v) {
  const nome = String(v.serie || '').trim();
  if (/^inspira(?!\p{L})/iu.test(nome)) return 'inspira';
  if (/^aç[ãa]o(?!\p{L})/iu.test(nome)) return 'acao';
  return Object.keys(MODELOS).find((g) => MODELOS[g].includes(v.modelo)) || null;
}
