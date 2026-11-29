// Configuração da página "Hoje" (entreestrelas.com/hoje) e da tela da equipe (colunas.html).
//
// FILTROS: o "filtro" que as pessoas estão usando no dia. Internamente, cada filtro corresponde
// a um signo da Lua (índice 0 = Áries … 11 = Peixes, na mesma ordem de calendario/lua.json).
// Para fora, só aparece o nome do filtro: nada de Lua nem signo.
// Os textos são RASCUNHO para revisão das astrólogas.

export const FILTROS = [
  { id: 'pressa', nome: 'Filtro da Pressa', curto: 'Pressa', cor: '#F4A58A', interno: 'Lua em Áries',
    texto: 'As pessoas querem resposta rápida e se irritam com espera. Seja direto: resolva primeiro, explique depois.' },
  { id: 'conforto', nome: 'Filtro do Conforto', curto: 'Conforto', cor: '#B9D9A6', interno: 'Lua em Touro',
    texto: 'Ritmo mais lento e busca por segurança. As pessoas querem tempo antes de decidir: mostre qualidade e não pressione.' },
  { id: 'curiosidade', nome: 'Filtro da Curiosidade', curto: 'Curiosidade', cor: '#F6DC86', interno: 'Lua em Gêmeos',
    texto: 'Muita conversa e pouca atenção. Explique de forma curta, ofereça opções e aceite que muita gente só está pesquisando.' },
  { id: 'acolhimento', nome: 'Filtro do Acolhimento', curto: 'Acolhimento', cor: '#BFDCF0', interno: 'Lua em Câncer',
    texto: 'Emoções à flor da pele. As pessoas querem se sentir cuidadas: escute mais, fale com calma e lembre o nome de quem chega.' },
  { id: 'brilho', nome: 'Filtro do Brilho', curto: 'Brilho', cor: '#F3C55E', interno: 'Lua em Leão',
    texto: 'Todo mundo quer ser visto. Elogio sincero, atenção individual e um atendimento caprichado fazem toda a diferença.' },
  { id: 'detalhe', nome: 'Filtro do Detalhe', curto: 'Detalhe', cor: '#D8CDBD', interno: 'Lua em Virgem',
    texto: 'Olhar crítico e atenção ao que está fora do lugar. As pessoas comparam e perguntam: capriche na organização e na precisão.' },
  { id: 'harmonia', nome: 'Filtro da Harmonia', curto: 'Harmonia', cor: '#F1C3D5', interno: 'Lua em Libra',
    texto: 'Busca por gentileza e equilíbrio. As pessoas evitam conflito e demoram para escolher: ajude a pesar os prós e contras.' },
  { id: 'intensidade', nome: 'Filtro da Intensidade', curto: 'Intensidade', cor: '#CDA6CB', interno: 'Lua em Escorpião',
    texto: 'Desconfiança e emoções profundas. As pessoas leem nas entrelinhas: seja transparente, não force e respeite o silêncio.' },
  { id: 'entusiasmo', nome: 'Filtro do Entusiasmo', curto: 'Entusiasmo', cor: '#F8B878', interno: 'Lua em Sagitário',
    texto: 'Bom humor e vontade de novidade. As pessoas querem uma boa história e um motivo maior: inspire, mas cumpra o que promete.' },
  { id: 'resultado', nome: 'Filtro do Resultado', curto: 'Resultado', cor: '#B7C5D3', interno: 'Lua em Capricórnio',
    texto: 'Foco no que funciona e no custo-benefício. As pessoas querem objetividade: mostre números, prazos e experiência.' },
  { id: 'liberdade', nome: 'Filtro da Liberdade', curto: 'Liberdade', cor: '#A6DAD6', interno: 'Lua em Aquário',
    texto: 'Gente diferente e pedidos fora do padrão. As pessoas valorizam autonomia: seja flexível e evite regras sem explicação.' },
  { id: 'sensibilidade', nome: 'Filtro da Sensibilidade', curto: 'Sensibilidade', cor: '#C9C4EE', interno: 'Lua em Peixes',
    texto: 'Cansaço e dispersão. As pessoas chegam sensíveis ou confusas: tenha paciência, simplifique e confirme tudo por escrito.' }
];

export const PAUSA_TEXTO = 'Um intervalo curto, a cada dois ou três dias, para parar. Não é hora de começar nada novo nem de tomar '
  + 'decisões importantes: cuide de você, descanse e termine o que já está em andamento.';

// Colunas: cada colunista publica o texto e/ou o vídeo do dia pela tela colunas.html.
// Coluna sem colunista aparece como "em breve".
export const COLUNAS = [
  {
    id: 'publico',
    nome: 'Como está o seu público',
    colunista: 'Ana Lia',
    foto: 'fonts/Participante-Ana%20Lia.jpeg',
    para: 'Para quem atende gente: loja, shopping, salão, consultório, balcão.'
  },
  { id: 'negociar', nome: 'Hora de negociar', colunista: '', foto: '', para: 'Para vendas longas, reuniões, propostas e contratos.' },
  { id: 'sala', nome: 'Clima da sala', colunista: '', foto: '', para: 'Para professoras e professores: como a turma tende a estar.' }
];

// Utilitários compartilhados pela página e pela tela da equipe
export const diaISO = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export async function carregarCeu(base = '') {
  const r = await fetch(`${base}calendario/lua.json?v=${diaISO(new Date())}`);
  const { mudancas, fases } = await r.json();
  return {
    mudancas: mudancas.map((m) => ({ pausa: new Date(m.pausa), entra: new Date(m.entra), filtro: FILTROS[m.signo] })),
    fases: (fases || []).map((f) => ({ tipo: f.tipo, em: new Date(f.em) }))
  };
}

// Filtro em vigor num instante
export function filtroEm(mudancas, instante) {
  const i = mudancas.findLastIndex((m) => m.entra <= instante);
  return { atual: mudancas[i], proxima: mudancas[i + 1], indice: i };
}
