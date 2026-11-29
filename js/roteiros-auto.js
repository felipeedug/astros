// Roteiros automáticos das séries de vídeo (tela gravacoes.html).
//   'bom-dia'  → Bom dia, comunidade (segunda a sexta, para o grupo de Avisos do WhatsApp)
//   'semana'   → A semana em um minuto (segunda, para Instagram, TikTok e Shorts)
//   'reflexao' → Reflexão da semana (quinta, para Instagram, TikTok e Shorts)
// O roteiro já vem com o filtro do dia, o momento do ciclo, os eventos da agenda,
// os aniversariantes do dia e uma frase do banco abaixo. Quem grava só ajusta.
import { FILTROS, FASES, filtroEm, faseEm } from './hoje.js?v=20261130-amostra';

export const MODELOS_AUTO = {
  'bom-dia': 'Bom dia, comunidade (WhatsApp)',
  semana: 'A semana em um minuto (redes)',
  reflexao: 'Reflexão da semana (redes)'
};

// Frases de autoconhecimento (texto próprio do Entre Estrelas). Uma por dia, sem repetir em seguida.
export const FRASES = [
  'Conhecer a si mesmo é o começo de qualquer mudança que dura.',
  'Você não precisa ter todas as respostas hoje. Só precisa da próxima pergunta certa.',
  'O que te incomoda no outro costuma ter algo a dizer sobre você.',
  'Descansar também é seguir em frente.',
  'Seus talentos não pedem licença: pedem espaço.',
  'Nem todo dia é dia de colher. Alguns são de regar.',
  'Quem se escuta, erra menos o caminho.',
  'Mudar de ideia também é crescer.',
  'O que você repete todo dia diz mais sobre você do que o que você promete.',
  'Gentileza começa pelo jeito como você fala consigo.',
  'Você não é o seu pior dia.',
  'Coragem é dar o passo mesmo com o coração acelerado.',
  'Limite não é muro: é porta com fechadura, e a chave é sua.',
  'Às vezes, o que parece atraso é preparo.',
  'Ninguém nasce pronto. A gente vai ficando.',
  'Respeitar o próprio ritmo também é disciplina.',
  'O autoconhecimento não muda quem você é: muda o que você faz com isso.',
  'Pedir ajuda é um ato de inteligência, não de fraqueza.',
  'O que te tira a paz não merece o seu tempo.',
  'Escolher também é renunciar. E está tudo bem.',
  'A forma como você atende o outro revela como você se trata.',
  'Seu valor não depende da aprovação de ninguém.',
  'Tem fase de plantar, de cuidar e de colher. Saiba em qual você está.',
  'A pressa é inimiga do que é feito com alma.',
  'Toda emoção traz um recado. Escute antes de reagir.',
  'Você pode recomeçar quantas vezes precisar.',
  'Clareza vem depois do silêncio.',
  'O que você evita sentir acaba guiando as suas escolhas.',
  'Cuidar de si não é egoísmo: é responsabilidade.',
  'Grandes mudanças são feitas de pequenos dias bem vividos.',
  'Quem conhece os próprios gatilhos ganha liberdade de escolha.',
  'Seja a pessoa que você gostaria de encontrar hoje.',
  'Vulnerabilidade é a coragem de ser visto como se é.',
  'O mesmo céu que muda todo dia também te convida a mudar.',
  'Não carregue hoje o peso que é de amanhã.',
  'Agradecer muda o lugar de onde você olha.',
  'Comparar é o jeito mais rápido de esquecer quem você é.',
  'O seu jeito de ser é a sua contribuição para o mundo.',
  'Errar faz parte de aprender a acertar do seu jeito.',
  'Antes de responder, respire. Antes de decidir, escute.',
  'Você atrai mais quando é inteiro do que quando é perfeito.',
  'O que é seu encontra o caminho até você.',
  'Saber dizer não é proteger o seu sim.',
  'Hoje é um bom dia para se tratar com carinho.',
  'Quando você se entende, o outro deixa de ser ameaça.',
  'Pequenas pausas evitam grandes cansaços.',
  'Toda relação é um espelho: olhe com curiosidade, não com medo.',
  'O que você planta em silêncio também floresce.',
  'Seus desafios mostram onde estão os seus maiores aprendizados.',
  'Acolher o próprio cansaço também é sabedoria.',
  'Viver no seu tempo é diferente de viver atrasado.',
  'Quem você é hoje já é suficiente para dar o próximo passo.',
  'A escuta verdadeira é um presente raro: ofereça.',
  'Encerrar um ciclo é abrir espaço para o novo.',
  'O seu propósito se revela no caminho, não antes dele.',
  'Ser leve não é ser raso.',
  'Tudo o que você aprende sobre si muda o jeito como você ama.',
  'A melhor versão de você é a mais verdadeira.',
  'Não é sobre controlar o dia: é sobre como você atravessa ele.',
  'Você é feito de estrelas. Brilhe sem pedir desculpas.'
];

const dataLonga = (dia) => {
  const [a, m, d] = dia.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
};
const meioDia = (dia) => { const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d, 12); };
const frasePara = (dia) => {
  const [a, m, d] = dia.split('-').map(Number);
  const n = Math.round(Date.UTC(a, m - 1, d) / 86400000);
  return FRASES[((n % FRASES.length) + FRASES.length) % FRASES.length];
};
const nomes = (lista) => (lista.length <= 1 ? lista.join('') : `${lista.slice(0, -1).join(', ')} e ${lista.at(-1)}`);
const primeiro = (nome) => String(nome || '').trim().split(/\s+/)[0];

// Eventos da agenda num período (dias a partir de `dia`)
function eventosDe(eventos, dia, dias) {
  const ini = meioDia(dia); ini.setHours(0, 0, 0, 0);
  const fim = new Date(ini.getTime() + dias * 86400000);
  return (eventos || []).filter((e) => { const t = new Date(e.inicio); return t >= ini && t < fim; })
    .map((e) => {
      const t = new Date(e.inicio);
      const quando = t.toLocaleDateString('pt-BR', { weekday: 'long' }) + ', às ' + t.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }).replace(':00', 'h');
      return `${quando.charAt(0).toUpperCase()}${quando.slice(1)}: ${e.titulo}${e.apresentadora ? `, com ${e.apresentadora}` : ''}`;
    });
}
// Aniversariantes de um dia (lista de { nome, data_nascimento })
function aniversariantesDe(aniversariantes, dia) {
  const [, m, d] = dia.split('-');
  return (aniversariantes || []).filter((p) => p.data_nascimento?.slice(5) === `${m}-${d}`).map((p) => primeiro(p.nome)).filter(Boolean);
}

// ceu: { mudancas, fases } de carregarCeu(); dados: { eventos, aniversariantes }
export function roteiroAutomatico(modelo, dia, ceu, dados = {}) {
  const instante = meioDia(dia);
  const filtro = ceu ? filtroEm(ceu.mudancas, instante).atual?.filtro : null;
  const fase = ceu ? faseEm(ceu.fases, instante) : null;
  const ehSegunda = instante.getDay() === 1;

  if (modelo === 'bom-dia') {
    const eventos = eventosDe(dados.eventos, dia, ehSegunda ? 7 : 3);
    const aniver = aniversariantesDe(dados.aniversariantes, dia);
    return [
      `ABERTURA:\n"Bom dia, Entre Estrelas! Hoje é ${dataLonga(dia)}."`,
      filtro ? `O DIA:\n"Hoje é dia de usar o filtro do ${filtro.voce}: ${filtro.comoEsta.charAt(0).toLowerCase()}${filtro.comoEsta.slice(1)} ${filtro.dica}"` : '',
      fase && (ehSegunda || fase.desde && Math.abs(fase.desde - instante) < 36 * 3600000) ? `O MOMENTO:\n"Estamos no ${fase.periodo.toLowerCase()}. ${fase.dica}"` : '',
      `RECADOS:\n${eventos.length ? eventos.map((e) => `"${e}."`).join('\n') : '"[Algum recado para a comunidade hoje?]"'}`,
      aniver.length ? `ANIVERSÁRIO:\n"Hoje é aniversário de ${nomes(aniver)}! Parabéns, que o novo ciclo ${aniver.length > 1 ? 'de vocês' : 'seu'} seja lindo. 💛"` : '',
      `FRASE DO DIA:\n"${frasePara(dia)}"`,
      'DESPEDIDA:\n"Um ótimo dia para você, e se cuida. Até amanhã!"'
    ].filter(Boolean).join('\n\n');
  }

  if (modelo === 'semana') {
    const fim = new Date(instante.getTime() + 7 * 86400000);
    const mudancas = ceu ? ceu.mudancas.filter((m) => m.entra >= new Date(instante.getTime() - 12 * 3600000) && m.entra < fim) : [];
    const filtrosDaSemana = [filtro, ...mudancas.map((m) => m.filtro)].filter(Boolean)
      .filter((f, i, l) => l.findIndex((x) => x.voce === f.voce) === i).map((f) => f.voce);
    return [
      'GANCHO (3 segundos):\n"Como vai ser a sua semana? Vem que eu te conto em um minuto."',
      fase ? `O MOMENTO:\n"Estamos no ${fase.periodo.toLowerCase()}. ${fase.dica}"` : '',
      filtrosDaSemana.length ? `OS FILTROS DA SEMANA:\n"Nesta semana, você vai precisar ser ${nomes(filtrosDaSemana.map((v) => v.toLowerCase()))}. Cada dia pede um jeito diferente de receber as pessoas."` : '',
      'A REFLEXÃO:\n"[Uma pergunta para a semana: o que você quer plantar, cuidar ou encerrar?]"',
      `FRASE:\n"${frasePara(dia)}"`,
      'CHAMADA:\n"A dica de todo dia está em entreestrelas.com/hoje. Boa semana!"'
    ].filter(Boolean).join('\n\n');
  }

  if (modelo === 'reflexao') {
    return [
      `GANCHO (3 segundos):\n"${frasePara(dia)}"`,
      'A REFLEXÃO:\n"[Conte uma situação real ou um trecho de live que explique essa frase. Fale com uma pessoa só, como numa conversa.]"',
      'NA PRÁTICA:\n"[Uma ação pequena e concreta para a pessoa fazer hoje.]"',
      'PERGUNTA:\n"[Uma pergunta para a pessoa responder nos comentários.]"',
      'CHAMADA:\n"Me conta nos comentários. E a dica de todo dia está em entreestrelas.com/hoje."'
    ].join('\n\n');
  }
  return '';
}
