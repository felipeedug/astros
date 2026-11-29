// Gera o calendário assinável das Janelas de Pausa (calendario/janelas-de-pausa.ics).
// As janelas são instantes universais: o arquivo usa horário UTC e cada agenda
// (Google, Outlook, Apple) mostra no fuso de quem assinou.
//
// Uso (na pasta do projeto):  node tools/gerar_janelas_de_pausa_ics.mjs [meses=24]
// Rode de novo de tempos em tempos para estender o período (ex.: a cada 6 meses).
// Também gera calendario/lua.json, usado pela página hoje/ (filtro do dia, pausas e calendário): cada pausa termina
// quando a Lua entra no signo seguinte (signo: 0 = Áries … 11 = Peixes).
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const meses = Number(process.argv[2]) || 24;

const { default: criarNucleo } = await import(pathToFileURL(join(raiz, 'wasm', 'astro_legacy_wasm_v11_node.js')).href);
const nucleo = await criarNucleo({ locateFile: (arquivo) => join(raiz, 'wasm', arquivo) });

const paraData = (jd) => new Date(Math.round((jd - 2440587.5) * 86400) * 1000);
const utc = (data) => data.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
// Linhas do .ics: no máximo 75 bytes, continuação começa com espaço
const dobrar = (linha) => {
  const partes = [];
  let atual = '';
  for (const caractere of linha) {
    if (Buffer.byteLength(atual + caractere) > 73) { partes.push(atual); atual = ' '; }
    atual += caractere;
  }
  partes.push(atual);
  return partes.join('\r\n');
};
const escaparTexto = (texto) => texto.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

const hoje = new Date();
let ano = hoje.getUTCFullYear();
let mes = hoje.getUTCMonth() + 1;
const vistos = new Map();
for (let i = 0; i < meses; i += 1) {
  const dados = JSON.parse(nucleo.voidMoonApi(ano, mes, 0));
  dados.periods.forEach((p) => vistos.set(Math.round(p.startJd * 1440), p)); // sem repetir entre meses
  mes += 1;
  if (mes > 12) { mes = 1; ano += 1; }
}
const janelas = [...vistos.values()].sort((a, b) => a.startJd - b.startJd);

const agora = utc(new Date());
const descricao = escaparTexto('Momento de pausar: evite começar algo novo ou tomar decisões importantes. '
  + 'Bom para descansar, treinar e terminar o que já está em andamento.\nEntre Estrelas · entreestrelas.com');
const linhas = [
  'BEGIN:VCALENDAR',
  'VERSION:2.0',
  'PRODID:-//Entre Estrelas//Janelas de Pausa//PT-BR',
  'CALSCALE:GREGORIAN',
  'METHOD:PUBLISH',
  'X-WR-CALNAME:Janelas de Pausa · Entre Estrelas',
  `X-WR-CALDESC:${escaparTexto('Os momentos de pausa, a cada dois ou três dias. Entre Estrelas.')}`,
  'X-PUBLISHED-TTL:PT12H',
  'REFRESH-INTERVAL;VALUE=DURATION:PT12H'
];
janelas.forEach((p) => {
  const inicio = paraData(p.startJd);
  const fim = paraData(p.endJd);
  linhas.push(
    'BEGIN:VEVENT',
    `UID:janela-${utc(inicio)}@entreestrelas.com`,
    `DTSTAMP:${agora}`,
    `DTSTART:${utc(inicio)}`,
    `DTEND:${utc(fim)}`,
    'SUMMARY:Janela de Pausa',
    `DESCRIPTION:${descricao}`,
    'TRANSP:TRANSPARENT',
    'END:VEVENT'
  );
});
linhas.push('END:VCALENDAR');

mkdirSync(join(raiz, 'calendario'), { recursive: true });
writeFileSync(join(raiz, 'calendario', 'janelas-de-pausa.ics'), linhas.map(dobrar).join('\r\n') + '\r\n');
// Fases principais (Meeus, Astronomical Algorithms, cap. 49; precisão de poucos minutos)
function fasesEntre(inicioJd, fimJd) {
  const sen = (g) => Math.sin(g * Math.PI / 180);
  const cos = (g) => Math.cos(g * Math.PI / 180);
  const fases = [];
  const k0 = Math.floor((inicioJd - 2451550.09766) / 29.530588861) - 1;
  for (let k = k0; ; k += 0.25) {
    const T = k / 1236.85;
    let jde = 2451550.09766 + 29.530588861 * k + 0.00015437 * T * T - 0.00000015 * T ** 3 + 0.00000000073 * T ** 4;
    if (jde > fimJd + 30) break;
    const E = 1 - 0.002516 * T - 0.0000074 * T * T;
    const M = 2.5534 + 29.1053567 * k - 0.0000014 * T * T;
    const Mp = 201.5643 + 385.81693528 * k + 0.0107582 * T * T;
    const F = 160.7108 + 390.67050284 * k - 0.0016118 * T * T;
    const O = 124.7746 - 1.56375588 * k + 0.0020672 * T * T;
    const tipo = ['nova', 'crescente', 'cheia', 'minguante'][Math.round((k - Math.floor(k)) * 4) % 4];
    if (tipo === 'nova' || tipo === 'cheia') {
      const [a, b] = tipo === 'nova' ? [-0.4072, 0.17241] : [-0.40614, 0.17302];
      jde += a * sen(Mp) + b * E * sen(M) + 0.01608 * sen(2 * Mp) + 0.01039 * sen(2 * F) + 0.00739 * E * sen(Mp - M)
        - 0.00514 * E * sen(Mp + M) + 0.00208 * E * E * sen(2 * M) - 0.00111 * sen(Mp - 2 * F) - 0.00057 * sen(Mp + 2 * F)
        + 0.00056 * E * sen(2 * Mp + M) - 0.00042 * sen(3 * Mp) + 0.00042 * E * sen(M + 2 * F) + 0.00038 * E * sen(M - 2 * F)
        - 0.00024 * E * sen(2 * Mp - M) - 0.00017 * sen(O);
    } else {
      jde += -0.62801 * sen(Mp) + 0.17172 * E * sen(M) - 0.01183 * E * sen(Mp + M) + 0.00862 * sen(2 * Mp) + 0.00804 * sen(2 * F)
        + 0.00454 * E * sen(Mp - M) + 0.00204 * E * E * sen(2 * M) - 0.0018 * sen(Mp - 2 * F) - 0.0007 * sen(Mp + 2 * F)
        - 0.0004 * sen(3 * Mp) - 0.00034 * E * sen(2 * Mp - M) + 0.00032 * E * sen(M + 2 * F) + 0.00032 * E * sen(M - 2 * F)
        - 0.00028 * E * E * sen(Mp + 2 * M) - 0.00017 * sen(O);
      const W = 0.00306 - 0.00038 * E * cos(M) + 0.00026 * cos(Mp) - 0.00002 * cos(Mp - M) + 0.00002 * cos(Mp + M) + 0.00002 * cos(2 * F);
      jde += tipo === 'crescente' ? W : -W;
    }
    const jd = jde - 69 / 86400; // TT → UT (ΔT ≈ 69 s)
    if (jd >= inicioJd && jd <= fimJd) fases.push({ tipo, em: paraData(jd).toISOString() });
  }
  return fases;
}

writeFileSync(join(raiz, 'calendario', 'lua.json'), JSON.stringify({
  gerado: new Date().toISOString(),
  mudancas: janelas.map((p) => ({ pausa: paraData(p.startJd).toISOString(), entra: paraData(p.endJd).toISOString(), signo: p.signIndex })),
  fases: fasesEntre(janelas[0].startJd, janelas.at(-1).endJd)
}));
console.log(`${janelas.length} janelas de ${utc(paraData(janelas[0].startJd))} a ${utc(paraData(janelas.at(-1).endJd))}`);
