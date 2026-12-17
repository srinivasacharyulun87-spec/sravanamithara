/* navagraha.js : the nine Grahas (data), and the Navagraha tab (the small function at the bottom).
   Each text is ['English', 'Telugu']. weekday: 0 = Sunday ... 6 = Saturday, null = no weekday of its own.
   These are the commonly told traditional associations; details can differ between traditions.
   To change a spelling or a sentence, edit it here and save. */
window.NAVAGRAHA = [
  {
    id: 'surya', symbol: '☉', weekday: 0, tint: ['#ffb347', '#c2410c'],
    name: ['Surya (Sun)', 'సూర్యుడు'],
    about: ['The king of the Grahas and the giver of light and life.', 'గ్రహాలకు రాజు, కాంతిని, ప్రాణాన్ని ఇచ్చేవాడు.'],
    significance: ['Soul, vitality, authority, father, leadership and health.', 'ఆత్మ, జీవశక్తి, అధికారం, తండ్రి, నాయకత్వం, ఆరోగ్యం.'],
    colour: ['Red', 'ఎరుపు'], gem: ['Ruby (Manikya)', 'మాణిక్యం'], grain: ['Wheat', 'గోధుమలు']
  },
  {
    id: 'chandra', symbol: '☽', weekday: 1, tint: ['#e8eefc', '#8aa0c8'],
    name: ['Chandra (Moon)', 'చంద్రుడు'],
    about: ['The Graha of the mind. The Moon sign (Rasi) and birth star (Nakshatra) are taken from the Moon.', 'మనస్సుకు కారకుడు. రాశి, జన్మ నక్షత్రం చంద్రుని ఆధారంగా చెబుతారు.'],
    significance: ['Mind, emotions, mother, comfort and nourishment.', 'మనస్సు, భావాలు, తల్లి, సుఖం, పోషణ.'],
    colour: ['White', 'తెలుపు'], gem: ['Pearl (Mutyam)', 'ముత్యం'], grain: ['Rice', 'బియ్యం']
  },
  {
    id: 'mangala', symbol: '♂', weekday: 2, tint: ['#ff6b5a', '#9b1c1c'],
    name: ['Mangala (Mars)', 'కుజుడు (మంగళుడు)'],
    about: ['The Graha of energy and courage.', 'శక్తికి, ధైర్యానికి కారకుడు.'],
    significance: ['Energy, courage, strength, siblings, land and drive.', 'శక్తి, ధైర్యం, బలం, సోదరులు, భూమి, పట్టుదల.'],
    colour: ['Red', 'ఎరుపు'], gem: ['Red coral (Pagadam)', 'పగడం'], grain: ['Toor dal (Kandulu)', 'కందులు']
  },
  {
    id: 'budha', symbol: '☿', weekday: 3, tint: ['#7be0a0', '#1f7a4d'],
    name: ['Budha (Mercury)', 'బుధుడు'],
    about: ['The Graha of intelligence and speech.', 'బుద్ధికి, వాక్కుకు కారకుడు.'],
    significance: ['Intellect, speech, learning, trade and communication.', 'బుద్ధి, వాక్కు, విద్య, వ్యాపారం, సంభాషణ.'],
    colour: ['Green', 'ఆకుపచ్చ'], gem: ['Emerald (Pachcha)', 'పచ్చ'], grain: ['Green gram (Pesalu)', 'పెసలు']
  },
  {
    id: 'guru', symbol: '♃', weekday: 4, tint: ['#ffe27a', '#b7791f'],
    name: ['Guru (Jupiter)', 'గురుడు (బృహస్పతి)'],
    about: ['The teacher of the Devas and the Graha of wisdom.', 'దేవతల గురువు, జ్ఞానానికి కారకుడు.'],
    significance: ['Wisdom, teachers, knowledge, children, dharma and good fortune.', 'జ్ఞానం, గురువులు, విద్య, సంతానం, ధర్మం, సౌభాగ్యం.'],
    colour: ['Yellow', 'పసుపు'], gem: ['Yellow sapphire (Pushyaragam)', 'పుష్యరాగం'], grain: ['Chickpea (Senagalu)', 'శనగలు']
  },
  {
    id: 'shukra', symbol: '♀', weekday: 5, tint: ['#fbe3f0', '#b9689a'],
    name: ['Shukra (Venus)', 'శుక్రుడు'],
    about: ['The teacher of the Asuras and the Graha of love and the arts.', 'అసురుల గురువు, ప్రేమకు, కళలకు కారకుడు.'],
    significance: ['Love, arts, beauty, comfort, marriage and prosperity.', 'ప్రేమ, కళలు, అందం, సుఖం, వివాహం, సంపద.'],
    colour: ['White', 'తెలుపు'], gem: ['Diamond (Vajram)', 'వజ్రం'], grain: ['White beans (Alasandalu)', 'అలసందలు']
  },
  {
    id: 'shani', symbol: '♄', weekday: 6, tint: ['#8da2c9', '#1e2a4a'],
    name: ['Shani (Saturn)', 'శని'],
    about: ['The slow Graha who teaches patience and gives the results of karma.', 'నెమ్మదిగా కదిలే గ్రహం, సహనాన్ని నేర్పి కర్మఫలాలను ఇస్తాడు.'],
    significance: ['Discipline, hard work, patience, justice and lessons from karma.', 'క్రమశిక్షణ, కష్టపడటం, సహనం, న్యాయం, కర్మ పాఠాలు.'],
    colour: ['Black / dark blue', 'నలుపు / ముదురు నీలం'], gem: ['Blue sapphire (Neelam)', 'నీలం'], grain: ['Sesame (Nuvvulu)', 'నువ్వులు']
  },
  {
    id: 'rahu', symbol: '☊', weekday: null, tint: ['#9aa0b8', '#2b2f45'],
    name: ['Rahu (north lunar node)', 'రాహువు'],
    about: ['A shadow Graha. It is a point in the sky, not a planet you can see.', 'ఛాయా గ్రహం. ఆకాశంలో ఒక బిందువు, కంటికి కనిపించే గ్రహం కాదు.'],
    significance: ['Worldly ambition, foreign matters, sudden change and illusion.', 'లౌకిక ఆశయాలు, విదేశీ విషయాలు, ఆకస్మిక మార్పులు, భ్రమ.'],
    colour: ['Smoky dark', 'ముదురు నలుపు'], gem: ['Hessonite (Gomedhikam)', 'గోమేధికం'], grain: ['Black gram (Minumulu)', 'మినుములు']
  },
  {
    id: 'ketu', symbol: '☋', weekday: null, tint: ['#c9a7ff', '#4c2a85'],
    name: ['Ketu (south lunar node)', 'కేతువు'],
    about: ['A shadow Graha, always opposite Rahu.', 'ఛాయా గ్రహం, ఎప్పుడూ రాహువుకు ఎదురుగా ఉంటాడు.'],
    significance: ['Detachment, spirituality, liberation and tendencies from the past.', 'వైరాగ్యం, ఆధ్యాత్మికత, మోక్షం, పూర్వ సంస్కారాలు.'],
    colour: ['Multicoloured', 'రంగురంగులు'], gem: ["Cat's eye (Vaidooryam)", 'వైడూర్యం'], grain: ['Horse gram (Ulavalu)', 'ఉలవలు']
  }
];

/* ---------- the Navagraha tab ---------- */
(function () {
  'use strict';
  const FEATURES = (window.FEATURES = window.FEATURES || {});
  const NS = 'http://www.w3.org/2000/svg';
  // Rahu and Ketu symbols are drawn (many phones have no font for them): an arch with two small circles
  function nodeIcon(up) {
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('width', '34'); svg.setAttribute('height', '34'); svg.setAttribute('aria-hidden', 'true');
    const group = document.createElementNS(NS, 'g');
    if (!up) group.setAttribute('transform', 'rotate(180 12 12)');
    const arch = document.createElementNS(NS, 'path');
    arch.setAttribute('d', 'M5 16 C5 3 19 3 19 16'); arch.setAttribute('fill', 'none'); arch.setAttribute('stroke', 'currentColor'); arch.setAttribute('stroke-width', '2'); arch.setAttribute('stroke-linecap', 'round');
    group.append(arch);
    [5, 19].forEach(x => {
      const dot = document.createElementNS(NS, 'circle');
      dot.setAttribute('cx', String(x)); dot.setAttribute('cy', '18'); dot.setAttribute('r', '2.6'); dot.setAttribute('fill', 'currentColor');
      group.append(dot);
    });
    svg.append(group);
    return svg;
  }

  FEATURES.navagraha = function (a) {
    const { el, t, state } = a;
    const data = window.NAVAGRAHA || [];
    const lang = state.lang === 'te' ? 1 : 0;
    const weekday = n => new Date(Date.UTC(2023, 0, 1 + n, 12)).toLocaleDateString(state.lang === 'te' ? 'te-IN' : 'en-IN', { timeZone: 'UTC', weekday: 'long' });   // 1 Jan 2023 was a Sunday
    const today = new Date(state.date + 'T12:00:00Z').getUTCDay();
    if (!data.length) return el('p', { className: 'warn' }, t('featureMissing') + ' (navagraha.js)');

    const cards = data.map(g => {
      const medal = el('span', { className: 'medal' });
      medal.style.setProperty('--c1', g.tint[0]);
      medal.style.setProperty('--c2', g.tint[1]);
      if (g.id === 'rahu' || g.id === 'ketu') medal.append(nodeIcon(g.id === 'rahu'));
      else medal.append(el('span', { className: 'glyph', 'aria-hidden': 'true' }, g.symbol + '\uFE0E'));
      const isToday = g.weekday === today;
      return el('article', { className: 'graha' + (isToday ? ' today' : ''), id: 'graha-' + g.id },
        el('header', {}, medal,
          el('div', {}, el('h3', {}, g.name[lang]),
            el('p', { className: 'wd' }, g.weekday === null ? t('grahaNoDay') : t('grahaWeekday') + ': ' + weekday(g.weekday)))),
        isToday && el('p', { className: 'badge book' }, t('grahaToday')),
        el('p', { className: 'about' }, g.about[lang]),
        el('dl', {},
          el('div', { className: 'wide' }, el('dt', {}, t('grahaMeaning')), el('dd', {}, g.significance[lang])),
          el('div', {}, el('dt', {}, t('grahaColour')), el('dd', {}, g.colour[lang])),
          el('div', {}, el('dt', {}, t('grahaGem')), el('dd', {}, g.gem[lang])),
          el('div', { className: 'wide' }, el('dt', {}, t('grahaGrain')), el('dd', {}, g.grain[lang]))));
    });
    return [
      el('p', { className: 'muted' }, t('grahaIntro')),
      el('p', { className: 'day-line' }, '☀\uFE0E ', a.longDate(state.date), ' · ', t('grahaDayLord') + ': ', (data.find(g => g.weekday === today) || { name: ['', ''] }).name[lang]),
      el('div', { className: 'grahas' }, cards),
      el('p', { className: 'muted' }, t('grahaNote'))
    ];
  };
})();
