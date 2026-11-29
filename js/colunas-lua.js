// Colunas da página da Lua (entreestrelas.com/lua).
// Cada coluna tem um conteúdo por signo da Lua. Para colocar um vídeo novo, preencha os links
// do signo (youtube = id ou link do Short; instagram e tiktok = link do post) e a dica curta.
// Sem conteúdo no signo, a coluna aparece como "em breve".
//
// Signos: aries, touro, gemeos, cancer, leao, virgem, libra, escorpiao, sagitario, capricornio, aquario, peixes

export const SIGNOS = [
  { id: 'aries', nome: 'Áries', simbolo: '♈' },
  { id: 'touro', nome: 'Touro', simbolo: '♉' },
  { id: 'gemeos', nome: 'Gêmeos', simbolo: '♊' },
  { id: 'cancer', nome: 'Câncer', simbolo: '♋' },
  { id: 'leao', nome: 'Leão', simbolo: '♌' },
  { id: 'virgem', nome: 'Virgem', simbolo: '♍' },
  { id: 'libra', nome: 'Libra', simbolo: '♎' },
  { id: 'escorpiao', nome: 'Escorpião', simbolo: '♏' },
  { id: 'sagitario', nome: 'Sagitário', simbolo: '♐' },
  { id: 'capricornio', nome: 'Capricórnio', simbolo: '♑' },
  { id: 'aquario', nome: 'Aquário', simbolo: '♒' },
  { id: 'peixes', nome: 'Peixes', simbolo: '♓' }
];

// O "clima" geral de cada Lua: aparece no topo da página para todo mundo.
// RASCUNHO para revisão das astrólogas.
export const CLIMA = {
  aries: 'Pressa no ar. As pessoas querem resposta rápida e se irritam com espera. Seja direto e resolva primeiro, explique depois.',
  touro: 'Ritmo mais lento e busca por conforto. As pessoas querem segurança antes de decidir: mostre qualidade, dê tempo e não pressione.',
  gemeos: 'Muita conversa, curiosidade e pouca atenção. Vale explicar de forma curta, oferecer opções e aceitar que muita gente só está pesquisando.',
  cancer: 'Emoções à flor da pele. As pessoas querem acolhimento e se sentir cuidadas: escute mais, fale com calma e lembre do nome de quem chega.',
  leao: 'Todo mundo quer ser visto. Elogio sincero, atenção individual e um atendimento caprichado fazem toda a diferença.',
  virgem: 'Olhar crítico e atenção aos detalhes. As pessoas comparam, perguntam e reclamam do que está fora do lugar: capriche na organização e na precisão.',
  libra: 'Busca por harmonia e gentileza. As pessoas evitam conflito e demoram para escolher: ajude a pesar os prós e contras, com delicadeza.',
  escorpiao: 'Desconfiança e intensidade. As pessoas leem nas entrelinhas: seja transparente, não force a venda e respeite o silêncio.',
  sagitario: 'Bom humor, otimismo e vontade de novidade. As pessoas querem uma boa história e um motivo maior: inspire, mas cumpra o que promete.',
  capricornio: 'Foco no resultado e no custo-benefício. As pessoas querem objetividade e seriedade: mostre números, prazos e experiência.',
  aquario: 'Gente diferente, pedidos fora do padrão. As pessoas valorizam liberdade e originalidade: seja flexível e evite regras sem explicação.',
  peixes: 'Sensibilidade e dispersão. As pessoas chegam cansadas ou confusas: tenha paciência, simplifique e confirme tudo por escrito.'
};

export const COLUNAS = [
  {
    id: 'publico',
    nome: 'Como está o seu público',
    com: 'Ana Lia',
    para: 'Para quem atende gente: loja, shopping, salão, consultório, balcão.',
    conteudos: {
      // Exemplo de como preencher quando o vídeo estiver pronto:
      // touro: { dica: 'Texto curto da dica.', youtube: 'ID_DO_SHORT', instagram: 'https://www.instagram.com/reel/...', tiktok: 'https://www.tiktok.com/@.../video/...' }
    }
  },
  {
    id: 'negociar',
    nome: 'Hora de negociar',
    com: '',
    para: 'Para vendas longas, reuniões, propostas e contratos.',
    conteudos: {}
  },
  {
    id: 'sala',
    nome: 'Clima da sala',
    com: '',
    para: 'Para professoras e professores: como a turma tende a estar.',
    conteudos: {}
  }
];
