// Mapa do Ano: posições no céu a partir do núcleo de cálculo (WebAssembly), sempre em tempo universal.
// Serve à página (js/mapa-do-ano-tela.js) e ao teste (tools/testar_mapa_do_ano.mjs).
import { mod360 } from './mapa-do-ano-calculo.js';

const DIA = 86400000;

export function criarCeu(nucleo) {
  // O núcleo trabalha com minutos inteiros
  function mapaEm(ms, latitude, longitude) {
    const iso = new Date(Math.round(ms / 60000) * 60000).toISOString();
    const r = JSON.parse(nucleo.computeJsonApi('ano', iso.slice(0, 10), iso.slice(11, 16), 'ano', false, latitude, longitude, 0));
    return { longitudes: r.longitudes, houses: r.houses };
  }
  // Um cálculo por dia, com interpolação: o ano inteiro sai em instantes
  const guardadas = new Map();
  const noDia = (t) => { if (!guardadas.has(t)) guardadas.set(t, mapaEm(t, 0, 0).longitudes); return guardadas.get(t); };
  function posicaoEm(ms, planeta) {
    const base = Math.floor(ms / DIA) * DIA;
    const a = noDia(base)[planeta];
    return mod360(a + (mod360(noDia(base + DIA)[planeta] - a + 180) - 180) * ((ms - base) / DIA));
  }
  // Instante em que o Sol volta ao ponto do nascimento, perto de uma data
  function retornoDoSol(solDeNascimento, perto) {
    const falta = (ms) => mod360(mapaEm(ms, 0, 0).longitudes.Sun - solDeNascimento + 180) - 180;
    let baixo = perto - 3 * DIA;
    let alto = perto + 3 * DIA;
    while (alto - baixo > 30000) { const meio = (baixo + alto) / 2; if (falta(meio) > 0) alto = meio; else baixo = meio; }
    return alto;
  }
  return { mapaEm, posicaoEm, retornoDoSol };
}
