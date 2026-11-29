// Mandala do céu de um dia (São Paulo, 12h), para quem escreve, aprova e grava os conteúdos
// conferir de onde veio a inspiração. Uso interno da equipe (tela gravacoes.html).
import { drawSynastryMandala } from './synastry-mandala.js?v=20261130-mandala';

const SAO_PAULO = { nome: 'São Paulo, SP, Brasil', latitude: -23.5505, longitude: -46.6333, fuso: -3 };
const SIGNOS = ['Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem', 'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes'];
const NOMES = { Sun: 'Sol', Moon: 'Lua', Mercury: 'Mercúrio', Venus: 'Vênus', Mars: 'Marte', Jupiter: 'Júpiter', Saturn: 'Saturno',
  Uranus: 'Urano', Neptune: 'Netuno', Pluto: 'Plutão' };

let nucleo = null;
function carregarNucleo() {
  if (!nucleo) {
    nucleo = import('../wasm/astro_legacy_wasm_v11_local.js')
      .then(({ default: criar }) => criar({ locateFile: (arquivo) => new URL(`../wasm/${arquivo}`, import.meta.url).href }));
  }
  return nucleo;
}

const posicao = (longitude) => {
  const l = ((longitude % 360) + 360) % 360;
  return `${SIGNOS[Math.floor(l / 30)]} ${Math.floor(l % 30)}°`;
};

// Desenha a mandala de `dia` (AAAA-MM-DD) no canvas e devolve um resumo em texto.
export async function desenharMandalaDoDia(canvas, dia) {
  const modulo = await carregarNucleo();
  const mapa = JSON.parse(modulo.computeJsonApi('Céu do dia', dia, '12:00', SAO_PAULO.nome, false,
    SAO_PAULO.latitude, SAO_PAULO.longitude, SAO_PAULO.fuso));
  if (!mapa.longitudes) throw new Error('Não foi possível calcular o céu deste dia.');
  // A fonte dos símbolos (Astrovida) precisa estar carregada antes de desenhar no canvas
  await Promise.all(['30px Astrovida', '700 12px "DM Mono"'].map((f) => document.fonts.load(f).catch(() => null)));
  drawSynastryMandala(canvas, mapa, '');
  // Só os planetas: ascendente e meio do céu dependem da hora (aqui é sempre 12h), então não entram
  return ['Moon', 'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']
    .map((p) => `${NOMES[p]} em ${posicao(mapa.longitudes[p])}`).join(' · ');
}
