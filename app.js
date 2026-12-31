window.astroWasmLoading = true;

const form = document.querySelector('#birth-form');
const canvas = document.querySelector('#chart');
let context = canvas.getContext('2d');

const themeColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const signs = ['ARIES', 'TAURUS', 'GEMINI', 'CANCER', 'LEO', 'VIRGO', 'LIBRA', 'SCORPIO', 'SAGITTARIUS', 'CAPRICORN', 'AQUARIUS', 'PISCES'];
const signNames = ['Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem', 'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes'];
const colors = { ink: themeColor('--azul-noite'), coral: themeColor('--rosa-queimado'), gold: themeColor('--dourado'), mint: themeColor('--azul-ceu'), line: themeColor('--cinza-azulado'), paper: themeColor('--off-white') };
const signColors = { fire: '#C0392B', earth: '#4A5D23', air: '#E8B923', water: '#2E5BB8' };
const signElements = ['fire', 'earth', 'air', 'water', 'fire', 'earth', 'air', 'water', 'fire', 'earth', 'air', 'water'];
const elementColorKeys = { Fogo: 'fire', Terra: 'earth', Ar: 'air', 'Água': 'water' };
const rhythmColors = { Cardeal: signColors.air, Fixo: signColors.fire, 'Mutável': signColors.water };
const planetReadoutOrder = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Ascendant', 'Midheaven', 'Fortune', 'NorthNode', 'SouthNode', 'EastPoint', 'Vertex', 'Lilith', 'Priapo', 'Chiron', 'Demeter', 'Pallas', 'Juno', 'Vesta'];
const objectNames = { Sun: 'Sol', Moon: 'Lua', Mercury: 'Mercurio', Venus: 'Venus', Mars: 'Marte', Jupiter: 'Jupiter', Saturn: 'Saturno', Uranus: 'Urano', Neptune: 'Netuno', Pluto: 'Plutao', Chiron: 'Chiron', Demeter: 'Demeter', Pallas: 'Pallas', Juno: 'Juno', Vesta: 'Vesta', NorthNode: 'Cabeça', SouthNode: 'Cauda', Lilith: 'Lilith', Priapo: 'Príapo', Fortune: 'Roda da Fortuna', EastPoint: 'Ponto Leste', Vertex: 'Vertex', Ascendant: 'Ascendente', Midheaven: 'Meio do Ceu' };
const objectLabels = { Ascendant: 'ASC', Midheaven: 'MC', EastPoint: 'EP' };
const signGlyphs = [0xF4, 0xF5, 0xF6, 0xF7, 0xF8, 0xF9, 0xFA, 0xFB, 0xFC, 0xFD, 0xFE, 0xFF].map((code) => String.fromCharCode(code));
const signUnicodeGlyphs = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
const objectGlyphs = { Sun: 0xA2, Moon: 0xA1, Mercury: 0xA3, Venus: 0xA4, Mars: 0xA5, Jupiter: 0xA6, Saturn: 0xA7, Uranus: 0xA8, Neptune: 0xA9, Pluto: 0xAA, Chiron: 0xB1, Demeter: 0xB2, Pallas: 0xB3, Juno: 0xB4, Vesta: 0xB5, NorthNode: 0xAB, SouthNode: 0xC1, Lilith: 0xE0, Priapo: 0xBD, Fortune: 0xB0, EastPoint: 0xDB, Vertex: 0xAE, Ascendant: 0xAD, Midheaven: 0xAC };
Object.keys(objectGlyphs).forEach((key) => { objectGlyphs[key] = String.fromCharCode(objectGlyphs[key]); });
const aspectColors = { conjunction: '#71857b', sextile: '#5d9b72', square: '#c94f4f', trine: '#4d73b3', opposition: '#c94f4f' };
const aspectNames = { conjunction: 'Conjuncao', sextile: 'Sextil', square: 'Quadratura', trine: 'Trigono', opposition: 'Oposicao' };
const aspectGlyphNames = { conjunction: 'Conjunção', sextile: 'Sextil', square: 'Quadratura', trine: 'Trígono', opposition: 'Oposição' };
const aspectGlyphs = { conjunction: '☌', sextile: '⚹', square: '□', trine: '△', opposition: '☍' };
const visibleAspects = new Set(['conjunction', 'sextile', 'square', 'trine', 'opposition']);
const optionalObjects = new Set(['Chiron', 'Demeter', 'Pallas', 'Juno', 'Vesta', 'Fortune', 'NorthNode', 'SouthNode', 'EastPoint', 'Vertex', 'Lilith', 'Priapo']);
const visibleAdditionalObjects = new Set(optionalObjects);
let orbLimit = 5;
let currentChart = null;
let currentSolarChart = null;
let currentNatalInput = null;
let currentRetrogradePlanets = new Set();
let interpretationData = null;
const chartHitTargets = new WeakMap();
const planetIds = { Sun: 0, Moon: 1, Mercury: 2, Venus: 3, Mars: 4, Jupiter: 5, Saturn: 6, Uranus: 7, Neptune: 8, Pluto: 9, Ascendant: 10, Midheaven: 11, NorthNode: 13, SouthNode: 14, Lilith: 17, Priapo: 18, Vertex: 16, Chiron: 19, Demeter: 20, Vesta: 23, Fortune: 12 };
const balanceBodies = { Sun: 3, Moon: 3, Mercury: 2, Venus: 2, Mars: 2, Jupiter: 2, Saturn: 2, Uranus: 1, Neptune: 1, Pluto: 1, Ascendant: 3, Midheaven: 1 };
const balanceQualities = { Sun: 2, Moon: 2, Mercury: 1, Venus: 1, Mars: 1, Jupiter: 1, Saturn: 1, Uranus: 1, Neptune: 1, Pluto: 1, Ascendant: 2, Midheaven: 2 };
const signRhythms = ['Cardeal', 'Fixo', 'Mutavel', 'Cardeal', 'Fixo', 'Mutavel', 'Cardeal', 'Fixo', 'Mutavel', 'Cardeal', 'Fixo', 'Mutavel'];
const signPolarities = ['Positivo', 'Negativo', 'Positivo', 'Negativo', 'Positivo', 'Negativo', 'Positivo', 'Negativo', 'Positivo', 'Negativo', 'Positivo', 'Negativo'];
const cities = { 'sao paulo': [-23.5505, -46.6333, -3], 'rio de janeiro': [-22.9068, -43.1729, -3], 'brasilia': [-15.7939, -47.8828, -3], 'lisboa': [38.7223, -9.1393, 0], 'london': [51.5072, -0.1276, 0], 'new york': [40.7128, -74.006, -5] };
const fallbackCities = { 'sao paulo': [-23.5505, -46.6333, -3], 'rio de janeiro': [-22.9068, -43.1729, -3], 'brasilia': [-15.7939, -47.8828, -3], 'lisboa': [38.7223, -9.1393, 0], 'london': [51.5072, -0.1276, 0], 'new york': [40.7128, -74.006, -5] };
const locationPickerControls = {};
// Cliente que não sabe a hora em que nasceu: o Mapa da Vida sai na versão enxuta
// (só o que não depende da hora). Ligado por js/mapa-conta.js.
let mapaSemHora = false;
// Sem a hora, se a Lua trocou de signo no dia do nascimento não dá para saber qual vale:
// a "Forma de sentir" sai da leitura e a Lua não entra em nenhum cálculo.
let luaIncerta = false;
const HORA_DEPENDENTES = ['Ascendant', 'Midheaven', 'Vertex', 'Fortune', 'EastPoint'];
const LINK_ESTUDO_HORA = `https://wa.me/5511959386070?text=${encodeURIComponent('Olá! Não sei a hora em que nasci e quero fazer o estudo para descobrir.')}`;
const avisoEstudoHoraMarkup = `<p>Quer a leitura completa? Dá para descobrir a sua hora de nascimento com um estudo detalhado, feito por uma astróloga a partir de acontecimentos importantes da sua vida. É um trabalho cuidadoso, que normalmente é contratado à parte, e <strong>neste momento estamos fazendo esse estudo de graça</strong>.</p><p><a class="editorial-button" href="${LINK_ESTUDO_HORA}" target="_blank" rel="noopener noreferrer">Quero descobrir a minha hora de nascimento →</a></p>`;
let locationPickersReady = Promise.resolve();
const normalizePlace = (place) => window.EntreEstrelasLocationPicker?.normalizePlace(place) || String(place || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
const brazilDstModulePromise = import('./js/daylight-saving.mjs');
const orbitals = {
  Mercury: [48.3313, 3.24587e-5, 7.0047, 5e-8, 29.1241, 1.01444e-5, 0.387098, 0, 0.205635, 5.59e-10, 168.6562, 4.0923344368],
  Venus: [76.6799, 2.4659e-5, 3.3946, 2.75e-8, 54.891, 1.38374e-5, 0.72333, 0, 0.006773, -1.302e-9, 48.0052, 1.6021302244],
  Mars: [49.5574, 2.11081e-5, 1.8497, -1.78e-8, 286.5016, 2.92961e-5, 1.523688, 0, 0.093405, 2.516e-9, 18.6021, 0.5240207766],
  Jupiter: [100.4542, 2.76854e-5, 1.303, -1.557e-7, 273.8777, 1.64505e-5, 5.20256, 0, 0.048498, 4.469e-9, 19.895, 0.0830853001],
  Saturn: [113.6634, 2.3898e-5, 2.4886, -1.081e-7, 339.3939, 2.97661e-5, 9.55475, 0, 0.055546, -9.499e-9, 316.967, 0.0334442282]
};

function mod(value, divisor = 360) { return ((value % divisor) + divisor) % divisor; }
function radians(value) { return value * Math.PI / 180; }
function degrees(value) { return value * 180 / Math.PI; }
function signAt(longitude) { return Math.floor(mod(longitude) / 30); }

function cityData(place) {
  const selected = window.EntreEstrelasLocationPicker?.cityData(place);
  if (selected) return selected;
  const normalizedCity = normalizePlace(place).split(',')[0].trim();
  return fallbackCities[normalizedCity] || null;
}

async function initializeLocationPickers() {
  const pickerApi = window.EntreEstrelasLocationPicker;
  if (!pickerApi) throw new Error('O componente compartilhado de localidades não foi carregado.');
  const definitions = ['birth', 'solar', 'ephemeris', 'void'].map((prefix) => {
    const countrySelect = document.querySelector('#' + prefix + '-country');
    const regionSelect = document.querySelector('#' + prefix + '-region');
    const cityInput = document.querySelector('#' + prefix + '-city');
    const suggestions = document.querySelector('#' + prefix + '-city-options');
    const placeInput = document.querySelector(prefix === 'birth' ? '#place' : '#' + prefix + '-place');
    if (!countrySelect || !regionSelect || !cityInput || !suggestions || !placeInput) return null;
    return pickerApi.attach({
      countrySelect, regionSelect, cityInput, suggestions, placeInput,
      regionField: regionSelect.closest('.location-region-field'),
      defaults: { country: 'Brasil', region: 'SP', city: 'São Paulo' }
    }).then((picker) => { locationPickerControls[prefix] = picker; });
  }).filter(Boolean);
  await Promise.all(definitions);
}

locationPickersReady = initializeLocationPickers().catch((error) => {
  console.error('Não foi possível preparar os seletores de localidade.', error);
});

async function hasHistoricalBrazilianDst(place, date) {
  const { hasHistoricalBrazilianDst: resolveDst } = await brazilDstModulePromise;
  return resolveDst(place, date);
}

function effectiveZone(place, daylightSaving = false) {
  const location = cityData(place) || cities['sao paulo'];
  return daylightSaving ? location[2] + 1 : location[2];
}

function correctedMoonLongitude(longitude) {
  return mod(longitude + 3.134);
}

function julianDate(date, time, zone) {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  return Date.UTC(year, month - 1, day, hour - zone, minute) / 86400000 + 2440587.5;
}
function roundedLongitude(longitude) { return mod(Math.round(mod(longitude) * 60) / 60); }
function toDegreeText(longitude) {
  const withinSign = mod(roundedLongitude(longitude), 30);
  const totalMinutes = Math.round(withinSign * 60);
  const degree = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;
  return `${String(degree).padStart(2, '0')}° ${String(minute).padStart(2, '0')}′`;
}
function positionText(longitude) {
  const normalized = roundedLongitude(longitude);
  const signIndex = signAt(normalized);
  return {
    degree: toDegreeText(normalized),
    signGlyph: signGlyphs[signIndex],
    signName: signNames[signIndex],
    signColor: signColors[signElements[signIndex]]
  };
}

function withLunarNodes(longitudes) {
  const result = { ...longitudes };
  if (Number.isFinite(result.Node)) {
    result.NorthNode = result.Node;
    result.SouthNode = mod(result.Node + 180);
    delete result.Node;
  }
  if (Number.isFinite(result.Lilith)) result.Priapo = mod(result.Lilith + 180);
  return result;
}

function visibleLongitudes(longitudes) {
  return Object.fromEntries(Object.entries(longitudes).filter(([planet]) => !optionalObjects.has(planet) || visibleAdditionalObjects.has(planet)));
}

function setOptionalObjectDefaults(mapType) {
  const defaults = mapType === 'solar' ? new Set(['Chiron', 'Fortune', 'NorthNode', 'SouthNode']) : new Set(optionalObjects);
  visibleAdditionalObjects.clear();
  defaults.forEach((object) => visibleAdditionalObjects.add(object));
  document.querySelectorAll('[data-object-toggle]').forEach((control) => {
    control.checked = defaults.has(control.dataset.objectToggle);
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[character]));
}

function formatInterpretationText(value) {
  return escapeHtml(value).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

function formatAspectInterpretationText(value) {
  return escapeHtml(value).replace(/\*\*(.+?)\*\*/g, '$1');
}

function houseAtLongitude(longitude, houses, cuspOrb = 0) {
  const normalizedLongitude = mod(longitude);
  let nearestCuspDistance = Infinity;
  let nearestCuspHouse = null;

  // A planet close to the next cusp is interpreted in the house that begins there.
  for (let index = 0; index < 12; index += 1) {
    const distanceToCusp = mod(mod(houses[index]) - normalizedLongitude);
    if (distanceToCusp <= cuspOrb && distanceToCusp < nearestCuspDistance) {
      nearestCuspDistance = distanceToCusp;
      nearestCuspHouse = index + 1;
    }
  }
  if (nearestCuspHouse !== null) return nearestCuspHouse;

  for (let index = 0; index < 12; index += 1) {
    const start = mod(houses[index]);
    const width = mod(houses[(index + 1) % 12] - start);
    if (mod(normalizedLongitude - start) < width || width === 0) return index + 1;
  }
  return 1;
}

function interpretationText(collection, key) {
  return interpretationData && interpretationData[collection] ? interpretationData[collection][key] : '';
}

function elementScores(longitudes) {
  const totals = { Fogo: 0, Terra: 0, Ar: 0, 'Água': 0 };
  Object.entries(balanceBodies).forEach(([planet, points]) => {
    if (!Number.isFinite(longitudes[planet])) return;
    const signIndex = signAt(longitudes[planet]);
    const element = ['Fogo', 'Terra', 'Ar', 'Água'][signIndex % 4];
    totals[element] += points;
  });
  return totals;
}

function dominantElementKey(longitudes) {
  const scores = elementScores(longitudes);
  const highest = Math.max(...Object.values(scores));
  if (!highest) return '';
  const tieOrder = ['Terra', 'Ar', 'Água', 'Fogo'];
  return Object.entries(scores)
    .filter(([, score]) => score === highest)
    .map(([element]) => element)
    .sort((first, second) => tieOrder.indexOf(first) - tieOrder.indexOf(second))
    .slice(0, 2)
    .join(' + ');
}

function balanceTablesContentMarkup(longitudes) {
  const totals = { elements: elementScores(longitudes), rhythms: { Cardeal: 0, Fixo: 0, 'Mutável': 0 }, polarities: { Positivo: 0, Negativo: 0 } };
  Object.entries(balanceBodies).forEach(([planet]) => {
    if (!Number.isFinite(longitudes[planet])) return;
    const signIndex = signAt(longitudes[planet]);
    totals.rhythms[signRhythms[signIndex].replace('Mutavel', 'Mutável')] += balanceQualities[planet];
    totals.polarities[signPolarities[signIndex]] += balanceQualities[planet];
  });
  const renderRows = (element, values) => Object.entries(values).map(([label, value]) => `<div><b>${label}</b><strong>${value}</strong></div>`).join('');
  const renderBarRows = (values, colorMap) => {
    const maximum = Math.max(1, ...Object.values(values));
    return Object.entries(values).map(([label, value]) => {
      const percentage = Math.round(value / maximum * 100);
      return `<div class="balance-bar-row" style="--balance-color:${colorMap[label]}"><b>${label}</b><strong>${value}</strong><span class="balance-bar-meter" role="meter" aria-label="${label}: ${value} pontos" aria-valuemin="0" aria-valuemax="${maximum}" aria-valuenow="${value}"><span class="balance-bar-fill" style="width:${percentage}%"></span></span></div>`;
    }).join('');
  };
  const elementColors = Object.fromEntries(Object.entries(elementColorKeys).map(([element, colorKey]) => [element, signColors[colorKey]]));
  const elementRows = renderBarRows(totals.elements, elementColors);
  const rhythmRows = renderBarRows(totals.rhythms, rhythmColors);
  const negativePoints = totals.polarities.Negativo;
  const positivePoints = totals.polarities.Positivo;
  const polarityTotal = negativePoints + positivePoints;
  const negativePercentage = polarityTotal ? negativePoints / polarityTotal * 100 : 0;
  const positivePercentage = polarityTotal ? positivePoints / polarityTotal * 100 : 0;
  const polarityMarkup = `<div class="polarity-balance" style="--polarity-negative:${signColors.water};--polarity-positive:${signColors.fire}"><div class="polarity-balance-bar" role="img" aria-label="${negativePoints} pontos negativos e ${positivePoints} positivos"><span class="polarity-balance-negative" style="width:${negativePercentage}%"></span><span class="polarity-balance-positive" style="width:${positivePercentage}%"></span></div><div class="polarity-balance-legend"><span><i class="polarity-swatch polarity-swatch-negative"></i>Negativo <strong>${negativePoints}</strong></span><span><i class="polarity-swatch polarity-swatch-positive"></i>Positivo <strong>${positivePoints}</strong></span></div></div>`;
  return `<section><h3>Elementos</h3><div>${elementRows}</div></section><section><h3>Ritmos</h3><div>${rhythmRows}</div></section><section><h3>Pólos</h3><div>${polarityMarkup}</div></section>`;
}

function renderBalanceTables(longitudes) {
  const balanceTables = document.querySelector('.chart-panel > .balance-tables');
  if (balanceTables) balanceTables.innerHTML = balanceTablesContentMarkup(longitudes);
}

const mapLifePlanetCopy = {
  Sun: ['Sol', 'Essência / Alma', 'Motivação'],
  Moon: ['Lua', 'Emoções / Raiz Psicológica', 'Forma de Sentir'],
  Mercury: ['Mercúrio', 'Forma de Pensar', 'Forma de Pensar e se Comunicar'],
  Venus: ['Vênus', 'Forma de Amar', 'Forma de Amar'],
  Mars: ['Marte', 'Força de Vontade / Ação', 'Força de vontade'],
  Jupiter: ['Júpiter', 'Expansão / Fé', 'Forma de Acreditar e Expandir'],
  Saturn: ['Saturno', 'Estrutura / Responsabilidade', 'Forma de Amadurecer e Pai'],
  Uranus: ['Urano', 'Originalidade / Liberdade', 'Forma de se diferenciar e se atualizar'],
  Neptune: ['Netuno', 'Espiritualidade / Intuição', 'Forma de se conectar com o invisível'],
  Pluto: ['Plutão', 'Transformação / Poder', 'Forma de se transformar']
};
const mapLifeAreas = {
  1: 'Como o mundo te vê / Como vê o mundo',
  2: 'Valores e Recursos',
  3: 'Como você aprende',
  4: 'Família de base e Mãe',
  5: 'Padrões familiares e Criatividade',
  6: 'Rotina, Saúde e Prioridades',
  7: 'Relacionamentos (Casamento ou Sociedade)',
  8: 'Crises, Sexualidade e Renascimentos',
  9: 'Busca por Sentido e Estilo de Vida',
  10: 'Carreira e Realizações',
  11: 'Amizades, Grupos e Projetos',
  12: 'O que encontra quando olha para dentro de si'
};
const mapLifeAspectGroups = {
  facilidades: ['sextile', 'trine'],
  desafios: ['conjunction', 'square', 'opposition']
};

function mapLifePlanetTone(planet, aspects, aspectPlanets) {
  const linkedAspects = aspects.filter((aspect) =>
    (aspect.firstPlanet === planet && aspectPlanets.includes(aspect.secondPlanet))
    || (aspect.secondPlanet === planet && aspectPlanets.includes(aspect.firstPlanet))
  );
  let easeCount = 0;
  let challengeCount = 0;
  linkedAspects.forEach((aspect) => {
    const aspectKey = Object.keys(aspectNames).find((key) => aspectNames[key] === aspect.name);
    if (mapLifeAspectGroups.facilidades.includes(aspectKey)) easeCount += 1;
    if (mapLifeAspectGroups.desafios.includes(aspectKey)) challengeCount += 1;
  });
  if (easeCount + challengeCount === 0) return planet === 'Moon' ? 'challenge' : 'easy';
  return challengeCount > easeCount ? 'challenge' : 'easy';
}

function mapLifeAspectItem(aspect) {
  const aspectKey = Object.keys(aspectNames).find((key) => aspectNames[key] === aspect.name);
  if (!aspectKey) return null;
  const aspectId = ['conjunction', 'sextile', 'square', 'trine', 'opposition'].indexOf(aspectKey);
  const firstId = planetIds[aspect.firstPlanet];
  const secondId = planetIds[aspect.secondPlanet];
  const text = interpretationData?.summaries?.aspects?.[`${aspectId}:${firstId}:${secondId}`]
    || interpretationData?.summaries?.aspects?.[`${aspectId}:${secondId}:${firstId}`];
  if (!text) return null;
  return { texto: text, tipo: aspectKey };
}

function createMapLifeDashboardData(chart) {
  const corePlanets = Object.keys(mapLifePlanetCopy);
  const longitudes = visibleLongitudes(chart.longitudes || {});
  if (!Number.isFinite(longitudes.Ascendant) && Number.isFinite(chart.rising)) longitudes.Ascendant = chart.rising;
  if (!Number.isFinite(longitudes.Midheaven) && Number.isFinite(chart.midheaven)) longitudes.Midheaven = chart.midheaven;
  const houses = Array.isArray(chart.houses) && chart.houses.length === 12
    ? chart.houses
    : Number.isFinite(chart.rising) ? Array.from({ length: 12 }, (_, index) => mod(chart.rising + index * 30)) : [];
  const aspectEntries = chartAspects(longitudes, [...corePlanets, 'Ascendant', 'Midheaven']);
  const byGroup = (entries) => Object.fromEntries(Object.entries(mapLifeAspectGroups).map(([group, keys]) => [
    group,
    entries.filter((entry) => keys.includes(entry.tipo)).map(({ aspecto, texto }) => ({ aspecto, texto }))
  ]));
  const visao_planetas = corePlanets
    .filter((planet) => Number.isFinite(longitudes[planet]))
    .map((planet, originalOrder) => {
      const signId = signAt(longitudes[planet]);
      const linkedAspects = aspectEntries.filter((aspect) =>
        (aspect.firstPlanet === planet && corePlanets.includes(aspect.secondPlanet))
        || (aspect.secondPlanet === planet && corePlanets.includes(aspect.firstPlanet))
      ).map(mapLifeAspectItem).filter(Boolean);
      const grouped = byGroup(linkedAspects);
      const aspectCount = grouped.facilidades.length + grouped.desafios.length;
      return {
        planeta: mapLifePlanetCopy[planet][0],
        subtitulo: mapLifePlanetCopy[planet][2],
        tema: mapLifePlanetCopy[planet][1],
        aspectosRelevantes: aspectCount,
        texto_signo: interpretationData?.summaries?.planetSigns?.[`${planetIds[planet]}:${signId}`] || '',
        ...grouped,
        _planet: planet,
        _order: originalOrder,
        _aspectCount: aspectCount
      };
    })
    .filter((planet) => planet._planet === 'Moon' || planet._aspectCount > 0)
    .sort((first, second) => second._aspectCount - first._aspectCount || first._order - second._order)
    .slice(0, 4)
    .map(({ _planet, _order, _aspectCount, ...planet }) => planet);
  const visao_casas = houses.length ? Array.from({ length: 12 }, (_, index) => index + 1)
    .map((houseId) => {
      const planetsInHouse = corePlanets.filter((planet) => Number.isFinite(longitudes[planet]) && houseAtLongitude(longitudes[planet], houses, orbLimit) === houseId);
      if (!planetsInHouse.length) return null;
      const signId = signAt(houses[houseId - 1]);
      return {
        casa: houseId,
        area: mapLifeAreas[houseId],
        texto_signo: interpretationData?.summaries?.houseSigns?.[`${signId}:${houseId}`] || '',
        influencias: planetsInHouse.map((planet) => ({ tema: mapLifePlanetCopy[planet][2], tone: mapLifePlanetTone(planet, aspectEntries, corePlanets) })),
        _influenceCount: planetsInHouse.length,
        _houseOrder: houseId
      };
    }).filter(Boolean)
    .sort((first, second) => second._influenceCount - first._influenceCount || first._houseOrder - second._houseOrder)
    .slice(0, 4)
    .map(({ _influenceCount, _houseOrder, ...house }) => house) : [];
  return { visao_planetas, visao_casas };
}

function renderMapLifeAspectList(entries, tone) {
  if (!entries?.length) return '';
  const label = tone === 'easy' ? 'Facilidades' : 'Desafios';
  return `<section class="map-life-aspect-group map-life-aspect-group--${tone}" aria-label="${label}"><ul>${entries.map((entry) => `<li><p>${formatAspectInterpretationText(entry.texto)}</p></li>`).join('')}</ul></section>`;
}

function renderMapLifeDashboard(data) {
  const planetCards = (data.visao_planetas || []).map((planet) => `<article class="map-life-card map-life-card--planet">
    <header class="map-life-card-heading"><div><h3>${escapeHtml(planet.subtitulo || '')}</h3><span class="map-life-card-count">${planet.aspectosRelevantes || 0} ${planet.aspectosRelevantes === 1 ? 'aspecto' : 'aspectos'}</span></div></header>
    ${planet.texto_signo ? `<section class="map-life-base"><h4>Como isso aparece</h4><p>${formatInterpretationText(planet.texto_signo)}</p></section>` : ''}
    ${renderMapLifeAspectList(planet.facilidades, 'easy')}
    ${renderMapLifeAspectList(planet.desafios, 'challenge')}
  </article>`).join('');
  const houseCards = (data.visao_casas || []).map((house) => {
    const influenceCount = house.influencias?.length || 0;
    return `<article class="map-life-card map-life-card--house">
    <header class="map-life-card-heading"><div><h3>${escapeHtml(house.area || '')}</h3><span class="map-life-card-count">${influenceCount} ${influenceCount === 1 ? 'influência' : 'influências'}</span></div></header>
    ${house.texto_signo ? `<section class="map-life-base"><h4>O que se destaca</h4><p>${formatInterpretationText(house.texto_signo)}</p></section>` : ''}
    ${house.influencias?.length ? `<section class="map-life-house-planets"><h4>Temas presentes</h4><ul>${house.influencias.map(({ tema, tone }) => `<li class="map-life-house-theme map-life-house-theme--${tone}">${escapeHtml(tema)}</li>`).join('')}</ul></section>` : ''}
  </article>`;
  }).join('');
  const hasPlanets = Boolean(planetCards);
  const hasHouses = Boolean(houseCards);
  if (!hasPlanets && !hasHouses) return '';
  return `<section class="map-life-dashboard" aria-label="Resumo visual do Mapa da Vida">
    <div class="map-life-dashboard-intro"><h2>1. PONTOS MAIS IMPORTANTES DO SEU MAPA</h2><p>Veja os temas em destaque e as áreas da vida que requerem mais atenção.</p></div>
    ${hasPlanets ? `<section class="map-life-view map-life-view--focus" aria-labelledby="map-life-focus-title"><h3 class="map-life-view-title" id="map-life-focus-title">Temas em destaque</h3><div class="map-life-card-grid">${planetCards}</div></section>` : ''}
    ${hasHouses ? `<section class="map-life-view" aria-labelledby="map-life-areas-title"><h3 class="map-life-view-title" id="map-life-areas-title">Áreas da vida</h3><div class="map-life-card-grid">${houseCards}</div></section>` : ''}
    <div class="interpretation-aspect-legend interpretation-aspect-legend--chapter map-life-dashboard-legend" aria-label="Temas em vermelho indicam desafios; temas em verde indicam facilidades"><span class="interpretation-aspect-legend-label--challenge"><i class="interpretation-aspect-legend-swatch interpretation-aspect-legend-swatch--challenge" aria-hidden="true"></i>Desafios</span><span class="interpretation-aspect-legend-label--easy"><i class="interpretation-aspect-legend-swatch interpretation-aspect-legend-swatch--easy" aria-hidden="true"></i>Facilidades</span></div>
  </section>`;
}

function renderNatalInterpretation(content, chart) {
  const longitudes = visibleLongitudes(chart.longitudes || {});
  if (mapaSemHora) {
    HORA_DEPENDENTES.forEach((point) => { delete longitudes[point]; });
    if (luaIncerta) delete longitudes.Moon;
  }
  else {
    if (!Number.isFinite(longitudes.Ascendant) && Number.isFinite(chart.rising)) longitudes.Ascendant = chart.rising;
    if (!Number.isFinite(longitudes.Midheaven) && Number.isFinite(chart.midheaven)) longitudes.Midheaven = chart.midheaven;
  }
  const houses = chart.houses.length === 12 ? chart.houses : Array.from({ length: 12 }, (_, index) => mod(chart.rising + index * 30));
  const aspects = chartAspects(longitudes);
  const planetLabels = { Sun: 'Sol', Moon: 'Lua', Mercury: 'Mercúrio', Venus: 'Vênus', Mars: 'Marte', Jupiter: 'Júpiter', Saturn: 'Saturno', Uranus: 'Urano', Neptune: 'Netuno', Pluto: 'Plutão', Ascendant: 'Ascendente', Midheaven: 'Meio do Céu' };
  const chapterAspectLegend = `<div class="interpretation-aspect-legend interpretation-aspect-legend--chapter" aria-label="Desafios em vermelho; Facilidades em verde"><span class="interpretation-aspect-legend-label--challenge">Desafios</span><span class="interpretation-aspect-legend-label--easy">Facilidades</span></div>`;
  const appendChapterLegendToLastCard = (cards) => {
    const items = cards.filter(Boolean);
    if (!items.length) return '';
    const lastCardIndex = items.length - 1;
    const closingTagIndex = items[lastCardIndex].lastIndexOf('</article>');
    if (closingTagIndex < 0) items[lastCardIndex] += chapterAspectLegend;
    else items[lastCardIndex] = `${items[lastCardIndex].slice(0, closingTagIndex)}${chapterAspectLegend}${items[lastCardIndex].slice(closingTagIndex)}`;
    return items.join('');
  };
  const section = (title, introduction, cards, modifier = '', extraMarkup = '') => {
    const isChapter = ['interpretation-topic--chapter', 'interpretation-topic--shared-start', 'interpretation-topic--shared-follow'].some((className) => modifier.includes(className));
    const cardMarkup = isChapter ? appendChapterLegendToLastCard(cards) : cards.join('');
    return `<section class="interpretation-topic ${modifier}"><h3 class="interpretation-subtitle">${title}</h3><p class="interpretation-introduction">${introduction}</p><div class="interpretation-grid">${cardMarkup}${extraMarkup}</div></section>`;
  };
  const housePlanets = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
  const interpretationCard = (title, entries, groupedAspects = null) => {
    const paragraphs = entries.length
      ? entries.map(({ text, symbols, label, tone }) => {
        const symbolMarkup = symbols.map(({ value, type, color }) => `<span class="interpretation-symbol interpretation-symbol--${type}"${color ? ` style="color:${color}"` : ''} aria-hidden="true">${escapeHtml(value)}</span>`).join('<span class="interpretation-symbol-separator" aria-hidden="true"> </span>');
        const reference = symbols.length ? ` <span class="interpretation-symbol-reference" role="img" aria-label="${escapeHtml(label)}">${symbolMarkup}</span>` : '';
        const formattedText = formatInterpretationText(text || 'Interpretação indisponível.');
        const textMarkup = tone ? `<span class="interpretation-entry-text interpretation-entry-text--${tone}">${formattedText}</span>` : formattedText;
        const paragraph = `<p>${textMarkup}${reference}</p>`;
        const toneLabel = tone === 'easy' ? 'Facilidades' : 'Desafios';
        return tone ? `<section class="interpretation-aspect-group interpretation-aspect-group--${tone} interpretation-house-planet-entry" aria-label="${toneLabel}">${paragraph}</section>` : paragraph;
      }).join('')
      : '<p>Interpretação indisponível.</p>';
    return `<article class="interpretation-card"><h4>${escapeHtml(title)}</h4>${paragraphs}${renderGroupedAspects(groupedAspects)}</article>`;
  };
  const aspectGroups = (entries) => Object.fromEntries(Object.entries(mapLifeAspectGroups).map(([group, keys]) => [
    group,
    entries.filter((entry) => keys.includes(entry.aspectType))
  ]));
  const renderGroupedAspects = (groups) => {
    if (!groups) return '';
    const groupMarkup = [
      ['facilidades', 'easy'],
      ['desafios', 'challenge']
    ].map(([key, tone]) => {
      const entries = groups[key] || [];
      if (!entries.length) return '';
      const paragraphs = entries.map(({ text, symbols, label }) => {
        const symbolMarkup = symbols.map(({ value, type, color }) => `<span class="interpretation-symbol interpretation-symbol--${type}"${color ? ` style="color:${color}"` : ''} aria-hidden="true">${escapeHtml(value)}</span>`).join('<span class="interpretation-symbol-separator" aria-hidden="true"> </span>');
        const reference = symbols.length ? ` <span class="interpretation-symbol-reference" role="img" aria-label="${escapeHtml(label)}">${symbolMarkup}</span>` : '';
        return `<p>${formatAspectInterpretationText(text || 'Interpretação indisponível.')}${reference}</p>`;
      }).join('');
      const label = tone === 'easy' ? 'Facilidades' : 'Desafios';
      return `<section class="interpretation-aspect-group interpretation-aspect-group--${tone}" aria-label="${label}">${paragraphs}</section>`;
    }).join('');
    return groupMarkup;
  };
  const signColor = (signId) => signColors[signElements[signId]] || colors.ink;
  const planetGlyph = (planet) => ({
    value: objectLabels[planet] || objectGlyphs[planet] || '',
    type: objectLabels[planet] ? 'point-label' : 'mandala',
    color: Number.isFinite(longitudes[planet]) ? signColor(signAt(longitudes[planet])) : colors.ink
  });
  const signGlyph = (signId) => ({ value: signGlyphs[signId], type: 'mandala', color: signColor(signId) });
  const planetSignEntry = (planet) => {
    const signId = signAt(longitudes[planet]);
    return {
      text: interpretationText('planetSigns', `${planetIds[planet]}:${signId}`),
      label: `${planetLabels[planet] || objectNames[planet]} no signo ${signNames[signId]}`,
      symbols: [planetGlyph(planet), signGlyph(signId)]
    };
  };
  const financialPlanetSignEntry = (planet) => {
    const signId = signAt(longitudes[planet]);
    return {
      text: interpretationData?.financialPlanetSigns?.[`${planet}:${signId}`] || '',
      label: `${planetLabels[planet] || objectNames[planet]} no signo ${signNames[signId]}`,
      symbols: [planetGlyph(planet), signGlyph(signId)]
    };
  };
  const houseSignEntry = (houseId) => {
    const signId = signAt(houses[houseId - 1]);
    return {
      text: interpretationText('houseSigns', `${signId}:${houseId}`),
      label: `Casa ${romanNumeral(houseId)} no signo ${signNames[signId]}`,
      symbols: [
        { value: romanNumeral(houseId), type: 'point-label', color: signColor(signId) },
        signGlyph(signId)
      ]
    };
  };
  const house8Entry = (collection) => {
    const signId = signAt(houses[7]);
    return {
      text: interpretationData?.house8Interpretations?.[collection]?.[`${signId}:8`]
        || interpretationText('houseSigns', `${signId}:8`),
      label: `Casa VIII no signo ${signNames[signId]}`,
      symbols: [
        { value: romanNumeral(8), type: 'point-label', color: signColor(signId) },
        signGlyph(signId)
      ]
    };
  };
  const libidoEntry = () => {
    if (!Number.isFinite(longitudes.Venus) || !Number.isFinite(longitudes.Mars)) {
      return { text: '', label: '', symbols: [] };
    }
    const distance = Math.min(mod(longitudes.Venus - longitudes.Mars), mod(longitudes.Mars - longitudes.Venus));
    const category = distance <= 90 ? 'interiorizada' : 'exteriorizada';
    return {
      text: interpretationData?.house8Interpretations?.libido?.[category] || '',
      label: `Libido ${category} · distância Vênus e Marte: ${distance.toFixed(1)}°`,
      symbols: [planetGlyph('Venus'), planetGlyph('Mars')]
    };
  };
  const aspectEntries = (planet, excludedPlanets = []) => aspects
    .filter((aspect) => {
      if (aspect.firstPlanet !== planet && aspect.secondPlanet !== planet) return false;
      const otherPlanet = aspect.firstPlanet === planet ? aspect.secondPlanet : aspect.firstPlanet;
      return !excludedPlanets.includes(otherPlanet);
    })
    .map((aspect) => {
      const aspectKey = Object.keys(aspectNames).find((key) => aspectNames[key] === aspect.name);
      const aspectId = ['conjunction', 'sextile', 'square', 'trine', 'opposition'].indexOf(aspectKey);
      const firstId = planetIds[aspect.firstPlanet];
      const secondId = planetIds[aspect.secondPlanet];
      const text = interpretationText('aspects', `${aspectId}:${firstId}:${secondId}`) || interpretationText('aspects', `${aspectId}:${secondId}:${firstId}`);
      const firstName = planetLabels[aspect.firstPlanet] || objectNames[aspect.firstPlanet] || aspect.firstPlanet;
      const secondName = planetLabels[aspect.secondPlanet] || objectNames[aspect.secondPlanet] || aspect.secondPlanet;
      return {
        text,
        aspectType: aspectKey,
        label: `${firstName} ${aspectGlyphNames[aspectKey]} ${secondName}`,
        symbols: [
          planetGlyph(aspect.firstPlanet),
          { value: aspectGlyphs[aspectKey] || '', type: 'aspect', color: aspectColors[aspectKey] },
          planetGlyph(aspect.secondPlanet)
        ]
      };
    });
  const housePlanetEntries = (houseId) => housePlanets
    .filter((planet) => Number.isFinite(longitudes[planet]) && houseAtLongitude(longitudes[planet], houses, orbLimit) === houseId)
    .map((planet) => ({
      text: interpretationText('planetHouses', `${planetIds[planet]}:${houseId}`) || interpretationText('houses', `${houseId}`),
      label: `${planetLabels[planet] || objectNames[planet]} na Casa ${romanNumeral(houseId)}`,
      symbols: [
        planetGlyph(planet),
        { value: romanNumeral(houseId), type: 'point-label', color: signColor(signAt(houses[houseId - 1])) }
      ],
      tone: mapLifePlanetTone(planet, aspects, housePlanets)
    }));
  const planetTopicCard = (title, planet, excludedPlanets = []) => {
    const linkedAspects = aspectEntries(planet, excludedPlanets);
    return interpretationCard(title, [planetSignEntry(planet)], aspectGroups(linkedAspects));
  };
  const sunAscendantWhoYouAreCard = () => {
    const sunSignId = signAt(longitudes.Sun);
    const ascendantSignId = signAt(houses[0]);
    const entry = interpretationData?.sunAscendantInterpretations?.[`${sunSignId}:${ascendantSignId}`];
    if (!entry) return interpretationCard('QUEM VOCÊ É', [planetSignEntry('Sun'), houseSignEntry(1)]);
    return `<article class="interpretation-card interpretation-sun-ascendant-card"><h4>QUEM VOCÊ É</h4><p><strong>Chave:</strong> ${escapeHtml(entry.key)}</p><section><h5>Quem Você É</h5><p>${formatInterpretationText(entry.whoYouAre)}</p></section><section><h5 class="interpretation-entry-text--challenge">Dificuldades e Sombras</h5><p>${formatInterpretationText(entry.challenges)}</p></section></article>`;
  };
  const houseTopicCard = (title, houseId, includePlanets = true) => interpretationCard(title, [
    houseSignEntry(houseId),
    ...(includePlanets ? housePlanetEntries(houseId) : [])
  ]);
  const house8TopicCard = (title, collection, includePlanets = true) => interpretationCard(title, [
    house8Entry(collection),
    ...(includePlanets ? housePlanetEntries(8) : [])
  ]);
  const houseAndAspectsTopicCard = (title, houseId, aspectPlanet, excludedPlanets = []) => {
    const linkedAspects = aspectEntries(aspectPlanet, excludedPlanets);
    return interpretationCard(title, [houseSignEntry(houseId), ...housePlanetEntries(houseId)], aspectGroups(linkedAspects));
  };

  const interpretationTitleMarkup = '<h2 class="interpretation-main-title">MAPA DA VIDA | INTERPRETAÇÃO</h2>';
  const presentationMarkup = `<section class="interpretation-bookend interpretation-bookend--opening interpretation-topic--opening" aria-label="Apresentação do Mapa da Vida"><blockquote><p>“Quem olha para fora sonha, quem olha para dentro acorda.”</p><cite>Jung</cite></blockquote><p>O Mapa da Vida é uma leitura do seu céu no momento em que você nasceu, mas, mais do que isso, é um convite pra você se olhar por dentro. Aqui, a astrologia não é sentença nem prisão: é linguagem simbólica. É bússola. É uma ferramenta de autoconhecimento que te ajuda a entender como você age, sente, pensa, ama e constrói a vida.</p><p>Assim como os Reis Magos seguiram a luz das estrelas, o Mapa da Vida é um convite pra você reconhecer a luz que indica o seu caminho, não para te dizer quem você deve ser, mas pra te lembrar de quem você já é.</p><p>Respira. Lê com calma. Isso não é um manual de instruções: é um guia.</p><p class="interpretation-section-list-title"><strong>Seções do Mapa</strong></p><ol class="interpretation-section-list"><li>Pontos mais importantes do seu Mapa</li><li>Temperamento</li><li>Quem Você É</li><li>Suas Raízes Psicológicas</li><li>Sua Mente</li><li>Amor e Relacionamentos</li><li>Propósito e Espiritualidade</li><li>Amadurecimento e Carreira</li><li>Tribo e Originalidade</li><li>Transformações e Sexualidade</li><li>Mandala e Legenda</li><li>Resumo</li></ol><p class="interpretation-section-list-closing">Encerramento</p></section>`;
  const closingMarkup = `<section class="interpretation-bookend interpretation-bookend--closing" aria-labelledby="map-life-closing-title"><h3 id="map-life-closing-title">ENCERRAMENTO</h3><blockquote><p>Assim como os Reis Magos seguiram a estrela à procura de Jesus, que você siga o Mapa da Vida, pois ele indica o caminho para se tornar quem você é.</p></blockquote><button type="button" class="print-button interpretation-print-footer" id="print-chart-footer"><span aria-hidden="true">⎙</span> Imprimir / salvar PDF</button></section>`;
  const temperamentText = interpretationText('temperament', dominantElementKey(longitudes));
  const temperamentCard = interpretationCard('ELEMENTO PREDOMINANTE', [{ text: temperamentText, symbols: [], label: '' }]);
  const reportCloneMarkup = (source, idSuffix, extraClass = '') => {
    const clone = source?.cloneNode(true);
    if (!clone) return '';
    if (extraClass) clone.classList.add(extraClass);
    const elements = [clone, ...clone.querySelectorAll('[id]')];
    const idMap = new Map(elements.filter((element) => element.id).map((element) => [element.id, `${element.id}-${idSuffix}`]));
    elements.forEach((element) => {
      if (idMap.has(element.id)) element.id = idMap.get(element.id);
      ['aria-labelledby', 'aria-describedby', 'aria-controls'].forEach((attribute) => {
        const value = element.getAttribute(attribute);
        if (value) element.setAttribute(attribute, value.split(/\s+/).map((id) => idMap.get(id) || id).join(' '));
      });
    });
    return clone.outerHTML;
  };
  const reportMetadataMarkup = reportCloneMarkup(document.querySelector('#chart-metadata'), 'report', 'interpretation-report-metadata');
  const sunAscendantEntry = interpretationData?.sunAscendantInterpretations?.[`${signAt(longitudes.Sun)}:${signAt(houses[0])}`];
  const coverPreviewText = sunAscendantEntry?.summary?.whoYouAre || sunAscendantEntry?.whoYouAre?.match(/^[\s\S]*?[.!?](?=\s|$)/)?.[0] || '';
  const coverPreviewMarkup = coverPreviewText
    ? `<section class="interpretation-cover-preview" aria-label="Prévia de Quem Você É"><h3>Um pouco sobre você</h3><p>${formatInterpretationText(coverPreviewText)}</p></section>`
    : '';
  let mandalaMarkup = '';
  try {
    const mandalaImage = document.querySelector('#chart')?.toDataURL('image/png');
    if (mandalaImage) mandalaMarkup = `<figure class="interpretation-final-mandala"><h4>MANDALA</h4><img src="${mandalaImage}" alt="Mandala astrológica do Mapa da Vida"><figcaption>Posições dos planetas, casas e aspectos</figcaption></figure>`;
  } catch {
    mandalaMarkup = '<p class="interpretation-final-mandala-note">A mandala não pôde ser preparada para impressão.</p>';
  }
  const signLegendMarkup = `<div class="interpretation-sign-legend" aria-label="Legenda dos signos">${signNames.map((name, signId) => `<span><i class="interpretation-sign-legend-glyph" style="color:${signColor(signId)}">${signGlyphs[signId]}</i><span>${escapeHtml(name)}</span></span>`).join('')}</div>`;
  const planetHouseTablesMarkup = reportCloneMarkup(document.querySelector('.planet-house-tables'), 'report')
    .replace(/<\/div>$/, `${signLegendMarkup}</div>`);
  const aspectMatrixMarkup = reportCloneMarkup(document.querySelector('#natal-aspect-section'), 'report');
  const finalVisualsMarkup = `<section class="interpretation-final-visuals" aria-labelledby="interpretation-final-visuals-title"><h3 class="interpretation-subtitle" id="interpretation-final-visuals-title">11. MANDALA E LEGENDA</h3><div class="interpretation-final-overview">${mandalaMarkup}${planetHouseTablesMarkup}</div><div class="interpretation-retrograde-legend" aria-label="Legenda das notações"><span><strong>R</strong> indica planeta em movimento retrógrado.</span><span>As casas são identificadas por algarismos romanos (I a XII).</span></div>${aspectMatrixMarkup}</section>`;
  const temperamentGraphicMarkup = `<div class="interpretation-temperament-chart"><div class="balance-tables interpretation-temperament-graphic" aria-label="Distribuição de elementos, ritmos e pólos">${balanceTablesContentMarkup(longitudes)}</div></div>`;
  const financialTopicsMarkup = `<section class="interpretation-finance-subtopic" aria-labelledby="interpretation-finance-title"><h4 id="interpretation-finance-title">FINANÇAS / ENTRADA DE RECURSOS</h4><div class="interpretation-grid">${interpretationCard('DINHEIRO REGISTRADO', [financialPlanetSignEntry('Venus')])}${interpretationCard('DINHEIRO NÃO REGISTRADO', [financialPlanetSignEntry('Mercury')])}${interpretationCard('DINHEIRO DE INVESTIMENTO', [financialPlanetSignEntry('Jupiter')])}</div></section>`;
  const mapLifeDashboardData = createMapLifeDashboardData(mapaSemHora ? { ...chart, longitudes, houses: [], rising: NaN, midheaven: NaN } : chart);
  const mapLifeDashboardMarkup = renderMapLifeDashboard(mapLifeDashboardData);
  const summaryAspectEntries = (planet, excludedPlanets = []) => aspects
    .filter((aspect) => {
      if (aspect.firstPlanet !== planet && aspect.secondPlanet !== planet) return false;
      const otherPlanet = aspect.firstPlanet === planet ? aspect.secondPlanet : aspect.firstPlanet;
      return !excludedPlanets.includes(otherPlanet);
    })
    .map((aspect) => {
      const aspectKey = Object.keys(aspectNames).find((key) => aspectNames[key] === aspect.name);
      const aspectId = ['conjunction', 'sextile', 'square', 'trine', 'opposition'].indexOf(aspectKey);
      const firstId = planetIds[aspect.firstPlanet];
      const secondId = planetIds[aspect.secondPlanet];
      if (aspectId < 0 || !Number.isFinite(firstId) || !Number.isFinite(secondId)) return null;
      const text = interpretationData?.summaries?.aspects?.[`${aspectId}:${firstId}:${secondId}`]
        || interpretationData?.summaries?.aspects?.[`${aspectId}:${secondId}:${firstId}`];
      return text ? { text, aspectType: aspectKey, symbols: [], label: '' } : null;
    }).filter(Boolean);
  const summaryCard = (title, entries, groupedAspects = null, extraMarkup = '') => {
    const paragraphs = entries.filter((entry) => entry.text).map((entry) => `<p>${formatInterpretationText(entry.text)}</p>`).join('');
    if (!paragraphs && !groupedAspects && !extraMarkup) return '';
    return `<article class="interpretation-card map-life-summary-card"><h4>${escapeHtml(title)}</h4>${paragraphs}${renderGroupedAspects(groupedAspects)}${extraMarkup}</article>`;
  };
  const summaryPlanetCard = (title, planet, excludedPlanets = [], includeAspects = true) => {
    const signId = signAt(longitudes[planet]);
    const text = interpretationData?.summaries?.planetSigns?.[`${planetIds[planet]}:${signId}`] || '';
    const linkedAspects = includeAspects ? summaryAspectEntries(planet, excludedPlanets) : [];
    return summaryCard(title, [{ text }], aspectGroups(linkedAspects));
  };
  const financialSummaryCard = (title, planet) => {
    const signId = signAt(longitudes[planet]);
    const text = interpretationData?.financialPlanetSigns?.summaries?.[`${planet}:${signId}`] || '';
    return summaryCard(title, [{ text }]);
  };
  const house8SummaryCard = (title, collection) => {
    const signId = signAt(houses[7]);
    const text = interpretationData?.house8Interpretations?.summaries?.[collection]?.[`${signId}:8`] || '';
    return summaryCard(title, [{ text }]);
  };
  const libidoSummaryEntry = () => {
    if (!Number.isFinite(longitudes.Venus) || !Number.isFinite(longitudes.Mars)) return { text: '' };
    const distance = Math.min(mod(longitudes.Venus - longitudes.Mars), mod(longitudes.Mars - longitudes.Venus));
    const category = distance <= 90 ? 'interiorizada' : 'exteriorizada';
    return { text: interpretationData?.house8Interpretations?.summaries?.libido?.[category] || '' };
  };
  const summaryHouseCard = (title, houseId, aspectPoint = null, excludedPlanets = [], includeHouseThemes = true) => {
    const signId = signAt(houses[houseId - 1]);
    const text = interpretationData?.summaries?.houseSigns?.[`${signId}:${houseId}`] || '';
    const planetsInHouse = includeHouseThemes
      ? housePlanets.filter((planet) => Number.isFinite(longitudes[planet])
        && houseAtLongitude(longitudes[planet], houses, orbLimit) === houseId)
      : [];
    const themes = planetsInHouse.map((planet) => ({
      title: mapLifePlanetCopy[planet][2],
      tone: mapLifePlanetTone(planet, aspects, housePlanets)
    }));
    const themesMarkup = themes.length
      ? `<section class="map-life-summary-themes"><h5>Temas presentes</h5><ul>${themes.map(({ title, tone }) => `<li class="map-life-summary-theme map-life-summary-theme--${tone}">${escapeHtml(title)}</li>`).join('')}</ul></section>`
      : '';
    const linkedAspects = aspectPoint ? summaryAspectEntries(aspectPoint, excludedPlanets) : [];
    return summaryCard(title, [{ text }], aspectPoint ? aspectGroups(linkedAspects) : null, themesMarkup);
  };
  const summaryChapter = (title, cards) => `<section class="map-life-summary-chapter"><h4 class="map-life-summary-chapter-title">${title}</h4><div class="map-life-summary-grid">${appendChapterLegendToLastCard(cards)}</div></section>`;

  // Versão enxuta para quem não sabe a hora: só os planetas nos signos e os aspectos entre eles.
  // Sem ascendente, meio do céu, casas e mandala (dependem da hora exata).
  function renderLeituraSemHora() {
    // Fica de fora o elemento predominante (o cálculo pesa ascendente e meio do céu) e, se a Lua
    // mudou de signo no dia, a "Forma de sentir". As seções são numeradas na ordem em que aparecem.
    const capitulos = [
      { titulo: 'QUEM VOCÊ É', nome: 'Quem Você É', intro: 'Aqui começa tudo: o que te move por dentro e a força com que você vai atrás do que quer.', cartoes: () => [
        planetTopicCard('MOTIVAÇÃO', 'Sun'),
        planetTopicCard('FORÇA DE VONTADE', 'Mars', ['Sun', 'Moon', 'Mercury', 'Venus'])
      ], resumo: () => [
        summaryPlanetCard('MOTIVAÇÃO', 'Sun'),
        summaryPlanetCard('FORÇA DE VONTADE', 'Mars', ['Sun', 'Moon', 'Mercury', 'Venus'])
      ] },
      luaIncerta ? null : { titulo: 'SUAS RAÍZES PSICOLÓGICAS', nome: 'Suas Raízes Psicológicas', intro: 'Esta parte fala da sua vida emocional e do seu mundo interno: o que te dá segurança, o que te acolhe e de onde vêm seus sentimentos mais profundos.', cartoes: () => [
        planetTopicCard('FORMA DE SENTIR', 'Moon', ['Sun'])
      ], resumo: () => [summaryPlanetCard('FORMA DE SENTIR', 'Moon', ['Sun'])] },
      { titulo: 'SUA MENTE', nome: 'Sua Mente', intro: 'Aqui o assunto é o seu jeito de pensar, aprender e se comunicar. Como você processa informações, como fala e como organiza as ideias.', cartoes: () => [
        planetTopicCard('FORMA DE PENSAR E SE COMUNICAR', 'Mercury', ['Sun', 'Moon'])
      ], resumo: () => [summaryPlanetCard('FORMA DE PENSAR E SE COMUNICAR', 'Mercury', ['Sun', 'Moon'])] },
      { titulo: 'AMOR E RELACIONAMENTOS', nome: 'Amor e Relacionamentos', intro: 'Afetos e prazer. Aqui você entende como você ama e o que te atrai.', cartoes: () => [
        planetTopicCard('FORMA DE AMAR', 'Venus', ['Sun', 'Moon', 'Mercury'])
      ], resumo: () => [summaryPlanetCard('FORMA DE AMAR', 'Venus', ['Sun', 'Moon', 'Mercury'])] },
      { titulo: 'PROPÓSITO E ESPIRITUALIDADE', nome: 'Propósito e Espiritualidade', intro: 'Fé, espiritualidade e sentido de vida. Aqui você vai olhar o que te expande, no que você acredita e o que te conecta com algo maior.', cartoes: () => [
        planetTopicCard('FORMA DE ACREDITAR E EXPANDIR', 'Jupiter', ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars']),
        planetTopicCard('FORMA DE SE CONECTAR COM O INVISÍVEL', 'Neptune', ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus'])
      ], resumo: () => [
        summaryPlanetCard('FORMA DE ACREDITAR E EXPANDIR', 'Jupiter', ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars']),
        summaryPlanetCard('FORMA DE SE CONECTAR COM O INVISÍVEL', 'Neptune', ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus'])
      ] },
      { titulo: 'AMADURECIMENTO E CARREIRA', nome: 'Amadurecimento e Carreira', intro: 'Responsabilidades, dinheiro e recursos. Aqui você entende como amadurece, o que constrói na prática e como lida com o que ganha.', extra: financialTopicsMarkup, cartoes: () => [
        planetTopicCard('FORMA DE AMADURECER E RESPONSABILIDADES', 'Saturn', ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter'])
      ], resumo: () => [
        summaryPlanetCard('FORMA DE AMADURECER E RESPONSABILIDADES', 'Saturn', ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter']),
        financialSummaryCard('DINHEIRO REGISTRADO', 'Venus'),
        financialSummaryCard('DINHEIRO NÃO REGISTRADO', 'Mercury'),
        financialSummaryCard('DINHEIRO DE INVESTIMENTO', 'Jupiter')
      ] },
      { titulo: 'TRIBO E ORIGINALIDADE', nome: 'Tribo e Originalidade', intro: 'Ideias e o que te torna único. Aqui você vê o que te faz diferente e como você se atualiza.', modificador: 'interpretation-topic--shared-start', cartoes: () => [
        planetTopicCard('FORMA DE SE DIFERENCIAR E SE ATUALIZAR', 'Uranus', ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'])
      ], resumo: () => [summaryPlanetCard('FORMA DE SE DIFERENCIAR E SE ATUALIZAR', 'Uranus', ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'])] },
      { titulo: 'TRANSFORMAÇÕES E SEXUALIDADE', nome: 'Transformações e Sexualidade', intro: 'Crises, desejo e renascimentos. Aqui você mergulha no que te transforma por dentro.', modificador: 'interpretation-topic--shared-follow', cartoes: () => [
        interpretationCard('FORMA DE SE TRANSFORMAR', [planetSignEntry('Pluto')]),
        interpretationCard('LIBIDO', [libidoEntry()])
      ], resumo: () => [
        summaryPlanetCard('FORMA DE SE TRANSFORMAR', 'Pluto', [], false),
        summaryCard('LIBIDO', [libidoSummaryEntry()])
      ] }
    ].filter(Boolean);
    // 1 = Pontos mais importantes; os capítulos vêm em seguida; o Resumo fecha.
    const numeroResumo = capitulos.length + 2;
    const secoes = ['Pontos mais importantes do seu Mapa', ...capitulos.map((c) => c.nome), 'Resumo'];
    const apresentacao = presentationMarkup.replace(/<ol class="interpretation-section-list">[\s\S]*?<\/ol>/, `<ol class="interpretation-section-list">${secoes.map((s) => `<li>${s}</li>`).join('')}</ol>`);
    const dadosNascimento = currentNatalInput
      ? `<p class="sem-hora-dados">${escapeHtml(currentNatalInput.name || '')} · ${escapeHtml(currentNatalInput.date.split('-').reverse().join('/'))} · ${escapeHtml(currentNatalInput.place || '')} · hora não informada</p>`
      : '';
    const aviso = `<section class="interpretation-bookend interpretation-bookend--opening sem-hora-aviso" aria-label="Leitura sem a hora de nascimento"><p class="capitulo-aviso-olho">Leitura sem a hora de nascimento</p>${dadosNascimento}<p>Como a hora em que você nasceu não foi informada, esta leitura traz o que dá para dizer com segurança a partir da data: o que te motiva, como você ${luaIncerta ? '' : 'sente, '}pensa, ama, amadurece e se transforma, e como essas forças conversam entre si.</p><p>Ficam de fora as partes que dependem da hora exata, como as áreas da vida (família, carreira, parcerias, amizades), o jeito como você se apresenta ao mundo e o seu temperamento (o elemento que predomina em você).</p>${luaIncerta ? '<p>No dia em que você nasceu, a parte do seu mapa ligada às emoções mudou de tom ao longo do dia. Sem a hora, não dá para saber qual vale para você, então a sua “Forma de sentir” também fica de fora.</p>' : ''}${avisoEstudoHoraMarkup}</section>`;
    const painel = mapLifeDashboardMarkup.replace(' e as áreas da vida que requerem mais atenção', '');
    const resumo = `<section class="map-life-summary" aria-labelledby="map-life-summary-title"><h3 class="interpretation-subtitle" id="map-life-summary-title">${numeroResumo}. RESUMO</h3><p class="interpretation-introduction">Uma versão resumida da sua leitura.</p>${capitulos.map((c, i) => summaryChapter(`${i + 1}. ${c.titulo}`, c.resumo())).join('')}</section>`;
    const corpo = capitulos.map((c, i) => section(`${i + 2}. ${c.titulo}`, c.intro, c.cartoes(), c.modificador || 'interpretation-topic--chapter', c.extra || '')).join('');
    content.innerHTML = `${interpretationTitleMarkup}${apresentacao}${aviso}${painel}${corpo}${resumo}${closingMarkup}`;
  }
  const summaryMarkup = `<section class="map-life-summary" aria-labelledby="map-life-summary-title"><h3 class="interpretation-subtitle" id="map-life-summary-title">12. RESUMO</h3><p class="interpretation-introduction">Uma versão resumida da interpretação do seu Mapa da Vida.</p>${summaryChapter('1. PONTOS MAIS IMPORTANTES DO SEU MAPA', [
    summaryCard('TEMAS EM DESTAQUE', [{ text: mapLifeDashboardData.visao_planetas.map(({ subtitulo, aspectosRelevantes }) => `${subtitulo} (${aspectosRelevantes} ${aspectosRelevantes === 1 ? 'aspecto' : 'aspectos'})`).join(' · ') || 'Nenhum tema em destaque identificado.' }]),
    summaryCard('ÁREAS DA VIDA', [{ text: mapLifeDashboardData.visao_casas.map(({ area }) => area).join(' · ') || 'Nenhuma área com influências identificada.' }])
  ])}${summaryChapter('2. TEMPERAMENTO', [summaryCard('ELEMENTO PREDOMINANTE', [{ text: temperamentText || 'Não foi possível determinar o elemento predominante.' }])])}${summaryChapter('3. QUEM VOCÊ É', [
    (() => {
      const sunSignId = signAt(longitudes.Sun);
      const ascendantSignId = signAt(houses[0]);
      const combinedSummary = interpretationData?.sunAscendantInterpretations?.[`${sunSignId}:${ascendantSignId}`]?.summary;
      return summaryCard('QUEM VOCÊ É', combinedSummary ? [
        { text: combinedSummary.whoYouAre || '' },
        { text: combinedSummary.challenges || '' }
      ] : []);
    })(),
    summaryPlanetCard('MOTIVAÇÃO', 'Sun', ['Ascendant', 'Midheaven']),
    summaryHouseCard('COMO O MUNDO TE VÊ / COMO VÊ O MUNDO', 1, 'Ascendant', ['Midheaven'], false),
    summaryPlanetCard('FORÇA DE VONTADE', 'Mars', ['Sun', 'Ascendant', 'Moon', 'Mercury', 'Venus', 'Midheaven'])
  ])}${summaryChapter('4. SUAS RAÍZES PSICOLÓGICAS', [
    summaryPlanetCard('FORMA DE SENTIR', 'Moon', ['Sun', 'Ascendant', 'Midheaven']),
    summaryHouseCard('FAMÍLIA DE BASE OU CONSTITUÍDA', 4)
  ])}${summaryChapter('5. SUA MENTE', [
    summaryPlanetCard('FORMA DE PENSAR E SE COMUNICAR', 'Mercury', ['Sun', 'Ascendant', 'Moon', 'Midheaven']),
    summaryHouseCard('COMO VOCÊ APRENDE', 3)
  ])}${summaryChapter('6. AMOR E RELACIONAMENTOS', [
    summaryPlanetCard('FORMA DE AMAR', 'Venus', ['Sun', 'Ascendant', 'Moon', 'Mercury', 'Midheaven']),
    summaryHouseCard('CASAMENTO, PARCERIAS OU SOCIEDADE', 7),
    summaryHouseCard('CRIANÇA INTERIOR E CRIATIVIDADE', 5)
  ])}${summaryChapter('7. PROPÓSITO E ESPIRITUALIDADE', [
    summaryPlanetCard('FORMA DE ACREDITAR E EXPANDIR', 'Jupiter', ['Sun', 'Ascendant', 'Moon', 'Mercury', 'Venus', 'Mars', 'Midheaven']),
    summaryHouseCard('BUSCA POR SENTIDO E ESTILO DE VIDA', 9),
    summaryPlanetCard('FORMA DE SE CONECTAR COM O INVISÍVEL', 'Neptune', ['Sun', 'Ascendant', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Midheaven']),
    summaryHouseCard('O QUE ENCONTRA QUANDO OLHA PARA DENTRO DE SI', 12)
  ])}${summaryChapter('8. AMADURECIMENTO E CARREIRA', [
    summaryPlanetCard('FORMA DE AMADURECER E RESPONSABILIDADES', 'Saturn', ['Sun', 'Ascendant', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Midheaven']),
    summaryHouseCard('CARREIRA, METAS E REALIZAÇÕES', 10, 'Midheaven', ['Ascendant']),
    summaryHouseCard('ROTINA, SAÚDE E PRIORIDADES', 6),
    summaryHouseCard('VALORES PESSOAIS', 2),
    financialSummaryCard('DINHEIRO REGISTRADO', 'Venus'),
    financialSummaryCard('DINHEIRO NÃO REGISTRADO', 'Mercury'),
    financialSummaryCard('DINHEIRO DE INVESTIMENTO', 'Jupiter')
  ])}${summaryChapter('9. TRIBO E ORIGINALIDADE', [
    summaryPlanetCard('FORMA DE SE DIFERENCIAR E SE ATUALIZAR', 'Uranus', ['Sun', 'Ascendant', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Midheaven', 'Saturn']),
    summaryHouseCard('AMIZADES, GRUPOS E OBJETIVOS', 11)
  ])}${summaryChapter('10. TRANSFORMAÇÕES E SEXUALIDADE', [
    summaryPlanetCard('FORMA DE SE TRANSFORMAR', 'Pluto', [], false),
    house8SummaryCard('CRISES, RESSIGNIFICAÇÕES E RENASCIMENTOS', 'crises'),
    summaryCard('SEXUALIDADE E LIBIDO', [
      { text: interpretationData?.house8Interpretations?.summaries?.sexuality?.[`${signAt(houses[7])}:8`] || '' },
      libidoSummaryEntry()
    ])
  ])}</section>`;
  if (mapaSemHora) {
    renderLeituraSemHora();
    aplicarCapitulo(content);
    return;
  }
  content.innerHTML = `${interpretationTitleMarkup}${presentationMarkup}${reportMetadataMarkup}${coverPreviewMarkup}${mapLifeDashboardMarkup}${section('2. TEMPERAMENTO', 'Antes de entrar nos detalhes, vamos olhar o conjunto. Aqui você descobre qual elemento predomina em você (fogo, terra, ar ou água) e como essa mistura molda o seu jeito de ser.', [temperamentCard], 'interpretation-topic--temperament', temperamentGraphicMarkup)}${section('3. QUEM VOCÊ É', 'Aqui começa tudo. Vamos olhar sua essência, sua personalidade e a forma como você se apresenta ao mundo. É o seu jeito de ser e agir no dia a dia.', [
    sunAscendantWhoYouAreCard(),
    planetTopicCard('MOTIVAÇÃO', 'Sun', ['Ascendant', 'Midheaven']),
    interpretationCard('COMO O MUNDO TE VÊ / COMO VÊ O MUNDO', [houseSignEntry(1)], aspectGroups(aspectEntries('Ascendant', ['Midheaven']))),
    planetTopicCard('FORÇA DE VONTADE', 'Mars', ['Sun', 'Ascendant', 'Moon', 'Mercury', 'Venus', 'Midheaven'])
  ], 'interpretation-topic--chapter')}${section('4. SUAS RAÍZES PSICOLÓGICAS', 'Esta parte fala da sua vida emocional, da sua família e do seu mundo interno. É onde você entende o que te dá segurança, o que te acolhe e de onde vêm seus sentimentos mais profundos.', [
    planetTopicCard('FORMA DE SENTIR', 'Moon', ['Sun', 'Ascendant', 'Midheaven']),
    houseTopicCard('FAMÍLIA DE BASE OU CONSTITUÍDA', 4)
  ], 'interpretation-topic--chapter')}${section('5. SUA MENTE', 'Aqui o assunto é o seu jeito de pensar, aprender e se comunicar. Como você processa informações, como estuda, como fala e como organiza as ideias.', [
    planetTopicCard('FORMA DE PENSAR E SE COMUNICAR', 'Mercury', ['Sun', 'Ascendant', 'Moon', 'Midheaven']),
    houseTopicCard('COMO VOCÊ APRENDE', 3)
  ], 'interpretation-topic--chapter')}${section('6. AMOR E RELACIONAMENTOS', 'Relacionamentos, afetos e prazer. Aqui você entende como você ama, o que te atrai, como se relaciona a dois e o que te dá alegria e criatividade.', [
    planetTopicCard('FORMA DE AMAR', 'Venus', ['Sun', 'Ascendant', 'Moon', 'Mercury', 'Midheaven']),
    houseTopicCard('CASAMENTO, PARCERIAS OU SOCIEDADE', 7),
    houseTopicCard('CRIANÇA INTERIOR E CRIATIVIDADE', 5)
  ], 'interpretation-topic--chapter')}${section('7. PROPÓSITO E ESPIRITUALIDADE', 'Fé, espiritualidade e sentido de vida. Aqui você vai olhar o que te expande, no que você acredita, o que te conecta com algo maior e o que habita seu mundo interior.', [
    planetTopicCard('FORMA DE ACREDITAR E EXPANDIR', 'Jupiter', ['Sun', 'Ascendant', 'Moon', 'Mercury', 'Venus', 'Mars', 'Midheaven']),
    houseTopicCard('BUSCA POR SENTIDO E ESTILO DE VIDA', 9),
    planetTopicCard('FORMA DE SE CONECTAR COM O INVISÍVEL', 'Neptune', ['Sun', 'Ascendant', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Midheaven']),
    houseTopicCard('O QUE ENCONTRA QUANDO OLHA PARA DENTRO DE SI', 12)
  ], 'interpretation-topic--chapter')}${section('8. AMADURECIMENTO E CARREIRA', 'Trabalho, carreira, dinheiro, saúde e responsabilidades. Aqui você entende como realiza seus projetos, o que constrói na prática e como lida com valores e recursos.', [
    planetTopicCard('FORMA DE AMADURECER E RESPONSABILIDADES', 'Saturn', ['Sun', 'Ascendant', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Midheaven']),
    houseAndAspectsTopicCard('CARREIRA, METAS E REALIZAÇÕES', 10, 'Midheaven', ['Ascendant']),
    houseTopicCard('ROTINA, SAÚDE E PRIORIDADES', 6),
    houseTopicCard('VALORES PESSOAIS', 2)
  ], 'interpretation-topic--chapter', financialTopicsMarkup)}${section('9. TRIBO E ORIGINALIDADE', 'Amizades, grupos, ideias e o que te torna único. Aqui você vê como se relaciona com o coletivo, quais são seus projetos de futuro e o que te faz diferente.', [
    planetTopicCard('FORMA DE SE DIFERENCIAR E SE ATUALIZAR', 'Uranus', ['Sun', 'Ascendant', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Midheaven', 'Saturn']),
    houseTopicCard('AMIZADES, GRUPOS E OBJETIVOS', 11)
  ], 'interpretation-topic--shared-start')}${section('10. TRANSFORMAÇÕES E SEXUALIDADE', 'Crises, sexualidade, perdas e renascimentos. Aqui você mergulha no que te transforma por dentro, no que precisa morrer pra renascer e nas mudanças profundas da sua vida.', [
    interpretationCard('FORMA DE SE TRANSFORMAR', [planetSignEntry('Pluto')]),
    house8TopicCard('CRISES, RESSIGNIFICAÇÕES E RENASCIMENTOS', 'crises'),
    interpretationCard('SEXUALIDADE E LIBIDO', [house8Entry('sexuality'), libidoEntry()])
  ], 'interpretation-topic--shared-follow')}${finalVisualsMarkup}${summaryMarkup}${closingMarkup}`;
  aplicarCapitulo(content);
}

// Produtos que são um capítulo do Mapa da Vida (?capitulo=… junto de ?meu-mapa=1):
// o mapa é montado igualzinho, com os mesmos textos de data/, e só o pedaço do produto fica na tela.
const CAPITULOS_DO_MAPA = {
  'quem-voce-e': { nome: 'Quem Você É', secao: '3. QUEM VOCÊ É', cartao: 'QUEM VOCÊ É', onde: 'a primeira parte da seção 3, “Quem Você É”' },
  'como-voce-ama': { nome: 'Como Você Ama', secao: '6. AMOR E RELACIONAMENTOS', cartao: 'FORMA DE AMAR', onde: 'a “Forma de amar”, da seção 6, “Amor e Relacionamentos”' },
  'mapa-da-vida-resumido': { nome: 'Resumo', resumo: true, onde: 'a seção 12, o “Resumo”, com um pouco de cada parte do seu mapa' }
};
const capituloPedido = CAPITULOS_DO_MAPA[new URLSearchParams(window.location.search).get('capitulo')] || null;

function aplicarCapitulo(content) {
  if (!capituloPedido) return;
  const textoDe = (el) => (el?.textContent || '').trim().toUpperCase();
  // Na leitura sem a hora a numeração das seções muda: compara só o nome da seção
  const semNumero = (texto) => texto.replace(/^\d+\.\s*/, '');
  let pedaco = null;
  if (capituloPedido.resumo) {
    pedaco = content.querySelector('.map-life-summary');
  } else {
    pedaco = [...content.querySelectorAll('section.interpretation-topic')]
      .find((s) => semNumero(textoDe(s.querySelector('.interpretation-subtitle'))) === semNumero(capituloPedido.secao));
    const grade = pedaco?.querySelector('.interpretation-grid');
    const cartao = grade && [...grade.querySelectorAll(':scope > article.interpretation-card')]
      .find((a) => textoDe(a.querySelector('h4')) === capituloPedido.cartao);
    if (cartao) {
      // A legenda Desafios/Facilidades fica no último cartão da seção: leva para o cartão que fica
      const legenda = grade.querySelector('.interpretation-aspect-legend--chapter');
      if (legenda && !cartao.contains(legenda)) cartao.append(legenda);
      [...grade.children].forEach((filho) => { if (filho !== cartao) filho.remove(); });
    } else if (mapaSemHora) pedaco = null; // o cartão do capítulo depende da hora: mostra o aviso abaixo
  }
  if (!pedaco) {
    // Sem a hora, alguns capítulos (ex.: Quem Você É) não existem: avisa em vez de mostrar outra coisa
    if (mapaSemHora) content.innerHTML = `<h2 class="interpretation-main-title">MAPA DA VIDA | ${escapeHtml(capituloPedido.nome.toUpperCase())}</h2><section class="interpretation-bookend interpretation-bookend--opening sem-hora-aviso"><p class="capitulo-aviso-olho">Este capítulo precisa da hora de nascimento</p><p>Esta parte da leitura depende da hora exata em que você nasceu, e ela não foi informada.</p>${avisoEstudoHoraMarkup}</section>`;
    return; // com a hora: sem o pedaço, mostra o mapa como está, para não deixar a pessoa sem nada
  }
  const titulo = content.querySelector('.interpretation-main-title');
  if (titulo) titulo.textContent = `MAPA DA VIDA | ${capituloPedido.nome.toUpperCase()}`;
  const dados = content.querySelector('.interpretation-report-metadata');
  const encerramento = content.querySelector('.interpretation-bookend--closing');
  const aviso = document.createElement('section');
  aviso.className = 'interpretation-bookend interpretation-bookend--opening capitulo-aviso';
  // Sem a hora a numeração das seções muda: o aviso não cita o número
  const ondeDoCapitulo = mapaSemHora
    ? capituloPedido.onde.replace(/, da seção \d+, /, ', de ').replace(/^a seção \d+, o “Resumo”, com um pouco de cada parte do seu mapa$/, 'o “Resumo”, com um pouco de cada parte')
    : capituloPedido.onde;
  aviso.innerHTML = `<p class="capitulo-aviso-olho">Um capítulo do Mapa da Vida</p><p>Esta é ${escapeHtml(ondeDoCapitulo)} do seu Mapa da Vida. O Mapa da Vida completo tem 12 seções e mostra cada parte de você em detalhe.</p>`;
  const convite = document.createElement('section');
  convite.className = 'capitulo-convite';
  convite.innerHTML = '<p><strong>Gostou?</strong> Isto é só um pedacinho. O Mapa da Vida completo traz quem você é, como sente, pensa, ama, trabalha e se transforma.</p><a class="editorial-button" href="produto.html?p=mapa-da-vida">Conhecer o Mapa da Vida completo →</a>';
  content.replaceChildren(...[titulo, aviso, dados, pedaco, convite, encerramento].filter(Boolean));
}

function renderInterpretation() {
  const content = document.querySelector('#interpretation-content');
  const interpretationChart = document.querySelector('#map-type')?.value === 'solar' && currentSolarChart ? currentSolarChart : currentChart;
  if (!content || !interpretationChart || !interpretationData) return;
  if (document.querySelector('#map-type')?.value !== 'solar') {
    renderNatalInterpretation(content, interpretationChart);
    return;
  }
  const houses = interpretationChart.houses.length === 12 ? interpretationChart.houses : Array.from({ length: 12 }, (_, index) => mod(interpretationChart.rising + index * 30));
  const entries = Object.entries(visibleLongitudes(interpretationChart.longitudes)).filter(([planet, longitude]) => planetIds[planet] !== undefined && Number.isFinite(longitude));
  const placementMarkup = entries.map(([planet, longitude]) => {
    const planetId = planetIds[planet];
    const signId = signAt(longitude);
    const houseId = houseAtLongitude(longitude, houses, orbLimit);
    const signText = interpretationText('planetSigns', `${planetId}:${signId}`);
    const houseText = interpretationText('planetHouses', `${planetId}:${houseId}`) || interpretationText('houses', `${houseId}`);
    return `<article class="interpretation-card"><h3>${escapeHtml(objectNames[planet] || planet)} em ${escapeHtml(signNames[signId])}</h3><p>${formatInterpretationText(signText || 'Interpretação específica indisponível.')}</p><h4>Na casa ${houseId}</h4><p>${escapeHtml(houseText || 'Texto de planeta na casa indisponivel.')}</p></article>`;
  }).join('');
  const houseSignMarkup = houses.map((cusp, index) => {
    const houseId = index + 1;
    const signId = signAt(cusp);
    const text = interpretationText('houseSigns', `${signId}:${houseId}`);
    return `<article class="interpretation-card"><h3>Casa ${houseId} abre em ${escapeHtml(toDegreeText(cusp))} ${escapeHtml(signNames[signId])}</h3><p>${escapeHtml(text || 'Texto de signo na casa indisponivel.')}</p></article>`;
  }).join('');
  const aspectEntries = chartAspects(interpretationChart.longitudes);
  const aspectMarkup = aspectEntries.map(({ firstPlanet, secondPlanet, name, color }) => {
    const definition = Object.entries(aspectNames).find(([, label]) => label === name);
    const aspectId = definition ? ['conjunction', 'sextile', 'square', 'trine', 'opposition'].indexOf(definition[0]) : -1;
    const firstId = planetIds[firstPlanet];
    const secondId = planetIds[secondPlanet];
    const text = interpretationText('aspects', `${aspectId}:${firstId}:${secondId}`) || interpretationText('aspects', `${aspectId}:${secondId}:${firstId}`);
    return `<article class="interpretation-card aspect-card"><h3 style="color:${color}">${escapeHtml(objectNames[firstPlanet])} / ${escapeHtml(objectNames[secondPlanet])} · ${escapeHtml(name)}</h3><p>${escapeHtml(text || 'Texto deste aspecto indisponivel.')}</p></article>`;
  }).join('');
  const title = document.querySelector('#map-type')?.value === 'solar' ? 'Interpretação do Mapa do ano' : 'Interpretação do Mapa da vida';
  content.innerHTML = `<h3 class="interpretation-subtitle">${title}</h3><h3 class="interpretation-subtitle">Casas nos signos</h3><div class="interpretation-grid">${houseSignMarkup}</div><h3 class="interpretation-subtitle">Planetas nos signos e casas</h3><div class="interpretation-grid">${placementMarkup}</div><h3 class="interpretation-subtitle">Aspectos selecionados</h3><div class="interpretation-grid">${aspectMarkup || '<p class="readout-empty">Nenhum aspecto selecionado.</p>'}</div>`;
}

function chartAspects(longitudes, selectedPlanets = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Ascendant', 'Midheaven']) {
  const aspectDefinitions = [
    { key: 'conjunction', angle: 0, orb: 8, color: aspectColors.conjunction },
    { key: 'sextile', angle: 60, orb: 5, color: aspectColors.sextile },
    { key: 'square', angle: 90, orb: 6, color: aspectColors.square },
    { key: 'trine', angle: 120, orb: 6, color: aspectColors.trine },
    { key: 'opposition', angle: 180, orb: 8, color: aspectColors.opposition }
  ];
  const visible = visibleLongitudes(longitudes);
  const aspectPlanets = selectedPlanets.filter((planet) => Number.isFinite(visible[planet]));
  const aspects = [];

  for (let firstIndex = 0; firstIndex < aspectPlanets.length; firstIndex += 1) {
    const firstPlanet = aspectPlanets[firstIndex];
    for (let secondIndex = firstIndex + 1; secondIndex < aspectPlanets.length; secondIndex += 1) {
      const secondPlanet = aspectPlanets[secondIndex];
      const separation = Math.abs(mod(visible[firstPlanet] - visible[secondPlanet] + 180, 360) - 180);
      const definition = aspectDefinitions.find((candidate) => visibleAspects.has(candidate.key) && Math.abs(separation - candidate.angle) <= Math.min(candidate.orb, orbLimit));
      if (definition) aspects.push({ firstPlanet, secondPlanet, name: aspectNames[definition.key], color: definition.color, orb: Math.abs(separation - definition.angle) });
    }
  }

  return aspects;
}

function showObjectNote(chartData, planet, longitude) {
  const dialog = document.querySelector('#object-note');
  const chartLongitudes = { ...visibleLongitudes(chartData.longitudes), Ascendant: chartData.rising };
  const activePlanets = planetReadoutOrder.filter((item) => Number.isFinite(chartLongitudes[item]));
  const relatedAspects = chartAspects(chartLongitudes, activePlanets).filter((aspect) => aspect.firstPlanet === planet || aspect.secondPlanet === planet);
  const title = document.querySelector('#object-note-title');
  const titleSymbol = title.querySelector('.object-note-title-symbol');
  const titleText = document.querySelector('#object-note-title-text');
  const chartTitle = document.querySelector('#object-note-chart');
  const position = document.querySelector('#object-note-position');
  const aspectList = document.querySelector('#object-note-aspects');

  const normalizedLongitude = roundedLongitude(longitude);
  const itemSignColor = signColors[signElements[signAt(normalizedLongitude)]];
  titleSymbol.textContent = objectLabels[planet] || objectGlyphs[planet] || planet.slice(0, 3).toUpperCase();
  titleSymbol.style.color = itemSignColor;
  titleSymbol.classList.toggle('object-note-title-symbol--label', Boolean(objectLabels[planet]));
  titleText.textContent = objectNames[planet] || planet;
  titleText.style.color = itemSignColor;
  chartTitle.textContent = chartData.title;
  const positionParts = positionText(longitude);
  position.replaceChildren();
  position.style.color = positionParts.signColor;
  const degree = document.createElement('span');
  degree.textContent = positionParts.degree;
  const signGlyph = document.createElement('span');
  signGlyph.className = 'object-note-sign-glyph';
  signGlyph.textContent = positionParts.signGlyph;
  signGlyph.style.color = positionParts.signColor;
  const signName = document.createElement('span');
  signName.textContent = positionParts.signName;
  position.append(degree, signGlyph, signName);
  aspectList.replaceChildren();
  if (relatedAspects.length) {
    relatedAspects.forEach((aspect) => {
      const otherPlanet = aspect.firstPlanet === planet ? aspect.secondPlanet : aspect.firstPlanet;
      const aspectKey = Object.keys(aspectNames).find((key) => aspectNames[key] === aspect.name);
      const item = document.createElement('li');
      const aspectGroup = document.createElement('span');
      aspectGroup.className = 'object-note-aspect-group';
      const aspectSymbol = document.createElement('span');
      aspectSymbol.className = 'object-note-aspect-symbol';
      aspectSymbol.textContent = aspectGlyphs[aspectKey] || '';
      aspectSymbol.style.setProperty('--aspect-color', aspect.color);
      const aspectName = document.createElement('span');
      aspectName.className = 'object-note-aspect-name';
      aspectName.textContent = aspectGlyphNames[aspectKey] || aspect.name;
      aspectGroup.append(aspectSymbol, aspectName);
      const planetGroup = document.createElement('span');
      planetGroup.className = 'object-note-planet-group';
      const planetLongitude = chartLongitudes[otherPlanet];
      const planetColor = Number.isFinite(planetLongitude) ? signColors[signElements[signAt(planetLongitude)]] : colors.ink;
      planetGroup.style.setProperty('--planet-color', planetColor);
      const planetSymbol = document.createElement('span');
      planetSymbol.className = `object-note-planet-symbol${objectLabels[otherPlanet] ? ' object-note-planet-symbol--label' : ''}`;
      planetSymbol.textContent = objectLabels[otherPlanet] || objectGlyphs[otherPlanet] || '';
      const planetName = document.createElement('span');
      planetName.className = 'object-note-planet-name';
      planetName.textContent = objectNames[otherPlanet] || otherPlanet;
      const planetPositionParts = positionText(planetLongitude);
      const planetPosition = document.createElement('span');
      planetPosition.className = 'object-note-planet-position';
      const planetDegree = document.createElement('span');
      planetDegree.textContent = planetPositionParts.degree;
      const planetSignGlyph = document.createElement('span');
      planetSignGlyph.className = 'object-note-planet-sign-glyph';
      planetSignGlyph.textContent = planetPositionParts.signGlyph;
      const planetSignName = document.createElement('span');
      planetSignName.textContent = planetPositionParts.signName;
      planetPosition.append(planetDegree, planetSignGlyph, planetSignName);
      const orb = document.createElement('small');
      orb.className = 'object-note-orb';
      orb.textContent = `Orbe ${aspect.orb.toFixed(1)}°`;
      item.setAttribute('aria-label', `${aspectGlyphNames[aspectKey] || aspect.name} com ${objectNames[otherPlanet] || otherPlanet} em ${planetPositionParts.degree} ${planetPositionParts.signName}, orbe de ${aspect.orb.toFixed(1)} graus`);
      planetGroup.append(planetSymbol, planetName, planetPosition);
      item.append(aspectGroup, planetGroup, orb);
      aspectList.append(item);
    });
  } else {
    const empty = document.createElement('li');
    empty.className = 'object-note-empty';
    empty.textContent = 'Nenhum aspecto dentro dos critérios e da orbe atuais.';
    aspectList.append(empty);
  }
  if (!dialog.open) dialog.showModal();
}

function chartObjectAt(canvasTarget, event) {
  const canvasTargets = canvasTarget.id === 'solar-overlay-chart' ? [canvasTarget, canvas] : [canvasTarget];
  let nearest = null;
  let nearestDistance = Infinity;

  canvasTargets.forEach((target) => {
    const chartData = chartHitTargets.get(target);
    const bounds = target.getBoundingClientRect();
    if (!chartData || !bounds.width || !bounds.height) return;
    const x = (event.clientX - bounds.left) * target.width / bounds.width;
    const y = (event.clientY - bounds.top) * target.height / bounds.height;
    const scale = bounds.width / target.width;
    const hitRadius = Math.max(22, 26 / scale);

    chartData.points.forEach((point) => {
      const distance = Math.hypot(point.x - x, point.y - y);
      if (distance <= hitRadius && distance < nearestDistance) {
        nearest = { chartData, point };
        nearestDistance = distance;
      }
    });
  });
  return nearest;
}

function handleChartPointer(event) {
  const hit = chartObjectAt(event.currentTarget, event);
  event.currentTarget.style.cursor = hit ? 'pointer' : '';
  if (event.type === 'click' && hit) showObjectNote(hit.chartData, hit.point.planet, hit.point.longitude);
}

document.querySelectorAll('#chart-wrap canvas, #solar-pair canvas').forEach((target) => {
  target.addEventListener('click', handleChartPointer);
  target.addEventListener('pointermove', handleChartPointer);
  target.title = 'Clique em um objeto para ver sua posição e seus aspectos';
});

document.querySelector('#object-note-close')?.addEventListener('click', () => document.querySelector('#object-note')?.close());
document.querySelector('#object-note')?.addEventListener('click', (event) => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});

function crossChartAspects(solarLongitudes, natalLongitudes) {
  const aspectDefinitions = [
    { key: 'conjunction', angle: 0, orb: 8, color: aspectColors.conjunction },
    { key: 'sextile', angle: 60, orb: 5, color: aspectColors.sextile },
    { key: 'square', angle: 90, orb: 6, color: aspectColors.square },
    { key: 'trine', angle: 120, orb: 6, color: aspectColors.trine },
    { key: 'opposition', angle: 180, orb: 8, color: aspectColors.opposition }
  ];
  const points = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Ascendant', 'Midheaven'];
  const aspects = [];
  Object.entries(visibleLongitudes(solarLongitudes)).forEach(([firstPlanet, firstLongitude]) => {
    if (!points.includes(firstPlanet) || !Number.isFinite(firstLongitude)) return;
    Object.entries(visibleLongitudes(natalLongitudes)).forEach(([secondPlanet, secondLongitude]) => {
      if (!points.includes(secondPlanet) || !Number.isFinite(secondLongitude)) return;
      const separation = Math.abs(mod(firstLongitude - secondLongitude + 180, 360) - 180);
      const definition = aspectDefinitions.find((candidate) => visibleAspects.has(candidate.key) && Math.abs(separation - candidate.angle) <= Math.min(candidate.orb, orbLimit));
      if (definition) aspects.push({ firstPlanet, secondPlanet, name: aspectNames[definition.key], color: definition.color, orb: Math.abs(separation - definition.angle) });
    });
  });
  return aspects;
}

function renderAspectMatrixTo(container, rowLongitudes, columnLongitudes = null, upperTriangleOnly = false) {
  if (!container) return;
  const rows = visibleLongitudes(rowLongitudes);
  const columns = columnLongitudes ? visibleLongitudes(columnLongitudes) : rows;
  const rowPlanets = planetReadoutOrder.filter((planet) => Number.isFinite(rows[planet]));
  const columnPlanets = planetReadoutOrder.filter((planet) => Number.isFinite(columns[planet]));
  const definitions = [
    { key: 'conjunction', angle: 0, orb: 8, color: aspectColors.conjunction },
    { key: 'sextile', angle: 60, orb: 5, color: aspectColors.sextile },
    { key: 'square', angle: 90, orb: 6, color: aspectColors.square },
    { key: 'trine', angle: 120, orb: 6, color: aspectColors.trine },
    { key: 'opposition', angle: 180, orb: 8, color: aspectColors.opposition }
  ];
  const aspectByPair = new Map();
  rowPlanets.forEach((firstPlanet, rowIndex) => columnPlanets.forEach((secondPlanet, columnIndex) => {
    if (!columnLongitudes && rowIndex >= columnIndex) return;
    const separation = Math.abs(mod(rows[firstPlanet] - columns[secondPlanet] + 180, 360) - 180);
    const definition = definitions.find((candidate) => visibleAspects.has(candidate.key) && Math.abs(separation - candidate.angle) <= Math.min(candidate.orb, orbLimit));
    if (!definition) return;
    const marker = `<span class="aspect-mark aspect-mark--${definition.key}" style="color:${definition.color}" role="img" aria-label="${aspectGlyphNames[definition.key]}" title="${aspectGlyphNames[definition.key]}"></span>`;
    aspectByPair.set(`${firstPlanet}|${secondPlanet}`, marker);
    if (!columnLongitudes) aspectByPair.set(`${secondPlanet}|${firstPlanet}`, marker);
  }));
  const axisSymbol = (planet, source) => {
    const symbol = objectLabels[planet] || objectGlyphs[planet] || planet.slice(0, 3).toUpperCase();
    const symbolClass = objectLabels[planet] ? 'aspect-axis-label' : 'aspect-axis-glyph';
    const color = signColors[signElements[signAt(source[planet])]];
    return `<span class="${symbolClass}" style="color:${color}" title="${escapeHtml(objectNames[planet] || planet)}">${escapeHtml(symbol)}</span>`;
  };
  const corner = '<th class="aspect-matrix-corner" aria-hidden="true"></th>';
  const headers = columnPlanets.map((planet) => `<th scope="col">${axisSymbol(planet, columns)}</th>`).join('');
  const rowsMarkup = rowPlanets.map((firstPlanet, rowIndex) => {
    const cells = columnPlanets.map((secondPlanet, columnIndex) => {
      if (columnLongitudes && rowIndex === columnIndex) return '<td class="aspect-matrix-empty"></td>';
      if (!columnLongitudes && rowIndex === columnIndex) return `<td class="aspect-matrix-diagonal">${axisSymbol(firstPlanet, rows)}</td>`;
      if (!columnLongitudes && upperTriangleOnly && rowIndex > columnIndex) return '<td class="aspect-matrix-empty"></td>';
      return `<td>${aspectByPair.get(`${firstPlanet}|${secondPlanet}`) || ''}</td>`;
    }).join('');
    return `<tr><th scope="row">${axisSymbol(firstPlanet, rows)}</th>${cells}<th scope="row">${axisSymbol(firstPlanet, rows)}</th></tr>`;
  }).join('');
  const footer = `<tfoot><tr>${corner}${headers}${corner}</tr></tfoot>`;
  const legend = Object.entries(aspectGlyphNames).map(([key, label]) => `<span><i class="aspect-mark aspect-mark--${key}" style="color:${aspectColors[key]}" aria-hidden="true"></i>${label}</span>`).join('');
  container.innerHTML = `<div class="aspect-matrix-scroll"><table class="aspect-matrix" aria-label="Matriz de aspectos"><thead><tr>${corner}${headers}${corner}</tr></thead><tbody>${rowsMarkup}</tbody>${footer}</table></div><div class="aspect-matrix-legend">${legend}</div>`;
}

function orbitalLongitude(planet, days) {
  const [n0, nd, i0, id, w0, wd, a0, ad, e0, ed, m0, md] = orbitals[planet];
  const node = radians(n0 + nd * days);
  const inclination = radians(i0 + id * days);
  const perihelion = radians(w0 + wd * days);
  const axis = a0 + ad * days;
  const eccentricity = e0 + ed * days;
  const meanAnomaly = radians(mod(m0 + md * days));
  let eccentricAnomaly = meanAnomaly;
  for (let iteration = 0; iteration < 6; iteration += 1) {
    eccentricAnomaly = meanAnomaly + eccentricity * Math.sin(eccentricAnomaly);
  }
  const x = axis * (Math.cos(eccentricAnomaly) - eccentricity);
  const y = axis * Math.sqrt(1 - eccentricity * eccentricity) * Math.sin(eccentricAnomaly);
  const trueAnomaly = Math.atan2(y, x);
  const distance = Math.sqrt(x * x + y * y);
  const heliocentricX = distance * (Math.cos(node) * Math.cos(trueAnomaly + perihelion) - Math.sin(node) * Math.sin(trueAnomaly + perihelion) * Math.cos(inclination));
  const heliocentricY = distance * (Math.sin(node) * Math.cos(trueAnomaly + perihelion) + Math.cos(node) * Math.sin(trueAnomaly + perihelion) * Math.cos(inclination));
  return mod(degrees(Math.atan2(heliocentricY, heliocentricX)));
}

function planetaryLongitudes(jd) {
  const days = jd - 2451543.5;
  const marsLongitude = orbitalLongitude('Mars', days);
  const earthLongitude = marsLongitude + 180;
  const solarDays = jd - 2451545.0;
  const meanLongitude = mod(280.459 + 0.98564736 * solarDays);
  const meanAnomaly = radians(mod(357.529 + 0.98560028 * solarDays));
  const solarLongitude = mod(meanLongitude + 1.9148 * Math.sin(meanAnomaly) + 0.0200 * Math.sin(2 * meanAnomaly) + 0.0003 * Math.sin(3 * meanAnomaly));
  const result = { Sun: solarLongitude };
  Object.keys(orbitals).forEach((planet) => {
    result[planet] = mod(orbitalLongitude(planet, days) + (earthLongitude - marsLongitude) * 0.02);
  });
  result.Moon = mod(218.316 + 13.176396 * days + 6.289 * Math.sin(radians(134.963 + 13.064993 * days)));
  return result;
}

function retrogradePlanetsBetween(before, after) {
  const planets = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
  return new Set(planets.filter((planet) => Number.isFinite(before[planet])
    && Number.isFinite(after[planet])
    && mod(after[planet] - before[planet] + 180) - 180 < 0));
}

function approximateGeocentricLongitudes(jd) {
  const days = jd - 2451543.5;
  const earthLongitude = radians(mod(planetaryLongitudes(jd).Sun + 180));
  const result = {};
  Object.keys(orbitals).forEach((planet) => {
    const elements = orbitals[planet];
    const [axis0, axisRate, eccentricity0, eccentricityRate, mean0, meanRate] = elements.slice(6);
    const axis = axis0 + axisRate * days;
    const eccentricity = eccentricity0 + eccentricityRate * days;
    const meanAnomaly = radians(mod(mean0 + meanRate * days));
    let eccentricAnomaly = meanAnomaly;
    for (let iteration = 0; iteration < 6; iteration += 1) eccentricAnomaly = meanAnomaly + eccentricity * Math.sin(eccentricAnomaly);
    const radius = axis * (1 - eccentricity * Math.cos(eccentricAnomaly));
    const heliocentricLongitude = radians(orbitalLongitude(planet, days));
    const x = radius * Math.cos(heliocentricLongitude) - Math.cos(earthLongitude);
    const y = radius * Math.sin(heliocentricLongitude) - Math.sin(earthLongitude);
    result[planet] = mod(degrees(Math.atan2(y, x)));
  });
  return result;
}

function retrogradePlanetsAt(jd) {
  return retrogradePlanetsBetween(approximateGeocentricLongitudes(jd - 0.5), approximateGeocentricLongitudes(jd + 0.5));
}

function shiftCalendarDate(date, dayOffset) {
  const [year, month, day] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day + dayOffset)).toISOString().slice(0, 10);
}

function ascendant(jd, latitude, longitude) {
  const centuries = (jd - 2451545) / 36525;
  const sidereal = mod(280.46061837 + 360.98564736629 * (jd - 2451545) + longitude + 0.000387933 * centuries * centuries);
  const obliquity = radians(23.4393 - 0.013 * centuries);
  return mod(degrees(Math.atan2(-Math.cos(radians(sidereal)), Math.sin(radians(sidereal)) * Math.cos(obliquity) + Math.tan(radians(latitude)) * Math.sin(obliquity))) + 180);
}

function buildFallbackChart(data) {
  const name = data.name || 'visitante';
  const location = cityData(data.place) || cities['sao paulo'];
  const [latitude, longitude, zone] = location;
  const jd = julianDate(data.date, data.time, effectiveZone(data.place, data.daylightSaving));
  const longitudes = planetaryLongitudes(jd);
  longitudes.Moon = correctedMoonLongitude(longitudes.Moon);
  const rising = ascendant(jd, latitude, longitude);

  return {
    chartTitle: `Mapa de ${name}`,
    centerSign: signs[signAt(longitudes.Sun)],
    centerDegree: toDegreeText(longitudes.Sun),
    sunSign: signNames[signAt(longitudes.Sun)],
    moonSign: signNames[signAt(longitudes.Moon)],
    risingSign: signNames[signAt(rising)],
    status: cityData(data.place) ? 'Mapa calculado com data, hora e coordenadas.' : 'Cidade nao reconhecida: usamos Sao Paulo como referencia.',
    longitudes,
    rising,
    houses: Array.from({ length: 12 }, (_, index) => mod(rising + index * 30))
  };
}

function chartFromJulian(jd, place, title) {
  const location = cityData(place) || cities['sao paulo'];
  const [latitude, longitude] = location;
  const longitudes = planetaryLongitudes(jd);
  longitudes.Moon = correctedMoonLongitude(longitudes.Moon);
  const rising = ascendant(jd, latitude, longitude);
  return {
    chartTitle: title,
    longitudes: { ...longitudes, Midheaven: mod(rising + 270) },
    midheaven: mod(rising + 270),
    rising,
    houses: Array.from({ length: 12 }, (_, index) => mod(rising + index * 30)),
    status: cityData(place) ? 'Revolucao calculada com data, hora e local do aniversario.' : 'Cidade nao reconhecida: usamos Sao Paulo como referencia.'
  };
}

function localDateTimeFromJulian(jd, zone) {
  const localDate = new Date((jd - 2440587.5 + zone / 24) * 86400000);
  const pad = (value) => String(value).padStart(2, '0');
  return {
    date: `${localDate.getUTCFullYear()}-${pad(localDate.getUTCMonth() + 1)}-${pad(localDate.getUTCDate())}`,
    time: `${pad(localDate.getUTCHours())}:${pad(localDate.getUTCMinutes())}`
  };
}

function shiftLocalDateTime(date, time, hours) {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const shifted = new Date(Date.UTC(year, month - 1, day, hour, minute) + hours * 3600000);
  const pad = (value) => String(value).padStart(2, '0');
  return {
    date: `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`,
    time: `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`
  };
}

async function solarReturnChart(natalChart, natalData, solarYear, solarPlace) {
  const location = cityData(solarPlace) || cities['sao paulo'];
  const [, , baseZone] = location;
  const natalSun = natalChart.longitudes.Sun;
  const natalLocation = cityData(natalData.place) || cities['sao paulo'];
  const natalDaylightSaving = await hasHistoricalBrazilianDst(natalData.place, natalData.date);
  const natalJd = julianDate(natalData.date, natalData.time, effectiveZone(natalData.place, natalDaylightSaving));
  const fallbackNatalSun = planetaryLongitudes(natalJd).Sun;
  const solarCorrection = degrees(Math.atan2(Math.sin(radians(natalSun - fallbackNatalSun)), Math.cos(radians(natalSun - fallbackNatalSun))));
  const monthDay = natalData.date.slice(5);
  const approximateDate = `${solarYear}-${monthDay}`;
  const approximateDaylightSaving = await hasHistoricalBrazilianDst(solarPlace, approximateDate);
  const approximateZone = effectiveZone(solarPlace, approximateDaylightSaving);
  const approximateJd = julianDate(approximateDate, '12:00', approximateZone);
  const difference = (jd) => Math.atan2(Math.sin(radians(planetaryLongitudes(jd).Sun + solarCorrection - natalSun)), Math.cos(radians(planetaryLongitudes(jd).Sun + solarCorrection - natalSun)));
  let low = approximateJd - 3;
  let high = approximateJd + 3;
  for (let iteration = 0; iteration < 50; iteration += 1) {
    const middle = (low + high) / 2;
    if (difference(middle) > 0) high = middle;
    else low = middle;
  }
  const returnJd = (low + high) / 2;
  let local = localDateTimeFromJulian(returnJd, baseZone);
  for (let iteration = 0; iteration < 2; iteration += 1) {
    const returnDaylightSaving = await hasHistoricalBrazilianDst(solarPlace, local.date);
    const zonedLocal = localDateTimeFromJulian(returnJd, effectiveZone(solarPlace, returnDaylightSaving));
    if (zonedLocal.date === local.date && zonedLocal.time === local.time) break;
    local = zonedLocal;
  }
  const chart = chartFromJulian(returnJd, solarPlace, `Revolucao Solar ${solarYear}`);
  chart.longitudes.Sun = mod(chart.longitudes.Sun + solarCorrection);
  return { ...chart, returnDate: local.date, returnTime: local.time, returnPlace: solarPlace };
}

async function calculateSolarChart(natalChart, natalData, solarYear, solarPlace) {
  const estimate = await solarReturnChart(natalChart, natalData, solarYear, solarPlace);
  let returnDate = estimate.returnDate;
  let returnTime = estimate.returnTime;
  let solarResult = null;

  if (window.astroWasm && !window.astroWasmLoading) {
    for (let iteration = 0; iteration < 3; iteration += 1) {
      solarResult = await callAstroApi({ name: `${natalData.name} Revolucao Solar`, date: returnDate, time: returnTime, place: solarPlace });
      if (!solarResult.longitudes || !Number.isFinite(solarResult.longitudes.Sun)) break;
      const difference = degrees(Math.atan2(Math.sin(radians(solarResult.longitudes.Sun - natalChart.longitudes.Sun)), Math.cos(radians(solarResult.longitudes.Sun - natalChart.longitudes.Sun))));
      if (Math.abs(difference) < 0.0001) break;
      const shifted = shiftLocalDateTime(returnDate, returnTime, -difference / 0.041);
      returnDate = shifted.date;
      returnTime = shifted.time;
    }
  }

  const chart = solarResult && solarResult.longitudes ? solarResult : estimate;
  const longitudes = withLunarNodes(chart.longitudes);
  if (Number.isFinite(chart.midheaven)) longitudes.Midheaven = chart.midheaven;
  return {
    ...chart,
    chartTitle: `Revolucao Solar ${solarYear}`,
    longitudes,
    rising: chart.rising ?? estimate.rising,
    houses: chart.houses && chart.houses.length === 12 ? chart.houses : estimate.houses,
    midheaven: chart.midheaven,
    returnDate,
    returnTime,
    returnPlace: solarPlace
  };
}

async function callAstroApi(data) {
  const payload = {
    name: data.name,
    date: data.date,
    time: data.time,
    place: data.place
  };
  const daylightSaving = await hasHistoricalBrazilianDst(payload.place, payload.date);
  const [latitude, longitude, utcOffset] = cityData(payload.place) || [NaN, NaN, NaN];

  if (window.astroWasm && typeof window.astroWasm.computeJsonApi === 'function') {
    const json = window.astroWasm.computeJsonApi(payload.name, payload.date, payload.time, payload.place, daylightSaving, latitude, longitude, utcOffset);
    const result = JSON.parse(json);
    if (result.sunLongitude !== undefined) {
      result.longitudes = result.longitudes || { Sun: result.sunLongitude, Moon: result.moonLongitude };
      result.rising = result.ascendantLongitude;
      result.houses = result.houses || [];
      result.centerSign = signs[Number(result.centerSign)] || result.centerSign;
      result.sunSign = signNames[result.sunSignIndex];
      result.moonSign = signNames[result.moonSignIndex];
      result.risingSign = signNames[result.risingSignIndex];
    }
    return { ...result, daylightSaving };
  }

  if (window.astroWasmLoading) {
    return { ...buildFallbackChart({ ...data, daylightSaving }), daylightSaving };
  }

  if (window.location.protocol !== 'file:') {
    try {
      const response = await fetch('/api/natal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, daylightSaving })
      });
      if (response.ok) {
        return { ...await response.json(), daylightSaving };
      }
    } catch (error) {
      console.warn('API real indisponivel, usando fallback local.', error);
    }
  }

  return { ...buildFallbackChart({ ...data, daylightSaving }), daylightSaving };
}

function drawChart(longitudes, rising, houses = [], targetCanvas = canvas, updateReadout = true, transparent = false, outerLayer = false, anchorRising = rising) {
  context = targetCanvas.getContext('2d');
  const size = targetCanvas.width;
  const center = size / 2;
  const radius = size * (document.querySelector('#map-type')?.value === 'solar' ? 0.33 : 0.38);
  const ascendantLongitude = mod(anchorRising || 0);
  const plottedLongitudes = { ...visibleLongitudes(longitudes), Ascendant: rising };
  const chartAngle = (longitude) => radians(180 + ascendantLongitude - mod(longitude));
  const displayAngles = {};
  const displayRadii = {};
  const chartHitPoints = [];
  const displayEntries = Object.entries(plottedLongitudes).filter(([, longitude]) => Number.isFinite(longitude)).sort(([, first], [, second]) => first - second);
  const displayGroups = [];
  displayEntries.forEach((entry) => {
    const currentGroup = displayGroups[displayGroups.length - 1];
    if (!currentGroup || mod(entry[1] - currentGroup[currentGroup.length - 1][1]) > 4) displayGroups.push([entry]);
    else currentGroup.push(entry);
  });
  if (displayGroups.length > 1 && mod(displayGroups[0][0][1] - displayGroups[displayGroups.length - 1][displayGroups[displayGroups.length - 1].length - 1][1]) < 4) {
    displayGroups[0] = displayGroups[displayGroups.length - 1].concat(displayGroups[0]);
    displayGroups.pop();
  }
  displayGroups.forEach((group) => {
    group.forEach(([planet, longitude], index) => {
      displayAngles[planet] = chartAngle(longitude);
      displayRadii[planet] = radius * (0.63 + (index % 3) * 0.065);
    });
  });

  context.clearRect(0, 0, size, size);
  if (!transparent) {
    context.fillStyle = colors.paper;
    context.globalAlpha = 0.94;
    context.fillRect(0, 0, size, size);
    context.globalAlpha = 1;
  }
  context.strokeStyle = colors.line;
  context.lineWidth = 1;

  const houseCusps = houses.length === 12 ? houses : Array.from({ length: 12 }, (_, index) => mod(rising + index * 30));
  const solarHouseRing = !outerLayer && document.querySelector('#map-type')?.value === 'solar';
  const solarChartLayer = currentSolarChart && longitudes === currentSolarChart.longitudes;
  if (!outerLayer) {
  [radius, radius * 0.82, radius * 0.54].forEach((ring) => {
    context.beginPath();
    context.arc(center, center, ring, 0, Math.PI * 2);
    context.stroke();
  });

  for (let degree = 0; degree < 360; degree += 1) {
    const isFiveDegreeMark = degree % 5 === 0;
    const angle = chartAngle(degree);
    context.strokeStyle = colors.ink;
    context.globalAlpha = isFiveDegreeMark ? 0.9 : 0.65;
    context.lineWidth = isFiveDegreeMark ? 1.5 : 0.7;
    context.beginPath();
    context.moveTo(center + Math.cos(angle) * radius * (isFiveDegreeMark ? 0.91 : 0.95), center + Math.sin(angle) * radius * (isFiveDegreeMark ? 0.91 : 0.95));
    context.lineTo(center + Math.cos(angle) * radius, center + Math.sin(angle) * radius);
    context.stroke();
  }
  context.globalAlpha = 1;
  context.lineWidth = 1;

  for (let index = 0; index < 12; index += 1) {
    const boundaryLongitude = index * 30;
    const angle = chartAngle(boundaryLongitude);
    const nextAngle = chartAngle(boundaryLongitude + 30);
    const signColor = signColors[signElements[index]];
    context.fillStyle = signColor;
    context.globalAlpha = 0.12;
    context.beginPath();
    context.moveTo(center + Math.cos(angle) * radius * 0.82, center + Math.sin(angle) * radius * 0.82);
    context.lineTo(center + Math.cos(angle) * radius, center + Math.sin(angle) * radius);
    context.arc(center, center, radius, angle, nextAngle, true);
    context.lineTo(center + Math.cos(nextAngle) * radius * 0.82, center + Math.sin(nextAngle) * radius * 0.82);
    context.arc(center, center, radius * 0.82, nextAngle, angle, false);
    context.closePath();
    context.fill();
    context.globalAlpha = 1;

    const signLongitude = boundaryLongitude + 15;
    const labelAngle = chartAngle(signLongitude);
    context.fillStyle = signColor;
    context.font = '30px Astrovida, "Noto Sans Symbols 2", "Segoe UI Symbol", sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(signGlyphs[index], center + Math.cos(labelAngle) * radius * 0.86, center + Math.sin(labelAngle) * radius * 0.86);
  }

  }

  if (outerLayer) {
    const natalHouseLayer = currentChart && longitudes === currentChart.longitudes;
    context.strokeStyle = colors.ink;
    context.globalAlpha = 0.8;
    context.lineWidth = 1.2;
    context.beginPath();
    context.arc(center, center, radius * 1.02, 0, Math.PI * 2);
    context.stroke();
    context.beginPath();
    context.arc(center, center, radius * 1.18, 0, Math.PI * 2);
    context.stroke();
    houseCusps.forEach((cusp, index) => {
      const angle = chartAngle(cusp);
      context.beginPath();
      context.moveTo(center + Math.cos(angle) * radius * 1.02, center + Math.sin(angle) * radius * 1.02);
      context.lineTo(center + Math.cos(angle) * radius * 1.18, center + Math.sin(angle) * radius * 1.18);
      context.stroke();
      const nextCusp = houseCusps[(index + 1) % 12];
      const midpoint = mod(cusp + mod(nextCusp - cusp) / 2);
      const numberAngle = chartAngle(midpoint);
      context.font = '700 13px DM Mono';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      const numberRadius = radius * 1.08;
      const numberX = center + Math.cos(numberAngle) * numberRadius;
      const numberY = center + Math.sin(numberAngle) * numberRadius;
      if (!natalHouseLayer) {
        context.fillStyle = colors.paper;
        context.globalAlpha = 0.92;
        context.fillRect(numberX - 9, numberY - 9, 18, 18);
      }
      context.globalAlpha = 1;
      context.fillStyle = solarChartLayer ? signColors[signElements[signAt(cusp)]] : colors.ink;
      context.globalAlpha = natalHouseLayer ? 0.82 : 1;
      context.font = natalHouseLayer ? '500 12px DM Mono' : '700 13px DM Mono';
      context.fillText(String(index + 1), numberX, numberY);
      context.globalAlpha = 1;
    });
    context.globalAlpha = 1;
  }

  if (!outerLayer) {
  houseCusps.forEach((cusp, index) => {
    const angle = chartAngle(cusp);
    context.strokeStyle = colors.ink;
    context.globalAlpha = 0.5;
    context.lineWidth = 1.1;
    context.beginPath();
    context.moveTo(center + Math.cos(angle) * radius * 0.54, center + Math.sin(angle) * radius * 0.54);
    context.lineTo(center + Math.cos(angle) * radius * 0.82, center + Math.sin(angle) * radius * 0.82);
    context.stroke();
    context.globalAlpha = 1;
    context.lineWidth = 1;

    const nextCusp = houseCusps[(index + 1) % 12];
    const midpoint = mod(cusp + mod(nextCusp - cusp) / 2);
    const numberAngle = chartAngle(midpoint);
    if (!solarHouseRing) {
      context.fillStyle = signColors[signElements[signAt(cusp)]];
      context.globalAlpha = 1;
      context.font = '700 12px DM Mono';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(String(index + 1), center + Math.cos(numberAngle) * radius * 1.08, center + Math.sin(numberAngle) * radius * 1.08);
    }
    if (!solarHouseRing) {
      const cuspLabelAngle = chartAngle(cusp);
      context.strokeStyle = colors.ink;
      context.globalAlpha = 0.65;
      context.lineWidth = 1;
      context.beginPath();
      context.moveTo(center + Math.cos(cuspLabelAngle) * radius, center + Math.sin(cuspLabelAngle) * radius);
      context.lineTo(center + Math.cos(cuspLabelAngle) * radius * 1.1, center + Math.sin(cuspLabelAngle) * radius * 1.1);
      context.stroke();
      context.globalAlpha = 1;
      context.fillStyle = signColors[signElements[signAt(cusp)]];
      context.font = '700 12px "DM Mono"';
      context.fillText(toDegreeText(cusp), center + Math.cos(cuspLabelAngle) * radius * 1.16, center + Math.sin(cuspLabelAngle) * radius * 1.16);
    }
  });
  }

  if (solarHouseRing) {
    context.strokeStyle = colors.ink;
    context.globalAlpha = 0.8;
    context.lineWidth = 1.2;
    context.beginPath();
    context.arc(center, center, radius * 1.3, 0, Math.PI * 2);
    context.stroke();
    houseCusps.forEach((cusp, index) => {
      const angle = chartAngle(cusp);
      context.beginPath();
      context.moveTo(center + Math.cos(angle) * radius * 1.2, center + Math.sin(angle) * radius * 1.2);
      context.lineTo(center + Math.cos(angle) * radius * 1.3, center + Math.sin(angle) * radius * 1.3);
      context.stroke();
      const nextCusp = houseCusps[(index + 1) % 12];
      const midpoint = mod(cusp + mod(nextCusp - cusp) / 2);
      const numberAngle = chartAngle(midpoint);
      const numberRadius = radius * 1.25;
      const numberX = center + Math.cos(numberAngle) * numberRadius;
      const numberY = center + Math.sin(numberAngle) * numberRadius;
      context.fillStyle = colors.paper;
      context.globalAlpha = 0.94;
      context.fillRect(numberX - 9, numberY - 9, 18, 18);
      context.globalAlpha = 1;
      context.fillStyle = solarChartLayer ? signColors[signElements[signAt(cusp)]] : colors.ink;
      context.font = '700 13px DM Mono';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(String(index + 1), numberX, numberY);
      context.fillStyle = solarChartLayer ? signColors[signElements[signAt(cusp)]] : colors.ink;
      context.font = index === 0 || index === 6 ? '700 11px "DM Mono"' : '700 9px "DM Mono"';
      context.textAlign = index === 0 ? 'right' : index === 6 ? 'left' : Math.cos(angle) > 0.2 ? 'left' : Math.cos(angle) < -0.2 ? 'right' : 'center';
      context.textBaseline = 'middle';
      const labelX = index === 0 ? center - radius * 1.22 : index === 6 ? center + radius * 1.22 : center + Math.cos(angle) * radius * 1.38;
      const labelY = index === 0 || index === 6 ? center + Math.sin(angle) * radius * 1.24 : center + Math.sin(angle) * radius * 1.38;
      context.fillText(toDegreeText(cusp), labelX, labelY);
    });
    context.globalAlpha = 1;
  }

  const aspects = chartAspects(longitudes);

  if (!outerLayer) {
  aspects.forEach(({ firstPlanet, secondPlanet, name, color }) => {
    const firstAngle = displayAngles[firstPlanet] || chartAngle(longitudes[firstPlanet]);
    const secondAngle = displayAngles[secondPlanet] || chartAngle(longitudes[secondPlanet]);
    const firstDistance = outerLayer ? radius * 0.96 : displayRadii[firstPlanet] || radius * 0.74;
    const secondDistance = outerLayer ? radius * 0.96 : displayRadii[secondPlanet] || radius * 0.74;
    context.strokeStyle = color;
    context.globalAlpha = name === aspectNames.conjunction ? 0.95 : 0.75;
    context.lineWidth = name === aspectNames.conjunction ? 2 : 1.3;
    context.beginPath();
    context.moveTo(center + Math.cos(firstAngle) * firstDistance, center + Math.sin(firstAngle) * firstDistance);
    context.lineTo(center + Math.cos(secondAngle) * secondDistance, center + Math.sin(secondAngle) * secondDistance);
    context.stroke();
  });
  context.globalAlpha = 1;
  context.lineWidth = 1;
  }

  Object.entries(plottedLongitudes).forEach(([planet, longitude]) => {
    if (!Number.isFinite(longitude)) return;
    const angle = displayAngles[planet] || chartAngle(longitude);
    const symbolDistance = outerLayer ? radius * 1.1 : displayRadii[planet] || radius * 0.74;
    const x = center + Math.cos(angle) * symbolDistance;
    const y = center + Math.sin(angle) * symbolDistance;
    chartHitPoints.push({ planet, longitude, x, y });
    context.fillStyle = signColors[signElements[signAt(longitude)]];
    context.font = objectLabels[planet] ? '700 12px "DM Mono"' : '22px Astrovida, "Noto Sans Symbols 2", "Segoe UI Symbol", sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(objectLabels[planet] || objectGlyphs[planet] || planet.slice(0, 3).toUpperCase(), x, y);
  });
  chartHitTargets.set(targetCanvas, { longitudes, rising, title: solarChartLayer ? 'Mapa do ano' : 'Mapa da vida', points: chartHitPoints });

  if (updateReadout) {
    const readout = document.querySelector('#planet-readout');
    if (readout) {
      const order = new Map(planetReadoutOrder.map((planet, index) => [planet, index]));
      const readoutEntries = Object.entries(plottedLongitudes)
        .filter(([, longitude]) => Number.isFinite(longitude))
        .sort(([first], [second]) => (order.get(first) ?? Infinity) - (order.get(second) ?? Infinity));
      readout.innerHTML = readoutEntries.map(([planet, longitude]) => {
        const displayLongitude = roundedLongitude(longitude);
        const pointLabel = objectLabels[planet];
        const symbol = pointLabel === 'ASC' || pointLabel === 'EP' ? pointLabel : objectGlyphs[planet] || '';
        const symbolClass = pointLabel === 'ASC' || pointLabel === 'EP' ? ' class="readout-point-label"' : '';
        const signIndex = signAt(displayLongitude);
        const signColor = signColors[signElements[signIndex]];
        const retrogradeMarker = currentRetrogradePlanets.has(planet) ? '<span class="readout-retrograde" aria-label="Movimento retrógrado" title="Movimento retrógrado">R</span>' : '';
        return `<span class="readout-item"><b><i${symbolClass} style="color:${signColor}">${symbol}</i><span class="readout-object-name">${objectNames[planet] || planet}</span></b><small style="color:${signColor}"><span>${toDegreeText(displayLongitude)}</span><span class="readout-sign">${signGlyphs[signIndex]}</span>${retrogradeMarker}</small></span>`;
      }).join('');
    }

    const houseReadout = document.querySelector('#house-readout');
    if (houseReadout) {
      houseReadout.innerHTML = houseCusps.map((cusp, index) => {
        const displayCusp = roundedLongitude(cusp);
        const cuspSignIndex = signAt(displayCusp);
        const cuspDegree = toDegreeText(displayCusp);
        const cuspSignGlyph = signGlyphs[cuspSignIndex];
        const cuspColor = signColors[signElements[cuspSignIndex]];
        const natalHouseStyle = solarHouseRing ? '' : ` style="color:${cuspColor};font-weight:700"`;
        const natalCuspStyle = solarHouseRing ? '' : ` style="color:${cuspColor};font-weight:700"`;
        return `<span class="readout-item"><b${natalHouseStyle}>${romanNumeral(index + 1)}</b><small${natalCuspStyle}><span>${cuspDegree}</span><span class="readout-sign">${cuspSignGlyph}</span></small></span>`;
      }).join('');
    }

    const aspectReadout = document.querySelector('#aspect-readout');
    if (aspectReadout) {
      const matrixLongitudes = visibleLongitudes(longitudes);
      const matrixPlanets = planetReadoutOrder.filter((planet) => Number.isFinite(matrixLongitudes[planet]));
      const matrixAspects = chartAspects(matrixLongitudes, matrixPlanets);
      const aspectByPair = new Map();
      matrixAspects.forEach((aspect) => {
        const key = Object.keys(aspectNames).find((aspectKey) => aspectNames[aspectKey] === aspect.name);
        if (!key) return;
        const marker = `<span class="aspect-mark aspect-mark--${key}" style="color:${aspect.color}" role="img" aria-label="${aspectGlyphNames[key]}" title="${aspectGlyphNames[key]}"></span>`;
        aspectByPair.set(`${aspect.firstPlanet}|${aspect.secondPlanet}`, marker);
        aspectByPair.set(`${aspect.secondPlanet}|${aspect.firstPlanet}`, marker);
      });
      const axisSymbol = (planet) => {
        const symbol = objectLabels[planet] || objectGlyphs[planet] || planet.slice(0, 3).toUpperCase();
        const symbolClass = objectLabels[planet] ? 'aspect-axis-label' : 'aspect-axis-glyph';
        const color = signColors[signElements[signAt(matrixLongitudes[planet])]];
        return `<span class="${symbolClass}" style="color:${color}" title="${escapeHtml(objectNames[planet] || planet)}">${escapeHtml(symbol)}</span>`;
      };
      const columnHeaders = matrixPlanets.map((planet) => `<th scope="col">${axisSymbol(planet)}</th>`).join('');
      const columnFooters = matrixPlanets.map((planet) => `<th scope="col">${axisSymbol(planet)}</th>`).join('');
      const upperTriangleOnly = document.querySelector('#map-type')?.value === 'natal';
      const matrixRows = matrixPlanets.map((firstPlanet, rowIndex) => {
        const rowHeader = `<th scope="row">${axisSymbol(firstPlanet)}</th>`;
        const rowFooter = `<th scope="row">${axisSymbol(firstPlanet)}</th>`;
        const cells = matrixPlanets.map((secondPlanet, columnIndex) => {
          if (rowIndex === columnIndex) return `<td class="aspect-matrix-diagonal">${upperTriangleOnly ? '' : axisSymbol(firstPlanet)}</td>`;
          if (upperTriangleOnly && rowIndex > columnIndex) return '<td class="aspect-matrix-empty"></td>';
          return `<td>${aspectByPair.get(`${firstPlanet}|${secondPlanet}`) || ''}</td>`;
        }).join('');
        return `<tr>${rowHeader}${cells}${rowFooter}</tr>`;
      }).join('');
      const corner = '<th class="aspect-matrix-corner" aria-hidden="true"></th>';
      const bottomAxis = `<tfoot><tr>${corner}${columnFooters}${corner}</tr></tfoot>`;
      const legend = Object.entries(aspectGlyphNames).map(([key, label]) => `<span><i class="aspect-mark aspect-mark--${key}" style="color:${aspectColors[key]}" aria-hidden="true"></i>${label}</span>`).join('');
      aspectReadout.innerHTML = `<div class="aspect-matrix-scroll"><table class="aspect-matrix" aria-label="Matriz de aspectos do mapa"><thead><tr>${corner}${columnHeaders}${corner}</tr></thead><tbody>${matrixRows}</tbody>${bottomAxis}</table></div><div class="aspect-matrix-legend">${legend}</div>`;
    }
  }

}

function renderNatalView() {
  const chartWrap = document.querySelector('#chart-wrap');
  const solarPair = document.querySelector('#solar-pair');
  const overlayCanvas = document.querySelector('#solar-overlay-chart');
  document.querySelector('#chart-title').textContent = 'Mapa da Vida';
  if (chartWrap) chartWrap.hidden = false;
  if (solarPair) solarPair.hidden = true;
  if (overlayCanvas) overlayCanvas.hidden = true;
  document.querySelector('#natal-aspect-section').hidden = false;
  document.querySelector('#solar-aspect-section').hidden = true;
  document.querySelector('#cross-aspect-section').hidden = true;
  if (currentChart) {
    renderBalanceTables(currentChart.longitudes);
    drawChart(currentChart.longitudes, currentChart.rising, currentChart.houses, canvas, true, false);
    renderAspectMatrixTo(document.querySelector('#aspect-readout'), currentChart.longitudes, null, true);
  }
}

function renderSolarLayers() {
  if (!currentChart || !currentSolarChart) return;
  const innerIsSolar = document.querySelector('#solar-inner')?.value !== 'natal';
  const innerChart = innerIsSolar ? currentSolarChart : currentChart;
  const outerChart = innerIsSolar ? currentChart : currentSolarChart;
  const layout = document.querySelector('#solar-layout')?.value || 'overlay';
  const chartWrap = document.querySelector('#chart-wrap');
  const solarPair = document.querySelector('#solar-pair');
  const overlayCanvas = document.querySelector('#solar-overlay-chart');

  document.querySelector('#chart-title').textContent = 'Mapa do Ano';
  document.querySelector('#form-status').textContent = `Retorno do Mapa do ano: ${currentSolarChart.returnDate} ${currentSolarChart.returnTime} · ${currentSolarChart.returnPlace}`;
  renderBalanceTables(innerChart.longitudes);
  document.querySelector('#natal-aspect-section').hidden = false;
  document.querySelector('#solar-aspect-section').hidden = false;
  document.querySelector('#cross-aspect-section').hidden = false;
  renderAspectMatrixTo(document.querySelector('#aspect-readout'), currentChart.longitudes, null, true);
  renderAspectMatrixTo(document.querySelector('#solar-aspect-readout'), currentSolarChart.longitudes, null, true);
  renderAspectMatrixTo(document.querySelector('#solar-cross-readout'), currentChart.longitudes, currentSolarChart.longitudes, false);

  if (layout === 'side-by-side') {
    if (chartWrap) chartWrap.hidden = true;
    if (solarPair) solarPair.hidden = false;
    if (overlayCanvas) overlayCanvas.hidden = true;
    const firstCanvas = document.querySelector('#solar-pair-first');
    const secondCanvas = document.querySelector('#solar-pair-second');
    drawChart(innerChart.longitudes, innerChart.rising, innerChart.houses, firstCanvas, true, false);
    drawChart(outerChart.longitudes, outerChart.rising, outerChart.houses, secondCanvas, false, false);
    renderAspectMatrixTo(document.querySelector('#aspect-readout'), currentChart.longitudes, null, true);
    renderAspectMatrixTo(document.querySelector('#solar-aspect-readout'), currentSolarChart.longitudes, null, true);
    renderAspectMatrixTo(document.querySelector('#solar-cross-readout'), currentChart.longitudes, currentSolarChart.longitudes, false);
    return;
  }

  if (chartWrap) chartWrap.hidden = false;
  if (solarPair) solarPair.hidden = true;
  if (overlayCanvas) overlayCanvas.hidden = false;
  drawChart(innerChart.longitudes, innerChart.rising, innerChart.houses, canvas, true, false);
  drawChart(outerChart.longitudes, outerChart.rising, outerChart.houses, overlayCanvas, false, true, true, innerChart.rising);
  renderAspectMatrixTo(document.querySelector('#aspect-readout'), currentChart.longitudes, null, true);
  renderAspectMatrixTo(document.querySelector('#solar-aspect-readout'), currentSolarChart.longitudes, null, true);
  renderAspectMatrixTo(document.querySelector('#solar-cross-readout'), currentChart.longitudes, currentSolarChart.longitudes, false);
}

async function renderSolarExperience() {
  if (!currentChart || !currentNatalInput) return;
  const solarYear = Number(document.querySelector('#solar-year')?.value) || new Date().getFullYear();
  const solarPlace = document.querySelector('#solar-place')?.value.trim() || currentNatalInput.place;
  currentSolarChart = await calculateSolarChart(currentChart, currentNatalInput, solarYear, solarPlace);
  await renderChartMetadata();
  renderSolarLayers();
}

function redrawActiveView() {
  if (document.querySelector('#map-type')?.value === 'solar' && currentSolarChart) renderSolarLayers();
  else renderNatalView();
}

function formatCoordinate(value, positiveHemisphere, negativeHemisphere) {
  let degreesValue = Math.floor(Math.abs(value));
  let minutes = Math.round((Math.abs(value) - degreesValue) * 60);
  if (minutes === 60) {
    degreesValue += 1;
    minutes = 0;
  }
  return `${degreesValue}° ${String(minutes).padStart(2, '0')}′ ${value < 0 ? negativeHemisphere : positiveHemisphere}`;
}

function romanNumeral(value) {
  const numerals = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let remainder = value;
  return numerals.reduce((result, [number, numeral]) => {
    while (remainder >= number) {
      result += numeral;
      remainder -= number;
    }
    return result;
  }, '');
}

function formatUtcOffset(offset) {
  const totalMinutes = Math.round(Math.abs(offset) * 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const sign = offset < 0 ? '−' : '+';
  return `UTC${sign}${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function metadataCard(title, data, daylightSaving) {
  const location = cityData(data.place) || cities['sao paulo'];
  const [latitude, longitude] = location;
  const fields = [
    ['Nome', data.name || 'visitante'],
    ['Data', data.date.split('-').reverse().join('/')],
    ['Horário', data.time],
    ['Local', data.place],
    ['Latitude', formatCoordinate(latitude, 'N', 'S')],
    ['Longitude', formatCoordinate(longitude, 'L', 'O')],
    ['Fuso horário', formatUtcOffset(effectiveZone(data.place, daylightSaving))]
  ];
  return `<section class="metadata-card"><h3>${title}</h3><dl>${fields.map(([label, value]) => `<div><dt>${label}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl></section>`;
}

async function renderChartMetadata() {
  const container = document.querySelector('#chart-metadata');
  if (!container || !currentNatalInput) return;
  const isSolar = document.querySelector('#map-type')?.value === 'solar' && currentSolarChart;
  const natalDaylightSaving = await hasHistoricalBrazilianDst(currentNatalInput.place, currentNatalInput.date);
  const natalCard = metadataCard('Mapa da vida', currentNatalInput, natalDaylightSaving);
  if (!isSolar) {
    container.classList.remove('solar-metadata');
    container.innerHTML = natalCard;
    return;
  }
  const solarData = {
    name: currentNatalInput.name,
    date: currentSolarChart.returnDate,
    time: currentSolarChart.returnTime,
    place: currentSolarChart.returnPlace
  };
  const solarDaylightSaving = await hasHistoricalBrazilianDst(solarData.place, solarData.date);
  container.classList.add('solar-metadata');
  container.innerHTML = `${natalCard}${metadataCard('Mapa do ano', solarData, solarDaylightSaving)}`;
}

// A Lua anda cerca de 13° por dia: confere o signo dela no começo e no fim do dia do nascimento.
function luaMudaDeSignoNoDia({ name, date, place, daylightSaving }, luaAoMeioDia) {
  if (window.astroWasm && typeof window.astroWasm.computeJsonApi === 'function') {
    try {
      const [latitude, longitude, utcOffset] = cityData(place) || [NaN, NaN, NaN];
      const luaAs = (hora) => {
        const dados = JSON.parse(window.astroWasm.computeJsonApi(name, date, hora, place, daylightSaving, latitude, longitude, utcOffset));
        return dados.longitudes?.Moon ?? dados.moonLongitude;
      };
      const inicio = luaAs('00:00');
      const fim = luaAs('23:59');
      if (Number.isFinite(inicio) && Number.isFinite(fim)) return signAt(inicio) !== signAt(fim);
    } catch (error) {
      console.warn('Não foi possível conferir a Lua no começo e no fim do dia.', error);
    }
  }
  // Sem o núcleo de cálculo: por segurança, considera incerta se estiver a menos de 7° da troca de signo.
  if (!Number.isFinite(luaAoMeioDia)) return true;
  const grau = mod(luaAoMeioDia) % 30;
  return grau < 7 || grau > 23;
}

async function renderMap() {
  await locationPickersReady;
  const name = document.querySelector('#name').value.trim() || 'visitante';
  const date = document.querySelector('#date').value || '1990-06-21';
  const time = document.querySelector('#time').value || '12:00';
  const place = document.querySelector('#place').value || 'Sao Paulo, Brasil';
  const mapType = document.querySelector('#map-type')?.value || 'natal';
  const solarFields = document.querySelector('#solar-fields');
  if (solarFields) solarFields.hidden = mapType !== 'solar';
  currentNatalInput = { name, date, time, place };

  const result = await callAstroApi({ name, date, time, place });
  const localZone = effectiveZone(place, result.daylightSaving);
  currentRetrogradePlanets = retrogradePlanetsAt(julianDate(date, time, localZone));
  if (window.astroWasm && typeof window.astroWasm.computeJsonApi === 'function') {
    try {
      const [latitude, longitude, utcOffset] = cityData(place) || [NaN, NaN, NaN];
      const longitudesOn = (nearbyDate) => {
        const nearby = JSON.parse(window.astroWasm.computeJsonApi(name, nearbyDate, time, place, result.daylightSaving, latitude, longitude, utcOffset));
        return nearby.longitudes || { Sun: nearby.sunLongitude, Moon: nearby.moonLongitude };
      };
      const previousDayLongitudes = longitudesOn(shiftCalendarDate(date, -1));
      const followingDayLongitudes = longitudesOn(shiftCalendarDate(date, 1));
      const hasPlanetPositions = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']
        .some((planet) => Number.isFinite(previousDayLongitudes[planet]) && Number.isFinite(followingDayLongitudes[planet]));
      if (hasPlanetPositions) currentRetrogradePlanets = retrogradePlanetsBetween(previousDayLongitudes, followingDayLongitudes);
    } catch (error) {
      console.warn('Não foi possível determinar o movimento retrógrado pelo núcleo astronômico.', error);
    }
  }
  const chartData = result.longitudes ? result : buildFallbackChart({ name, date, time, place, daylightSaving: result.daylightSaving });
  luaIncerta = mapaSemHora && luaMudaDeSignoNoDia({ name, date, place, daylightSaving: result.daylightSaving }, chartData.longitudes?.Moon);

  document.querySelector('#chart-title').textContent = mapType === 'solar' ? 'Mapa do Ano' : 'Mapa da Vida';
  document.querySelector('#sun-sign').textContent = result.sunSign || chartData.sunSign;
  document.querySelector('#moon-sign').textContent = result.moonSign || chartData.moonSign;
  document.querySelector('#rising-sign').textContent = result.risingSign || chartData.risingSign;
  const statusMessage = result.status || chartData.status;
  document.querySelector('#form-status').textContent = statusMessage === 'Calculado pelo nucleo CalcMapa legado.' ? '' : statusMessage;

  currentChart = { chartTitle: result.chartTitle || `Mapa de ${name}`, longitudes: withLunarNodes(chartData.longitudes || buildFallbackChart({ name, date, time, place, daylightSaving: result.daylightSaving }).longitudes), rising: chartData.rising ?? buildFallbackChart({ name, date, time, place, daylightSaving: result.daylightSaving }).rising, houses: chartData.houses || [] };
  if (Number.isFinite(chartData.midheaven)) currentChart.longitudes.Midheaven = chartData.midheaven;
  if (mapType === 'solar') await renderSolarExperience();
  else {
    currentSolarChart = null;
    await renderChartMetadata();
    renderNatalView();
  }
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  await renderMap();
});

// Ponte para a área de clientes (js/mapa-conta.js): preencher os dados
// salvos no cadastro, ler o que foi digitado e gerar o mapa.
window.entreEstrelasMapa = {
  ready: () => locationPickersReady,
  async fill({ nome, data_nascimento, hora_nascimento, pais, regiao, cidade, latitude, longitude }) {
    await locationPickersReady;
    document.querySelector('#name').value = nome || '';
    document.querySelector('#date').value = data_nascimento || '';
    document.querySelector('#time').value = (hora_nascimento || '').slice(0, 5);
    return locationPickerControls.birth?.select(pais, regiao, cidade, latitude, longitude) ?? false;
  },
  read() {
    const lugar = this.readPlace('birth');
    if (!lugar) return null;
    return {
      nome: document.querySelector('#name').value.trim(),
      data_nascimento: document.querySelector('#date').value,
      hora_nascimento: document.querySelector('#time').value,
      ...lugar
    };
  },
  // Lê a cidade escolhida num seletor ('birth' = nascimento, 'solar' = aniversário do Mapa do Ano)
  readPlace(prefix) {
    const place = document.querySelector(prefix === 'birth' ? '#place' : `#${prefix}-place`)?.value;
    const location = place ? cityData(place) : null;
    if (!location || location.length < 6) return null;
    const [latitude, longitude, , regionCode, countryName, cityName] = location;
    return { pais: countryName, regiao: regionCode || null, cidade: cityName, latitude: Number(latitude), longitude: Number(longitude) };
  },
  async selectPlace(prefix, { pais, regiao, cidade, latitude, longitude }) {
    await locationPickersReady;
    return locationPickerControls[prefix]?.select(pais, regiao, cidade, latitude, longitude) ?? false;
  },
  // Versão enxuta da leitura, para quem não sabe a hora de nascimento
  setSemHora(semHora) { mapaSemHora = Boolean(semHora); },
  linkEstudoHora: LINK_ESTUDO_HORA,
  setLocked(locked) {
    ['#name', '#date', '#time'].forEach((selector) => { document.querySelector(selector).disabled = locked; });
    locationPickerControls.birth?.setDisabled(locked);
    const submit = form.querySelector('button[type="submit"]');
    if (submit) submit.hidden = locked;
    // "Preencha os dados..." não faz sentido quando o mapa já vem do cadastro.
    const fillHint = form.closest('.input-panel')?.querySelector(':scope > p.muted');
    if (fillHint) fillHint.hidden = locked;
  },
  render: () => renderMap(),
  // Mapa do Ano (js/mapa-do-ano-tela.js): o mapa de nascimento já gerado, os nomes das áreas e a
  // mandala do ano por cima da de nascimento (vai no PDF).
  natalChart: () => currentChart,
  retrogrados: () => [...currentRetrogradePlanets],
  // As letras, cores e nomes dos símbolos, para as notações e as tabelas do Mapa do Ano
  simbolos: {
    signos: signGlyphs, nomesDosSignos: signNames, planetas: objectGlyphs, rotulos: objectLabels,
    coresDosAspectos: aspectColors, cor: (signo) => signColors[signElements[signo]]
  },
  areas: mapLifeAreas,
  // exato = { instante, longitudes, houses }: o cálculo da leitura, para o desenho, a hora e as tabelas
  // mostrarem o mesmo minuto
  async renderYear(ano, local, exato) {
    await waitForPdfFonts();
    await this.selectPlace('solar', local);
    document.querySelector('#map-type').value = 'solar';
    document.querySelector('#solar-year').value = ano;
    await renderSolarExperience();
    if (exato) {
      const lugar = currentSolarChart.returnPlace;
      const naHora = (verao) => new Date(Math.round(exato.instante / 60000) * 60000 + effectiveZone(lugar, verao) * 3600000).toISOString();
      const verao = await hasHistoricalBrazilianDst(lugar, naHora(false).slice(0, 10));
      const quando = naHora(verao);
      Object.assign(currentSolarChart, {
        longitudes: { ...withLunarNodes(exato.longitudes), Midheaven: exato.houses[9] }, houses: exato.houses,
        rising: exato.houses[0], midheaven: exato.houses[9], returnDate: quando.slice(0, 10), returnTime: quando.slice(11, 16)
      });
      await renderChartMetadata();
      renderSolarLayers();
    }
    return currentSolarChart;
  },
  // Abre a interpretação já pronta (sem o cliente precisar clicar).
  async showInterpretation() {
    await interpretationReady;
    const panel = document.querySelector('#interpretation-panel');
    if (!panel) return;
    panel.hidden = false;
    renderInterpretation();
  }
};
window.dispatchEvent(new Event('entre-estrelas-mapa-ready'));

const navigationLinks = [...document.querySelectorAll('[data-view]')];
const viewPanels = [...document.querySelectorAll('.view-panel')];
const mapsMenuToggle = document.querySelector('#maps-menu-toggle');
const mapsMenu = document.querySelector('#maps-menu');
let currentMapMode = 'life';

const ephemerisMonthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const ephemerisPlanetKeys = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];

function ephemerisDateFromJd(jd) {
  return new Date((jd - 2440587.5) * 86400000);
}

function formatEphemerisDate(jd) {
  const date = ephemerisDateFromJd(jd);
  const pad = (value) => String(value).padStart(2, '0');
  return `${pad(date.getUTCDate())}/${pad(date.getUTCMonth() + 1)} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}`;
}

function localJdForDay(year, month, day) {
  return Date.UTC(year, month - 1, day) / 86400000 + 2440587.5;
}

// Divide o mês em trechos com o mesmo fuso efetivo (base da localidade + DST histórico brasileiro).
async function monthOffsetSegments(place, year, month) {
  const location = cityData(place) || cities['sao paulo'];
  const totalDays = new Date(year, month, 0).getDate();
  const segments = [];
  let current = null;
  for (let day = 1; day <= totalDays; day += 1) {
    const date = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const daylightSaving = await hasHistoricalBrazilianDst(place, date);
    const offset = location[2] + (daylightSaving ? 1 : 0);
    if (current && current.offset === offset) current.toDay = day;
    else {
      current = { fromDay: day, toDay: day, offset };
      segments.push(current);
    }
  }
  return segments;
}

async function renderEphemerisTable() {
  const table = document.querySelector('#ephemeris-table');
  if (!table) return;
  if (!window.astroWasm || typeof window.astroWasm.ephemerisMonthApi !== 'function') {
    table.innerHTML = '<tbody><tr><td class="ephemeris-empty">O núcleo de cálculo ainda está carregando.</td></tr></tbody>';
    return;
  }

  const month = Number(document.querySelector('#ephemeris-month').value);
  const year = Number(document.querySelector('#ephemeris-year').value);
  const place = document.querySelector('#ephemeris-place').value || 'São Paulo, SP, Brasil';
  const segments = await monthOffsetSegments(place, year, month);
  const days = [];
  segments.forEach((segment) => {
    const data = JSON.parse(window.astroWasm.ephemerisMonthApi(year, month, segment.offset, 0));
    days.push(...data.days.filter((day) => day.day >= segment.fromDay && day.day <= segment.toDay));
  });

  table.innerHTML = `<thead><tr><th scope="col">Dia</th>${ephemerisPlanetKeys.map((planet) => `<th scope="col" title="${objectNames[planet]}">${objectGlyphs[planet]}</th>`).join('')}</tr></thead><tbody>${days.map((day) => `<tr><th scope="row">${String(day.day).padStart(2, '0')}</th>${day.planets.map((planet) => {
    const signColor = signColors[signElements[planet.signIndex]];
    return `<td><span class="ephemeris-position" style="color:${signColor}">${String(planet.degree).padStart(2, '0')}°${String(planet.minute).padStart(2, '0')}′ <span class="ephemeris-sign">${signUnicodeGlyphs[planet.signIndex]}</span>${planet.retrograde ? ' <span class="ephemeris-retrograde" title="Retrógrado">R</span>' : ''}</span>`;
  }).join('')}</tr>`).join('')}</tbody>`;
}

async function renderVoidMoonTable() {
  const table = document.querySelector('#void-moon-table');
  if (!table) return;
  if (!window.astroWasm || typeof window.astroWasm.voidMoonApi !== 'function') {
    table.innerHTML = '<tbody><tr><td class="ephemeris-empty">O núcleo de cálculo ainda está carregando.</td></tr></tbody>';
    return;
  }

  const month = Number(document.querySelector('#void-month').value);
  const year = Number(document.querySelector('#void-year').value);
  const place = document.querySelector('#void-place').value || 'São Paulo, SP, Brasil';
  const segments = await monthOffsetSegments(place, year, month);
  const periods = [];
  segments.forEach((segment) => {
    const data = JSON.parse(window.astroWasm.voidMoonApi(year, month, segment.offset));
    const segmentStart = localJdForDay(year, month, segment.fromDay);
    const segmentEnd = localJdForDay(year, month, segment.toDay) + 1;
    periods.push(...data.periods.filter((period) => period.startJd >= segmentStart && period.startJd < segmentEnd));
  });
  periods.sort((first, second) => first.startJd - second.startJd);

  table.innerHTML = `<thead><tr><th scope="col">Início</th><th scope="col">Fim</th><th scope="col">Duração</th></tr></thead><tbody>${periods.map((period) => {
    const durationHours = (period.endJd - period.startJd) * 24;
    const hours = Math.floor(durationHours);
    const minutes = Math.round((durationHours - hours) * 60);
    const duration = hours > 0 ? `${hours}h ${String(minutes).padStart(2, '0')}min` : `${minutes}min`;
    return `<tr><td>${formatEphemerisDate(period.startJd)}</td><td>${formatEphemerisDate(period.endJd)}</td><td>${duration}</td></tr>`;
  }).join('')}</tbody>`;
}

function initializeCalendarControls(prefix, render) {
  const monthSelect = document.querySelector(`#${prefix}-month`);
  const yearInput = document.querySelector(`#${prefix}-year`);
  if (!monthSelect || !yearInput) return;

  ephemerisMonthNames.forEach((name, index) => monthSelect.add(new Option(name, String(index + 1))));
  const now = new Date();
  monthSelect.value = String(now.getMonth() + 1);
  yearInput.value = String(now.getFullYear());

  const renderWhenReady = () => {
    locationPickersReady.then(() => {
      const section = monthSelect.closest('.view-panel');
      if (section && !section.hidden) render();
    });
  };
  [monthSelect, yearInput].forEach((control) => control.addEventListener('change', renderWhenReady));
  document.querySelector(`#${prefix}-place`)?.addEventListener('location-changed', renderWhenReady);

  const stepMonth = (delta) => {
    let month = Number(monthSelect.value) + delta;
    let year = Number(yearInput.value);
    if (month < 1) { month = 12; year -= 1; }
    if (month > 12) { month = 1; year += 1; }
    year = Math.min(2200, Math.max(1900, year));
    monthSelect.value = String(month);
    yearInput.value = String(year);
    renderWhenReady();
  };
  document.querySelector(`#${prefix}-prev-month`)?.addEventListener('click', () => stepMonth(-1));
  document.querySelector(`#${prefix}-next-month`)?.addEventListener('click', () => stepMonth(1));
}

async function waitForPdfFonts() {
  await Promise.allSettled([
    document.fonts.load('30px Astrovida'),
    document.fonts.load('16px "Noto Sans Symbols 2"', '☉☽♀♈♉♊♋♌♍♎♏♐♑♒♓☿♂♃♄♅♆♇')
  ]);
  await document.fonts.ready;
}

async function waitForPdfImages(container) {
  if (!container) return;
  await Promise.all([...container.querySelectorAll('img')].map(async (image) => {
    if (typeof image.decode === 'function') {
      try {
        await image.decode();
      } catch {
        // Keep printing if an optional image cannot be decoded.
      }
      return;
    }
    if (image.complete) return;
    await new Promise((resolve) => {
      image.addEventListener('load', resolve, { once: true });
      image.addEventListener('error', resolve, { once: true });
    });
  }));
}

async function printCalendarPage(prefix) {
  await waitForPdfFonts();
  const month = ephemerisMonthNames[Number(document.querySelector(`#${prefix}-month`).value) - 1];
  const year = document.querySelector(`#${prefix}-year`).value;
  const place = document.querySelector(`#${prefix}-place`).value || 'São Paulo, SP, Brasil';
  const context = document.querySelector(`#${prefix}-print-context`);
  const title = prefix === 'void' ? 'Janelas de Pausa' : 'Caminhar dos Planetas';
  const note = prefix === 'void' ? 'Intervalos para pausar: melhor não começar nada novo nem tomar decisões importantes' : 'Posições às 00:00 no horário local';
  if (context) context.textContent = `${title} · ${month} de ${year} · ${place} · ${note}`;

  const previousTitle = document.title;
  document.title = `${title} · ${month} de ${year} · ${place}`;
  const restore = () => {
    document.title = previousTitle;
    window.removeEventListener('afterprint', restore);
  };
  window.addEventListener('afterprint', restore);
  window.print();
  restore();
}

function initializeEphemerisControls() {
  initializeCalendarControls('ephemeris', renderEphemerisTable);
  initializeCalendarControls('void', renderVoidMoonTable);
  document.querySelector('#print-ephemeris')?.addEventListener('click', () => printCalendarPage('ephemeris'));
  document.querySelector('#print-void')?.addEventListener('click', () => printCalendarPage('void'));
}

function showView(viewId) {
  // Nome antigo da seção do Membro Fundador: links com #apoie continuam funcionando
  if (viewId === 'apoie') viewId = 'fundador';
  // Para você saiu do site (Felipe, 31/12/2026): os links antigos abrem O que oferecemos
  if (viewId === 'para-voce') viewId = 'servicos';
  // O Manifesto agora fica dentro de Quem somos: links antigos (#manifesto) levam até ele.
  if (viewId === 'manifesto') {
    showView('quem-somos');
    requestAnimationFrame(() => document.querySelector('#manifesto-conteudo')?.scrollIntoView({ block: 'start' }));
    return;
  }
  if (!viewPanels.some((panel) => panel.id === viewId)) return;
  // Mapas e ferramentas só abrem pelos endereços que passam pela conta (js/mapa-conta.js confere
  // login e acesso). Qualquer outro caminho (botão antigo, link solto) vai para Entrar.
  const viaConta = ['acesso-mapas', 'meu-mapa', 'cliente', 'ferramenta'].some((p) => new URLSearchParams(window.location.search).has(p));
  if (['ascendente', 'efemerides', 'mapa', 'lua'].includes(viewId) && !viaConta) {
    window.location.href = 'entrar.html';
    return;
  }
  viewPanels.forEach((panel) => { panel.hidden = panel.id !== viewId; });
  // O endereço acompanha a seção (ex.: entreestrelas.com/#fundador), para dar para copiar e mandar
  if (['para-voce', 'quem-somos', 'servicos', 'comunidade', 'fundador'].includes(viewId)) {
    if (window.location.hash !== `#${viewId}`) history.replaceState(null, '', `${window.location.pathname}${window.location.search}#${viewId}`);
  } else if (viewId === 'inicio' && window.location.hash) {
    history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
  }
  const pageTitles = {
    'para-voce': 'Para você | Entre Estrelas | Autoconhecimento',
    'quem-somos': 'Quem somos | Entre Estrelas | Autoconhecimento',
    servicos: 'O que oferecemos | Entre Estrelas | Autoconhecimento',
    comunidade: 'Comunidade | Entre Estrelas | Autoconhecimento',
    fundador: 'Membro Fundador | Entre Estrelas | Autoconhecimento'
  };
  document.title = pageTitles[viewId] || 'Entre Estrelas: um portal para dentro de você';
  navigationLinks.forEach((link) => {
    const isActive = link.dataset.view === viewId
      && (viewId !== 'mapa' || link.dataset.mapMode === currentMapMode);
    link.classList.toggle('active', isActive);
    if (isActive) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  mapsMenuToggle?.classList.toggle('active', ['ascendente', 'efemerides', 'mapa', 'lua'].includes(viewId));
  window.scrollTo(0, 0);
  if (viewId === 'mapa' && currentChart) redrawActiveView();
  if (viewId === 'efemerides') locationPickersReady.then(renderEphemerisTable);
  if (viewId === 'lua') locationPickersReady.then(renderVoidMoonTable);
}

function closeMapsMenu() {
  if (!mapsMenu || !mapsMenuToggle) return;
  mapsMenu.hidden = true;
  mapsMenuToggle.setAttribute('aria-expanded', 'false');
}

function setMapMode(mode) {
  currentMapMode = mode;
  const mapTypeControl = document.querySelector('#map-type-control');
  const mapType = document.querySelector('#map-type');
  mapTypeControl.hidden = mode !== 'year';
  const needsNatalRefresh = currentChart && mapType.value !== 'natal';
  mapType.value = 'natal';
  document.querySelector('#solar-fields').hidden = true;
  if (needsNatalRefresh) renderMap();
}

navigationLinks.forEach((link) => {
  link.addEventListener('click', (event) => {
    event.preventDefault();
    if (link.dataset.mapMode) setMapMode(link.dataset.mapMode);
    closeMapsMenu();
    showView(link.hash.slice(1));
  });
});
// Botões que rolam até um trecho da mesma página (ex.: "Conheça nosso manifesto")
document.addEventListener('click', (event) => {
  const alvo = event.target.closest('[data-rolar-para]');
  if (!alvo) return;
  event.preventDefault();
  document.getElementById(alvo.dataset.rolarPara)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
mapsMenuToggle?.addEventListener('click', () => {
  const isExpanded = mapsMenuToggle.getAttribute('aria-expanded') === 'true';
  mapsMenu.hidden = isExpanded;
  mapsMenuToggle.setAttribute('aria-expanded', String(!isExpanded));
});
document.addEventListener('click', (event) => {
  if (!event.target.closest('.nav-item--dropdown')) closeMapsMenu();
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    closeMapsMenu();
    mapsMenuToggle?.focus();
  }
});
document.querySelector('.text-link')?.addEventListener('click', (event) => {
  event.preventDefault();
  showView('ascendente');
});
// O logo é um link para a comunidade/, a página inicial (Felipe, 31/12/2026): não intercepta o clique.
// O botão principal ("Entrar ou começar") é um link para entrar.html: não intercepta o clique.
document.querySelector('#share-project')?.addEventListener('click', async () => {
  const status = document.querySelector('#share-status');
  try {
    if (navigator.share) {
      await navigator.share({ title: 'Entre Estrelas', text: 'Conheça o Entre Estrelas.', url: window.location.href });
      status.textContent = 'Obrigado por compartilhar o Entre Estrelas.';
      return;
    }
    if (!navigator.clipboard?.writeText) throw new Error('Compartilhamento indisponível neste navegador.');
    await navigator.clipboard.writeText(window.location.href);
    status.textContent = 'Endereço do Entre Estrelas copiado para compartilhar.';
  } catch (error) {
    if (error.name === 'AbortError') return;
    console.error('Não foi possível compartilhar o Entre Estrelas.', error);
    status.textContent = 'Não foi possível compartilhar automaticamente. Copie o endereço pela barra do navegador.';
  }
});
const accessParams = new URLSearchParams(window.location.search);
// Todos exigem login (js/mapa-conta.js): meu-mapa = cliente; ferramenta = ferramentas
// gratuitas com cadastro; cliente e acesso-mapas = só administradores.
const privateMapsAccess = ['acesso-mapas', 'meu-mapa', 'cliente', 'ferramenta'].some((param) => accessParams.has(param));
const requestedView = window.location.hash.slice(1);
const publicViews = ['inicio', 'para-voce', 'manifesto', 'quem-somos', 'servicos', 'comunidade', 'fundador', 'apoie'];
const privateMapViews = ['ascendente', 'efemerides', 'mapa', 'lua'];
if (privateMapsAccess && privateMapViews.includes(requestedView)) {
  if (requestedView === 'mapa') {
    const requestedMode = new URLSearchParams(window.location.search).get('modo');
    setMapMode(requestedMode === 'ano' ? 'year' : 'life');
  }
  showView(requestedView);
} else if (publicViews.includes(requestedView)) {
  showView(requestedView);
} else {
  // Sem tela no endereço: a abertura (o endereço puro já foi para comunidade/, no alto do index.html)
  showView('inicio');
}

['map-type', 'solar-year', 'solar-place', 'solar-layout', 'solar-inner'].forEach((id) => {
  document.querySelector(`#${id}`)?.addEventListener('change', () => {
    if (id === 'map-type') setOptionalObjectDefaults(document.querySelector('#map-type').value);
    renderMap();
  });
});

window.addEventListener('astro-wasm-ready', () => {
  renderMap();
  if (!document.querySelector('#efemerides')?.hidden) renderEphemerisTable();
  if (!document.querySelector('#lua')?.hidden) renderVoidMoonTable();
});

initializeEphemerisControls();

document.querySelectorAll('[data-aspect]').forEach((control) => {
  control.addEventListener('change', () => {
    if (control.checked) visibleAspects.add(control.dataset.aspect);
    else visibleAspects.delete(control.dataset.aspect);
    if (currentChart) redrawActiveView();
  });
});

document.querySelectorAll('[data-object-toggle]').forEach((control) => {
  control.addEventListener('change', () => {
    if (control.checked) visibleAdditionalObjects.add(control.dataset.objectToggle);
    else visibleAdditionalObjects.delete(control.dataset.objectToggle);
    if (currentChart) {
      redrawActiveView();
      if (!document.querySelector('#interpretation-panel')?.hidden) renderInterpretation();
    }
  });
});

const orbControl = document.querySelector('#aspect-orb');
const orbValue = document.querySelector('#aspect-orb-value');
if (orbControl) {
  orbLimit = Number(orbControl.value);
  orbControl.addEventListener('input', () => {
    orbLimit = Number(orbControl.value);
    if (orbValue) orbValue.value = `${orbLimit}°`;
    if (orbValue) orbValue.textContent = `${orbLimit}°`;
    if (currentChart) {
      redrawActiveView();
      if (!document.querySelector('#interpretation-panel')?.hidden) renderInterpretation();
    }
  });
}

const interpretationReady = Promise.all([
  fetch('./data/interpretations.json?v=20261221a').then((response) => response.json()),
  fetch('./data/financial-interpretations.json?v=20261121').then((response) => response.json()),
  fetch('./data/house8-interpretations.json?v=20261121').then((response) => response.json()),
  fetch('./data/sun-ascendant-interpretations.json?v=20261220-bussolas').then((response) => response.json())
]).then(([data, financialPlanetSigns, house8Interpretations, sunAscendantInterpretations]) => {
  interpretationData = { ...data, financialPlanetSigns, house8Interpretations, sunAscendantInterpretations };
  if (!document.querySelector('#interpretation-panel')?.hidden) renderInterpretation();
  return interpretationData;
}).catch(() => null);
document.querySelector('#interpret-button')?.addEventListener('click', () => {
  const panel = document.querySelector('#interpretation-panel');
  if (!panel) return;
  panel.hidden = false;
  renderInterpretation();
  panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
async function printMapDocument() {
  await interpretationReady;
  await waitForPdfFonts();
  if (currentChart && document.querySelector('#map-type')?.value !== 'solar') {
    renderNatalView();
  }
  const panel = document.querySelector('#interpretation-panel');
  if (panel && interpretationData) {
    panel.hidden = false;
    renderInterpretation();
    await waitForPdfImages(panel);
  }
  const ownerName = currentNatalInput?.name || document.querySelector('#name')?.value.trim() || 'visitante';
  const safeOwnerName = ownerName.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '').trim().replace(/[. ]+$/g, '') || 'visitante';
  const mapType = document.querySelector('#map-type')?.value === 'solar' ? 'Mapa do Ano' : 'Mapa da Vida';
  const previousTitle = document.title;
  document.title = `${safeOwnerName} - ${mapType}`;
  document.body.classList.add('map-life-print');
  let restoreTitleTimer;
  const restoreTitle = () => {
    document.title = previousTitle;
    document.body.classList.remove('map-life-print');
    window.clearTimeout(restoreTitleTimer);
    window.removeEventListener('afterprint', restoreTitle);
  };
  window.addEventListener('afterprint', restoreTitle);
  restoreTitleTimer = window.setTimeout(restoreTitle, 60000);
  window.print();
}

document.addEventListener('click', (event) => {
  if (!event.target.closest('#print-chart, #print-chart-footer')) return;
  event.preventDefault();
  printMapDocument();
});

renderMap();

const bonusLightbox = document.querySelector('#bonus-lightbox');
const bonusLightboxImage = bonusLightbox?.querySelector('img');
if (bonusLightbox && bonusLightboxImage) {
  const openBonusLightbox = (thumbnail) => {
    bonusLightboxImage.src = thumbnail.currentSrc || thumbnail.src;
    bonusLightboxImage.alt = thumbnail.alt;
    bonusLightbox.showModal();
  };

  document.querySelectorAll('.bonus-gallery img').forEach((thumbnail) => {
    thumbnail.tabIndex = 0;
    thumbnail.setAttribute('role', 'button');
    thumbnail.setAttribute('aria-label', `${thumbnail.alt}. Ampliar foto`);
    thumbnail.addEventListener('click', () => openBonusLightbox(thumbnail));
    thumbnail.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openBonusLightbox(thumbnail);
      }
    });
  });

  bonusLightbox.querySelector('.bonus-lightbox-close')?.addEventListener('click', () => bonusLightbox.close());
  bonusLightbox.addEventListener('click', (event) => {
    if (event.target === bonusLightbox) bonusLightbox.close();
  });
}

// Link de indicação de parceira (?indicacao=CODIGO): guarda para associar quando a pessoa entrar.
try {
  const codigoIndicacao = new URLSearchParams(location.search).get('indicacao');
  if (codigoIndicacao && /^[\w-]{2,40}$/.test(codigoIndicacao)) localStorage.setItem('ee-indicacao', codigoIndicacao);
} catch { /* sem localStorage */ }

// Membro Fundador: a pessoa entra com o e-mail e paga dentro do portal;
// o plano é liberado sozinho quando o pagamento é aprovado.
document.querySelectorAll('[data-founder-checkout]').forEach((link) => {
  link.setAttribute('href', 'minha-area.html?comprar=membro-fundador');
});
