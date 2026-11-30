// Roteiros automáticos das séries de vídeo (tela gravacoes.html).
//   'bom-dia'  → Ação do dia (segunda: placar da semana passada + metas + ações; terça a sexta: até duas ações por dia)
//   'semana'   → A semana em um minuto (segunda, para Instagram, TikTok e Shorts)
//   'reflexao' → Reflexão da semana (quinta, para Instagram, TikTok e Shorts)
// O roteiro já vem com o filtro do dia, o momento do ciclo, os eventos da agenda,
// os aniversariantes do dia e uma frase do banco abaixo. Quem grava só ajusta.
import { FILTROS, FASES, filtroEm, faseEm } from './hoje.js?v=20261130-amostra';

export const MODELOS_AUTO = {
  'bom-dia': 'Ação do dia (placar e metas na segunda, até duas ações por dia)',
  semana: 'A semana em um minuto (redes)',
  reflexao: 'Reflexão da semana (redes)',
  produto: 'Convites da Mara: produto e reflexão (2 por semana)',
  convite: 'Convite à reflexão (ex.: Mara)'
};

// Convites à reflexão ("Eu convido você hoje a…"), inspirados nos temas das lives e dos produtos.
// [tema, por quê, na prática]
export const CONVITES = [
  ['ressignificar o seu passado', 'O que aconteceu não muda, mas o jeito como você olha para isso pode mudar tudo.', 'Pense numa situação difícil que você viveu e escreva uma coisa que ela te ensinou.'],
  ['olhar para o seu Mapa da Vida', 'Ele mostra talentos e caminhos que às vezes a gente esquece no dia a dia.', 'Abra o seu Mapa da Vida na Minha área e releia a parte que mais tocou você.'],
  ['reconhecer os seus talentos', 'A gente costuma enxergar fácil o talento dos outros e esquecer os nossos.', 'Anote três coisas que você faz bem e que as pessoas costumam elogiar.'],
  ['olhar para as suas raízes', 'Entender de onde você vem ajuda a escolher para onde quer ir.', 'Lembre de uma pessoa da sua família que te ensinou algo importante e agradeça, em pensamento ou de verdade.'],
  ['desacelerar', 'Nem tudo precisa ser resolvido agora. A pressa costuma esconder o que importa.', 'Separe dez minutos hoje para não fazer nada: só respirar e observar.'],
  ['dizer um não', 'Cada sim que você dá para o que não quer é um não para você.', 'Escolha uma coisa pequena que você vem aceitando sem querer e diga não, com gentileza.'],
  ['cuidar de você', 'Você cuida de tanta gente. Quem cuida de você?', 'Faça hoje uma coisa só para você, sem culpa.'],
  ['perceber os seus padrões nas relações', 'Às vezes a gente repete histórias sem perceber.', 'Pense nas suas últimas relações: o que se repete? Só observe, sem se julgar.'],
  ['encerrar um ciclo', 'Para o novo chegar, alguma coisa precisa sair.', 'Escolha algo que já não faz sentido (um hábito, um objeto, uma conversa pendente) e dê um fim.'],
  ['começar algo pequeno', 'Grandes mudanças começam com um passo que cabe no seu dia.', 'Escolha uma coisa nova e faça por cinco minutos hoje.'],
  ['agradecer', 'A gratidão muda o lugar de onde você olha para a vida.', 'Antes de dormir, anote três coisas boas do seu dia.'],
  ['pedir ajuda', 'Ninguém precisa dar conta de tudo sozinho.', 'Pense em algo que está pesado e peça ajuda a uma pessoa de confiança.'],
  ['celebrar uma conquista', 'A gente corre tanto que esquece de comemorar o que já conseguiu.', 'Lembre de uma conquista recente, por menor que seja, e celebre de algum jeito.'],
  ['escutar as suas emoções', 'Toda emoção traz um recado.', 'Quando sentir algo forte hoje, pare e pergunte: o que isso quer me dizer?'],
  ['olhar para o seu ano', 'Antes de planejar o próximo, vale entender o que este ano te ensinou.', 'Escreva o que você leva deste ano e o que quer deixar para trás.'],
  ['perdoar', 'Perdoar não é esquecer: é se libertar de carregar o peso.', 'Pense em alguém (pode ser você) a quem você quer começar a perdoar.'],
  ['encontrar o seu propósito no dia a dia', 'O propósito não está só nas grandes decisões: está no jeito como você vive cada dia.', 'Pergunte a si: o que eu fiz hoje que teve sentido para mim?'],
  ['ser mais gentil com você', 'A voz que mais fala com você é a sua. Como ela tem falado?', 'Troque hoje uma crítica a si por uma frase de incentivo.']
];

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

// Último dia útil do mês: é quando o vídeo lembra de todos os aniversariantes (inclusive os de sábado e domingo)
export function ultimoVideoDoMes(dia) {
  const d = meioDia(dia);
  if (d.getDay() === 0 || d.getDay() === 6) return false;
  const proximo = new Date(d); proximo.setDate(d.getDate() + (d.getDay() === 5 ? 3 : 1));
  return proximo.getMonth() !== d.getMonth();
}
// Os outros aniversariantes do mês (sem os de hoje, que já ganham parabéns à parte)
function outrosDoMes(aniversariantes, dia) {
  return (aniversariantes || []).filter((p) => p.data_nascimento?.slice(5, 7) === dia.slice(5, 7) && p.data_nascimento.slice(5) !== dia.slice(5))
    .sort((a, b) => a.data_nascimento.slice(8).localeCompare(b.data_nascimento.slice(8))).map((p) => primeiro(p.nome)).filter(Boolean);
}

// ----- Recados do "Bom dia": um por dia, em rodízio (edite à vontade; cada roteiro também pode ser ajustado)
// Linhas entre [colchetes] são instruções para quem grava e não entram em "Copiar só a fala".
export const RECADOS = [
  '"Teve algum problema no site? Agora tem o botão Precisa de ajuda, no cantinho da tela. Você escolhe o que aconteceu e a mensagem já chega pra gente no WhatsApp."\n[Na tela: print do botão Precisa de ajuda]',
  '"Sabia que dá para dar o Mapa da Vida de presente? Você compra, recebe um link e manda pelo WhatsApp. A pessoa recebe na hora."\n[Na tela: print do botão Dar de presente]',
  '"Perdeu alguma live? A gravação fica na sua Minha área, com capítulos para você ir direto no trecho que quiser."\n[Na tela: print da gravação na Minha área]',
  '"Todo dia tem uma dica nova em entreestrelas.com/hoje: como o seu público vai estar e o que fazer. Salva aí nos favoritos."\n[Na tela: print da página Hoje]',
  '"Você pode receber as Janelas de Pausa direto na sua agenda do celular. É só entrar no site e clicar em assinar, uma vez só."\n[Na tela: print dos botões de agenda]',
  '"Já entrou na sua Minha área hoje? Lá está tudo o que é seu: o seu mapa, as gravações, a agenda e os presentes."\n[Na tela: print da Minha área]',
  '"Viu a agenda do mês? Entra na Minha área e clica em Quero participar nos encontros que você quer ir. Assim a gente te avisa na hora."\n[Na tela: print da agenda com o botão Quero participar]',
  '"Deixa o seu comentário na página da gravação da live: a gente lê todos e responde."\n[Na tela: print dos comentários na página da gravação]',
  '"Na Minha área você vê quem faz aniversário no mês. Que tal mandar um carinho para alguém da comunidade hoje?"\n[Na tela: print dos aniversariantes]'
];
const PERGUNTAS = [
  'Como você está chegando hoje? Me manda um emoji.',
  'Qual foi a melhor coisa da sua semana até agora?',
  'O que você quer cuidar em você hoje?',
  'Você já usou alguma dica do filtro do dia? Me conta.',
  'Qual palavra resume o seu dia de hoje?',
  'O que você aprendeu sobre você esta semana?',
  'Tem alguma pergunta para a próxima live? Manda aqui.'
];
const indiceDoDia = (dia) => { const [a, m, d] = dia.split('-').map(Number); return Math.round(Date.UTC(a, m - 1, d) / 86400000); };
const recadoDoDia = (dia) => RECADOS[((indiceDoDia(dia) % RECADOS.length) + RECADOS.length) % RECADOS.length];
const perguntaDoDia = (dia) => PERGUNTAS[((indiceDoDia(dia) % PERGUNTAS.length) + PERGUNTAS.length) % PERGUNTAS.length];
// Um produto por semana, em rodízio: primeiro os que estão para chegar (com data), depois os demais
function produtoDaSemana(produtos, dia) {
  const lista = (produtos || []).filter((p) => p.ativo !== false && p.tipo !== 'live')
    .sort((a, b) => (a.status === 'em_breve' ? 0 : 1) - (b.status === 'em_breve' ? 0 : 1) || String(a.previsao || '9999').localeCompare(String(b.previsao || '9999')));
  if (!lista.length) return null;
  const semana = Math.floor(indiceDoDia(dia) / 7);
  return lista[((semana % lista.length) + lista.length) % lista.length];
}
// Boas-vindas uma vez por semana, na sexta: quem entrou de sábado a quinta (só o primeiro nome)
function novosDe(novos, dia) {
  const fim = meioDia(dia); fim.setHours(0, 0, 0, 0);
  if (fim.getDay() !== 5) return [];
  const ini = new Date(fim.getTime() - 7 * 86400000);
  return (novos || []).filter((p) => { const t = new Date(p.criado_em); return t >= ini && t < fim; })
    .map((p) => primeiro(p.nome || '')).filter(Boolean).filter((n, i, l) => l.indexOf(n) === i);
}
// ---------- A semana da Ação do dia
// Segunda: placar da semana passada, metas da semana e ações · terça a sexta: ações do dia.
// Até duas por dia, em equilíbrio: uma para cuidar de quem está com a gente e uma para o Entre Estrelas crescer.
// Na sexta, se houver encontro até segunda, a única ação é o último lembrete dele.
// Cada ação tem: o pedido, o passo a passo, o que aparece na tela e o que dá para contar no placar.
// Para pedir outra coisa (ex.: responder a uma pesquisa), acrescente uma linha aqui ou edite o roteiro do dia.
// CUIDADO: ações boas para a própria pessoa. A semana sempre começa pela primeira que ainda não saiu no rodízio.
const CUIDADO = [
  { faca: 'leia o seu Mapa da Vida', como: 'Ele fica em Minha jornada, na Minha área. Ficou com alguma dúvida? Clique em Precisa de ajuda e mande para a gente.', tela: 'print do Mapa da Vida e do botão Precisa de ajuda', conta: 'dúvidas recebidas sobre o Mapa da Vida' },
  { faca: 'vote na análise que você quer ver primeiro', como: 'Na Minha área, vá em O que vem pela frente e clique em Quero primeiro.', tela: 'print do botão Quero primeiro', conta: 'votos novos' },
  { faca: 'entre na sua Minha área', como: 'É em entreestrelas.com, no botão Entrar, com o seu e-mail. Tudo o que é seu está lá.', tela: 'Entre em entreestrelas.com', conta: 'pessoas que entraram no portal pela primeira vez' },
  { faca: 'coloque a sua foto na Minha área', como: 'Toque no círculo ao lado do seu nome e escolha uma foto. Ela só aparece no Quem somos se você for Membro Fundador e autorizar.', tela: 'print do círculo da foto', conta: 'fotos novas' },
  { faca: 'cadastre os seus dados de nascimento', como: 'É no topo da Minha área, uma vez só. Já cadastrou? Ajude alguém a cadastrar.', tela: 'print do botão Cadastrar meus dados', conta: 'cadastros completos novos' },
  { faca: 'deixe um comentário na gravação de uma live', como: 'Abra a gravação na Minha área e conte qual parte mais tocou você.', tela: 'print dos comentários da gravação', conta: 'comentários nas gravações' },
  { faca: 'conte em uma palavra como está a sua semana', como: 'Escreva nos comentários deste vídeo. A gente quer saber de você.', tela: 'Sua semana em uma palavra', conta: 'comentários no vídeo' },
  { faca: 'entre no grupo dos Fundadores no WhatsApp', como: 'É para quem já é Membro Fundador: só a equipe publica. O convite está no seu e-mail. Não achou? Fale com a gente.', tela: 'Grupo dos Fundadores · o convite está no seu e-mail', conta: 'pessoas novas no grupo dos Fundadores' }
];
// CRESCER: divulgação e vendas. Segunda é sempre o Instagram; os outros dias, em rodízio.
const INSTAGRAM = { faca: 'siga o Entre Estrelas no Instagram e reposte o nosso post de hoje', como: 'Já segue? Então curta, reposte e encaminhe para uma pessoa.', tela: 'Siga · curta · reposte · encaminhe', conta: 'seguidores novos no Instagram', prioridade: true };
const CRESCER = [
  { faca: 'encaminhe este vídeo para uma pessoa', como: 'Pense em alguém que ia gostar e mande agora.', tela: 'Encaminhe para uma pessoa', conta: 'compartilhamentos do vídeo' },
  { faca: 'reposte um post nosso nos seus stories', como: 'Escolha o que mais tocou você e marque o Entre Estrelas.', tela: 'Reposte nos stories e marque a gente', conta: 'stories que marcaram o Entre Estrelas' },
  { faca: 'comente no nosso último post', como: 'Conte o que você achou. O seu comentário ajuda o post a chegar a mais gente.', tela: 'Comente no último post', conta: 'comentários no último post' },
  { faca: 'curta e salve o nosso último post', como: 'É rápido e ajuda mais gente a encontrar o Entre Estrelas.', tela: 'Curta e salve o último post', conta: 'curtidas no último post' }
];
// Presentes de Natal (de 30/11 a 24/12), às quartas, em duas fases:
// até 13/12, o amigo secreto do trabalho e da escola (é antes das férias); depois, a família.
const COMO_PRESENTEAR = 'Não tem frete nem espera: em entreestrelas.com, abra o Mapa da Vida, escolha dar de presente e mande o link pelo WhatsApp.';
const presenteDoDia = (dia) => (dia.slice(5) <= '12-13'
  ? { faca: 'dê autoconhecimento no seu amigo secreto', como: `Vai ter amigo secreto no trabalho ou na escola antes das férias? Autoconhecimento também é presente! ${COMO_PRESENTEAR}`,
    tela: '🤫 Amigo secreto do trabalho e da escola · entreestrelas.com', conta: 'presentes novos' }
  : { faca: 'dê autoconhecimento para alguém da família neste Natal', como: `Pode ser no amigo secreto da família ou na troca de presentes. Autoconhecimento também é presente! ${COMO_PRESENTEAR}`,
    tela: '🎄 Natal em família: autoconhecimento também é presente · entreestrelas.com', conta: 'presentes novos' });
const epocaDePresente = (dia) => dia.slice(5) >= '11-30' && dia.slice(5) <= '12-24';
const MAXIMO_DE_METAS = 3; // no vídeo de segunda: mais do que isso ninguém lembra
const FUSO = 'America/Sao_Paulo';
const diaDe = (data) => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(data));
const somaDias = (dia, n) => { const [a, m, d] = dia.split('-').map(Number); return new Date(Date.UTC(a, m - 1, d + n)).toISOString().slice(0, 10); };
function quandoEvento(e) {
  const t = new Date(e.inicio);
  const p = Object.fromEntries(new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, weekday: 'long', day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(t).map((x) => [x.type, x.value]));
  return `${p.weekday}, dia ${Number(p.day)}/${Number(p.month)}${e.semHora ? '' : `, às ${Number(p.hour)}h${p.minute === '00' ? '' : p.minute}`}`;
}
const semAcento = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function eventosEntre(dados, ini, fim) {
  const agenda = (dados.eventos || []).filter((e) => e.inicio && e.titulo);
  // Vivência com data que ainda não está na Agenda (aí não sabemos o horário)
  const vivencias = (dados.produtos || [])
    .filter((x) => x.tipo === 'vivencia' && x.previsao && !agenda.some((e) => semAcento(e.titulo).includes(semAcento(x.nome))))
    .map((x) => ({ titulo: x.nome, inicio: `${x.previsao}T12:00:00-03:00`, semHora: true }));
  return [...agenda, ...vivencias]
    .filter((e) => { const d = diaDe(e.inicio); return d >= ini && d <= fim; })
    .sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
}

// "É hoje", "É amanhã" ou o dia, contando a partir do dia do vídeo
function chegaQuando(e, dia) {
  const faltam = indiceDoDia(diaDe(e.inicio)) - indiceDoDia(dia);
  const hora = e.semHora ? '' : quandoEvento(e).split(',').at(-1);
  return faltam === 0 ? `É hoje${hora && `,${hora}`}.` : faltam === 1 ? `É amanhã${hora && `,${hora}`}.` : `Vai ser ${quandoEvento(e)}.`;
}
const acaoDoEncontro = (e, dia, lembrete = false) => ({
  faca: `inscreva-se no encontro ${e.titulo}`,
  gancho: lembrete ? `Ainda não se inscreveu no encontro ${e.titulo}? Então se inscreva agora!` : '',
  como: `${chegaQuando(e, dia)} Na Minha área, clique em Quero participar.${lembrete ? ' A gente quer estar junto com você. Não perca!' : ''}`,
  tela: `${e.titulo} · ${quandoEvento(e)}`, conta: `inscritos em ${e.titulo}`, prioridade: true, sozinha: lembrete
});

// As ações de segunda a sexta: uma lista por dia, com uma ou duas. O mesmo plano vale para os cinco vídeos.
export function planoDaSemana(dia, dados = {}) {
  const segunda = somaDias(dia, -((meioDia(dia).getDay() + 6) % 7));
  const sexta = somaDias(segunda, 4);
  const plano = [null, null, null, null, null];
  // Sexta: último lembrete do próximo encontro (de sexta a segunda)
  const proximo = eventosEntre(dados, sexta, somaDias(sexta, 3))[0];
  if (proximo) plano[4] = acaoDoEncontro(proximo, sexta, true);
  // Encontros da semana (até dois): na terça, se der tempo; senão, em outro dia livre até o dia do encontro
  for (const e of eventosEntre(dados, segunda, somaDias(segunda, 6)).slice(0, 2)) {
    const limite = Math.min(4, indiceDoDia(diaDe(e.inicio)) - indiceDoDia(segunda));
    const vaga = [1, 2, 3, 0, 4].find((i) => i <= limite && !plano[i]);
    if (vaga !== undefined) plano[vaga] = acaoDoEncontro(e, somaDias(segunda, vaga));
  }
  // O cuidado dos outros dias, em rodízio. Na semana de 30/11/2026, começa pelo Mapa da Vida.
  const semanas = Math.round((indiceDoDia(segunda) - indiceDoDia('2026-11-30')) / 7);
  const girar = (lista, passo) => { const n = (((semanas * passo) % lista.length) + lista.length) % lista.length; return [...lista.slice(n), ...lista.slice(0, n)]; };
  const cuidados = girar(CUIDADO, 3);
  const cuidado = plano.map((a) => a || cuidados.shift());

  // Crescer: Instagram na segunda, campanha de Fundador na terça (só com a venda aberta no banco, sem falar a data)
  const crescer = [INSTAGRAM, null, null, null, null];
  const fundador = (dados.produtos || []).find((x) => x.slug === 'membro-fundador');
  if (fundador && fundador.ativo !== false && fundador.venda_ate && segunda <= diaDe(fundador.venda_ate)) {
    // Se a venda terminar na própria segunda, o convite vai para a segunda e o Instagram, para a terça
    const diaDoConvite = somaDias(segunda, 1) <= diaDe(fundador.venda_ate) ? 1 : 0;
    if (diaDoConvite === 0) crescer[1] = INSTAGRAM;
    crescer[diaDoConvite] = { faca: 'convide uma pessoa para ser Membro Fundador', como: 'Pense em alguém que ia gostar de se conhecer melhor e mande o link entreestrelas.com/fundador.',
      tela: 'Convide uma pessoa · entreestrelas.com/fundador', conta: 'novos Membros Fundadores', prioridade: true };
  }
  const quarta = somaDias(segunda, 2);
  if (epocaDePresente(quarta)) crescer[2] = presenteDoDia(quarta);
  const divulgar = girar(CRESCER, 1);
  return cuidado.map((a, i) => (a.sozinha ? [a] : [a, crescer[i] || divulgar.shift()]));
}

// As metas escritas no roteiro de uma segunda ("chegar a 20 votos novos;"), já com os números preenchidos.
// O placar usa o que foi combinado de verdade, mesmo que a agenda tenha mudado depois.
export function metasDoRoteiro(roteiro) {
  const bloco = String(roteiro || '').replace(/\r/g, '').split(/^METAS DA SEMANA:\s*$/m)[1]?.split(/\n\s*\n/)[0] || '';
  return bloco.split('\n').map((l) => l.trim().match(/^chegar a (.+?)[;.]?$/i)?.[1]).filter(Boolean);
}

// ceu: { mudancas, fases } de carregarCeu(); dados: { eventos, aniversariantes }
export function roteiroAutomatico(modelo, dia, ceu, dados = {}) {
  const instante = meioDia(dia);
  const filtro = ceu ? filtroEm(ceu.mudancas, instante).atual?.filtro : null;
  const fase = ceu ? faseEm(ceu.fases, instante) : null;

  if (modelo === 'bom-dia') {
    // Curto e para engajar: placar e metas na segunda; até duas ações por dia, de segunda a sexta.
    const dias = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
    const ds = instante.getDay();
    const aniver = aniversariantesDe(dados.aniversariantes, dia);
    const novos = novosDe(dados.novos, dia); // só vem preenchido na sexta
    const abertura = `ABERTURA:\n"Oi, aqui é o Felipe, do Entre Estrelas! Feliz ${dias[ds]}!"`;
    const parabens = aniver.length ? `ANIVERSÁRIO:\n"E hoje tem aniversário: ${nomes(aniver)}! Parabéns, que ${aniver.length > 1 ? 'o novo ciclo de vocês' : 'o seu novo ciclo'} seja lindo. 💛"` : '';

    const doMes = ultimoVideoDoMes(dia) ? outrosDoMes(dados.aniversariantes, dia) : [];
    const mes = instante.toLocaleDateString('pt-BR', { month: 'long' });
    const parabensDoMes = doMes.length ? `ANIVERSARIANTES DO MÊS:\n[Na tela: 🎂 Aniversariantes de ${mes}. Se alguém preferir não aparecer, tire o nome.]\n"E, para ninguém ficar de fora, um abraço para todo mundo que faz aniversário em ${mes}: ${nomes(doMes)}. Feliz novo ciclo! 💛"` : '';

    // Sábado e domingo (se a série tiver): só um recado leve, sem ação
    if (ds === 0 || ds === 6) {
      return [abertura, `O RECADO DO DIA:\n${recadoDoDia(dia)}`, parabens,
        `FECHAMENTO:\n"${perguntaDoDia(dia)} Me conta nos comentários. ${ds === 0 ? 'Amanhã tem o placar e as novas metas!' : 'Até segunda!'}"`].filter(Boolean).join('\n\n');
    }

    const plano = planoDaSemana(dia, dados);
    const [acao, crescer] = plano[ds - 1];
    const blocos = [abertura];
    if (ds === 1) {
      // Poucas metas: primeiro a campanha e os encontros, depois as ações principais da semana
      const todas = [...plano.map((d) => d[0]), ...plano.map((d) => d[1]).filter(Boolean)]
        .filter((a, i, l) => l.findIndex((x) => x.conta === a.conta) === i);
      const ordem = [...todas.filter((a) => a.prioridade), ...todas.filter((a) => !a.prioridade)];
      const metas = ordem.slice(0, MAXIMO_DE_METAS);
      const outras = ordem.slice(MAXIMO_DE_METAS);
      const combinadas = metasDoRoteiro(dados.roteiroAnterior);
      if (combinadas.length) {
        blocos.push(`PLACAR DA SEMANA PASSADA:\n[Antes de gravar: troque cada [Y] pelo resultado e escolha uma frase. Conseguimos = bateu a meta. Faltou pouco = da metade para cima. Vamos tentar de novo = menos da metade.]\n[Na tela: 📊 Placar da semana passada, com 🟢, 🟡 ou 🔴 em cada linha]\n"Vamos ao placar da semana passada?\n${
          combinadas.map((m) => `A meta era chegar a ${m}. O resultado foi [Y]. [Conseguimos! / Faltou pouco! / Vamos tentar de novo!]`).join('\n')
        }\nObrigado a todo mundo que participou!"\n[Mostre só os totais, nunca quem fez ou deixou de fazer. Se um número estiver baixo, conte só quantas pessoas chegaram.]`);
      } else if (dia > '2026-11-30') {
        blocos.push('[Se houve metas na semana passada, conte aqui o resultado de cada uma, só com os totais.]');
      }
      blocos.push(`METAS DA SEMANA:\n[Antes de gravar: troque cada [X] pela meta e anote os números de hoje, para comparar na próxima segunda. Depois, salve o roteiro: o próximo placar usa estas metas.]\n[Para trocar ou acrescentar uma meta, escreva uma linha como: chegar a 20 votos novos; Outras ideias: ${outras.map((a) => a.conta).join(', ')}.]\n[Na tela: 🎯 Metas da semana · ${
        metas.map((a) => `[X] ${a.conta}`).join(' · ')}]\n"E as metas desta semana? Juntos, a gente quer:\n${
        metas.map((a) => `chegar a [X] ${a.conta}`).join(';\n')}.\nTodo dia tem ação, e na próxima segunda eu trago o placar!"`);
    }
    const fecho = ds === 5 ? 'Bora? Bom fim de semana! Na segunda eu volto com o placar e as novas metas.' : 'Amanhã tem mais. Bora?';
    blocos.push(
      ds === 5 && novos.length ? `BOAS-VINDAS:\n"E as nossas boas-vindas para quem chegou nesta semana: ${nomes(novos)}! Que bom ter ${novos.length > 1 ? 'vocês' : 'você'} aqui com a gente."` : '',
      parabens,
      parabensDoMes,
      crescer
        ? `AÇÕES DO DIA:\n[Na tela: ✅ Ações do dia · 1️⃣ ${acao.tela} · 2️⃣ ${crescer.tela}]\n"Hoje são duas ações. A primeira é para você: ${acao.faca}. ${acao.como}\nE a segunda é para ajudar a nossa constelação a crescer: ${crescer.faca}. ${crescer.como}"`
        : `AÇÃO DO DIA:\n[Na tela: ✅ Ação do dia · ${acao.tela}]\n"${acao.gancho || `A ação do dia é: ${acao.faca}.`} ${acao.como}"`,
      crescer
        ? `FECHAMENTO:\n"Então, as ações do dia são: um, ${acao.faca}; e dois, ${crescer.faca}. ${fecho}"`
        : `FECHAMENTO:\n"Então, a ação do dia é: ${acao.faca}. ${fecho}"`
    );
    return blocos.filter(Boolean).join('\n\n');
  }

  // Convite à reflexão. Nas séries de 'produto' com 2 dias ou mais por semana, o 1º dia é produto e os outros, reflexão.
  const diasDaSerie = (dados.diasDaSerie || []).slice().sort();
  const ehDiaDeReflexao = modelo === 'produto' && diasDaSerie.length > 1 && instante.getDay() !== diasDaSerie[0];
  if (modelo === 'convite' || ehDiaDeReflexao) {
    const [tema, porque, pratica] = dados.convite || CONVITES[((Math.floor(indiceDoDia(dia) / 3) % CONVITES.length) + CONVITES.length) % CONVITES.length];
    return [
      `GANCHO (3 segundos):\n"Eu convido você hoje a ${tema}."`,
      `POR QUÊ:\n"${porque}"\n[Conte com as suas palavras, de preferência com algo que você já falou numa live]`,
      `NA PRÁTICA:\n"${pratica}"`,
      'FECHAMENTO:\n"Aceita o convite? Me conta nos comentários. E até o próximo convite."'
    ].join('\n\n');
  }

  if (modelo === 'produto') {
    // O produto escolhido (dados.produto) ou, na série, um por semana em rodízio entre os que vêm por aí
    const p = dados.produto || produtoDaSemana(dados.produtos, dia);
    if (!p) return 'GANCHO:\n"[Escolha um produto para o convite]"';
    const link = `entreestrelas.com/produto.html?p=${p.slug}`;
    const emBreve = p.status === 'em_breve';
    const quando = p.previsao
      ? (() => { const [a, m, d] = p.previsao.split('-').map(Number); return new Date(a, m - 1, d).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }); })()
      : '';
    return [
      `GANCHO (3 segundos):\n"${p.slogan || '[Uma pergunta que a pessoa se faz e que esse produto responde]'}"`,
      `O QUE É:\n"${p.nome}: ${p.descricao || '[o que é, em uma frase]'}"`,
      'POR QUE EU QUERO QUE VOCÊ VIVA ISSO:\n"[Conte, com as suas palavras, por que esse tema é importante e o que a pessoa vai descobrir sobre si.]"',
      `QUANDO:\n"${emBreve ? (quando ? `Chega em ${quando}.` : 'Chega em breve.') : 'Já está disponível para você.'}"`,
      `CONVITE:\n"${emBreve ? `Entra no site, procura ${p.nome} e clica em Quero ser avisado, para você ser a primeira pessoa a saber.` : `Entra no site e conheça: ${p.nome}. O link está aqui embaixo.`}"\n[Na tela e na legenda: ${link}]`
    ].join('\n\n');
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
