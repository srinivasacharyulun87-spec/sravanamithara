/* kundali.js : "My Kundali" tab.
   WHAT IS CALCULATED : only the Moon sign (Janma Rasi), the birth star (Nakshatra, pada) and the Sun sign,
                        from the same Sun and Moon formulas the Panchangam uses. They are approximate.
   WHAT IS NOT        : Lagna and the other planets. That needs a proper planetary ephemeris, which this free app does not have.
                        The person can type them in from their own Jataka. The chart shows only what was entered.
   PRIVACY            : everything is kept in this browser (localStorage). Nothing is sent anywhere. */
(function () {
  'use strict';
  const FEATURES = (window.FEATURES = window.FEATURES || {});
  const IST = 19800000;
  const KEYS = ['lagna', 'sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn', 'rahu', 'ketu'];
  const SHORT = {
    en: { lagna: 'Lg', sun: 'Su', moon: 'Mo', mars: 'Ma', mercury: 'Me', jupiter: 'Ju', venus: 'Ve', saturn: 'Sa', rahu: 'Ra', ketu: 'Ke' },
    te: { lagna: 'ల', sun: 'సూ', moon: 'చం', mars: 'కు', mercury: 'బు', jupiter: 'గు', venus: 'శు', saturn: 'శ', rahu: 'రా', ketu: 'కే' }
  };
  // South Indian chart: each Rasi has a fixed square. [row, column] on a 4 x 4 grid. Mesha = 0 ... Meena = 11
  const SQUARE = { 11: [1, 1], 0: [1, 2], 1: [1, 3], 2: [1, 4], 3: [2, 4], 4: [3, 4], 5: [4, 4], 6: [4, 3], 7: [4, 2], 8: [4, 1], 9: [3, 1], 10: [2, 1] };

  let draft = null;
  const blank = city => ({ name: '', dob: '', tob: '', place: city, lat: '', lon: '', graha: {} });
  function load(a) {
    if (draft) return draft;
    let saved = null;
    try { saved = JSON.parse(a.store.get('kundali')); } catch (e) { saved = null; }
    draft = Object.assign(blank(a.state.city), saved && typeof saved === 'object' ? saved : {});
    draft.graha = Object.assign({}, draft.graha);
    draft.saved = Boolean(saved);
    return draft;
  }

  /* ---------- the only calculation: Moon sign, star and Sun sign ---------- */
  function describe(position) {
    const star = 40 / 3, pada = 10 / 3;
    const moon = ((position.moon % 360) + 360) % 360, sun = ((position.sun % 360) + 360) % 360;
    const inPada = moon % pada;
    return {
      rasi: Math.floor(moon / 30), star: Math.floor(moon / star), pada: Math.floor((moon % star) / pada) + 1,
      sunRasi: Math.floor(sun / 30),
      edge: Math.min(inPada, pada - inPada) < 0.3,                   // 0.3 degree is about 35 minutes of Moon movement
      sunEdge: sun % 30 < 0.3 || sun % 30 > 29.7
    };
  }
  function compute(dob, tob) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || !/^\d{2}:\d{2}$/.test(tob)) return null;
    const ms = Date.parse(dob + 'T' + tob + ':00Z') - IST;           // the time is taken as India time
    if (Number.isNaN(ms)) return null;
    try {
      return { surya: describe(window.Panchangam.positions.surya(ms)), drik: describe(window.Panchangam.positions.drik(ms)) };
    } catch (e) { return null; }
  }

  function view(a) {
    const { el, t, state, INFO } = a;
    const d = load(a);
    const lang = () => (state.lang === 'en' ? 'en' : 'te');
    const rasiName = i => a.nameOf(INFO.rasis[i]);
    const starName = i => a.nameOf(INFO.nakshatras[i]);
    const lordName = key => a.pick(INFO.lords[key]);
    const root = el('div', { className: 'kundali' });
    // replaceChildren would write "false" or "null" as text, so empty items are removed first
    const put = (box, ...kids) => box.replaceChildren(...kids.flat(Infinity).filter(k => k !== null && k !== undefined && k !== false));
    const note = el('p', { className: 'note', role: 'status' });
    const message = text => { note.textContent = text; };

    /* --- the form --- */
    const input = (type, key, label, extra) => {
      const node = el('input', Object.assign({ type, value: d[key] || '' }, extra || {}));
      node.oninput = () => { d[key] = node.value; };
      node.onchange = () => { d[key] = node.value; drawResult(); };
      return el('label', { className: 'field' }, el('span', {}, label), node);
    };
    const placeSelect = el('select', {}, a.cities.map(c => el('option', { value: c.id }, a.nameOf(c))), el('option', { value: 'other' }, t('kOther')));
    placeSelect.value = a.cities.some(c => c.id === d.place) || d.place === 'other' ? d.place : state.city;
    d.place = placeSelect.value;
    const latLon = el('div', { className: 'two' },
      input('number', 'lat', t('kLat'), { step: 'any', min: -90, max: 90, inputMode: 'decimal' }),
      input('number', 'lon', t('kLon'), { step: 'any', min: -180, max: 180, inputMode: 'decimal' }));
    const showLatLon = () => { latLon.hidden = placeSelect.value !== 'other'; };
    placeSelect.onchange = () => { d.place = placeSelect.value; showLatLon(); };
    showLatLon();

    const form = el('form', { className: 'kform', noValidate: true },
      input('text', 'name', t('kName'), { maxLength: 60, autocomplete: 'off' }),
      el('div', { className: 'two' },
        input('date', 'dob', t('kDob'), { min: '1900-01-01', max: a.todayIso() }),
        input('time', 'tob', t('kTob'))),
      el('label', { className: 'field' }, el('span', {}, t('kPlace')), placeSelect), latLon,
      el('p', { className: 'muted' }, t('kFormNote')));
    const calcButton = el('button', { type: 'submit', className: 'pill primary', id: 'kSave' }, t('kSave'));
    let armed = 0;
    const deleteButton = el('button', { type: 'button', className: 'pill danger', id: 'kDelete' }, t('kDelete'));
    deleteButton.onclick = () => {
      if (!armed) { armed = 1; deleteButton.textContent = t('kDeleteSure'); window.setTimeout(() => { armed = 0; deleteButton.textContent = t('kDelete'); }, 4000); return; }
      try { localStorage.removeItem('kundali'); } catch (e) { /* ignore */ }
      draft = null;
      a.render();                                                    // the form starts empty again
      a.toast(t('kDeleted'));
    };
    form.onsubmit = e => {
      e.preventDefault();
      a.store.set('kundali', JSON.stringify(Object.assign({}, d, { saved: undefined })));
      d.saved = true;
      drawResult();
      message(t('kSavedMsg'));
    };
    form.append(el('div', { className: 'btnrow' }, calcButton, deleteButton), note);

    /* --- result: Moon sign, star, Sun sign --- */
    const result = el('div', { className: 'k-result' });
    let latest = null;
    function drawResult() {
      latest = compute(d.dob, d.tob);
      if (!latest) { put(result, el('p', { className: 'muted' }, t('kNeed'))); fillButton.disabled = true; drawChart(); return; }
      const main = latest[state.method] || latest.surya;
      const other = latest[state.method === 'drik' ? 'surya' : 'drik'];
      const differs = main.rasi !== other.rasi || main.star !== other.star || main.pada !== other.pada || main.sunRasi !== other.sunRasi;
      const row = (label, value, wide) => el('div', { className: wide ? 'wide' : '' }, el('dt', {}, label, ' ', a.tag('calc')), el('dd', {}, value));
      put(result,
        a.badge({ source: 'calc' }),
        el('dl', {},
          row(t('kRasi'), rasiName(main.rasi) + ' · ' + lordName(INFO.rasis[main.rasi].lord)),
          row(t('kStar'), starName(main.star) + ' · ' + t('kPada') + ' ' + main.pada),
          row(t('kSunSign'), rasiName(main.sunRasi), true)),
        differs && el('p', { className: 'warn' }, t('kDiffer') + ' ' + rasiName(other.rasi) + ' · ' + starName(other.star) + ' · ' + t('kPada') + ' ' + other.pada + ' · ' + t('kSunSign') + ': ' + rasiName(other.sunRasi)),
        (main.edge || other.edge) && el('p', { className: 'warn' }, t('kEdge')),
        (main.sunEdge || other.sunEdge) && el('p', { className: 'warn' }, t('kSunEdge')),
        el('p', { className: 'muted' }, t('kMethodUsed') + ': ' + t(state.method)),
        el('p', { className: 'muted' }, t('kTrust')));
      fillButton.disabled = false;
      drawChart();
    }

    /* --- planets entered by the person --- */
    const selects = {};
    const planetBox = el('div', { className: 'planet-grid' }, KEYS.map(key => {
      const select = el('select', {}, el('option', { value: '' }, '—'), INFO.rasis.map((r, i) => el('option', { value: i }, a.nameOf(r))));
      select.value = d.graha[key] === undefined || d.graha[key] === null ? '' : String(d.graha[key]);
      select.onchange = () => {
        if (select.value === '') delete d.graha[key]; else d.graha[key] = +select.value;
        if (key === 'rahu') {                                         // Ketu is always opposite Rahu
          if (select.value === '') delete d.graha.ketu; else d.graha.ketu = (+select.value + 6) % 12;
          selects.ketu.value = d.graha.ketu === undefined ? '' : String(d.graha.ketu);
        }
        drawChart();
      };
      selects[key] = select;
      return el('label', { className: 'field' }, el('span', {}, key === 'lagna' ? t('kLagna') : lordName(key)), select);
    }));
    const fillButton = el('button', { type: 'button', className: 'pill', id: 'kFill', disabled: true }, t('kFill'));
    fillButton.onclick = () => {
      if (!latest) return;
      const main = latest[state.method] || latest.surya;
      d.graha.sun = main.sunRasi; d.graha.moon = main.rasi;
      selects.sun.value = String(main.sunRasi); selects.moon.value = String(main.rasi);
      drawChart();
      message(t('kFilled'));
    };

    /* --- the chart (South Indian style) --- */
    const chartBox = el('div', { className: 'chart-wrap' });
    function drawChart() {
      const entered = KEYS.filter(k => d.graha[k] !== undefined);
      const short = SHORT[lang()];
      const cells = INFO.rasis.map((r, i) => {
        const here = KEYS.filter(k => d.graha[k] === i);
        const cell = el('div', { className: 'cell' + (d.graha.lagna === i ? ' lagna' : ''), title: rasiName(i) },
          el('span', { className: 'rs', 'aria-hidden': 'true' }, r.symbol + '\uFE0E'),
          el('span', { className: 'gr' }, here.map(k => el('b', { className: k === 'lagna' ? 'lg' : '' }, short[k]))));
        cell.style.gridRow = SQUARE[i][0]; cell.style.gridColumn = SQUARE[i][1];
        return cell;
      });
      const middle = el('div', { className: 'mid' },
        el('b', {}, d.name || t('kChartShort')),
        d.dob ? el('span', {}, a.longDate(d.dob, { weekday: undefined })) : null,
        el('small', {}, entered.length ? t('kEnteredNote') : t('kTemplate')));
      const chart = el('div', { className: 'chart', role: 'img' }, cells, middle);
      chart.setAttribute('aria-label', t('kChartTitle') + ': ' + (entered.length
        ? entered.map(k => (k === 'lagna' ? t('kLagna') : lordName(k)) + ' - ' + rasiName(d.graha[k])).join('; ') : t('kTemplate')));
      put(chartBox, chart,
        entered.length ? el('dl', { className: 'k-list' }, entered.map(k => el('div', {},
          el('dt', {}, k === 'lagna' ? t('kLagna') : lordName(k), ' ✎'), el('dd', {}, rasiName(d.graha[k]))))) : null,
        el('p', { className: 'muted' }, t('kChartNote')));
    }

    drawResult();
    root.append(
      el('div', { className: 'card' }, el('h2', {}, t('kBirth')), el('p', { className: 'privacy' }, '🔒\uFE0E ' + t('kPrivacy')), form),
      el('div', { className: 'card' }, el('h2', {}, t('kResultTitle')), result),
      el('div', { className: 'card' }, el('h2', {}, t('kPlanets')),
        el('p', { className: 'warn' }, t('kNoLagna')), el('p', { className: 'muted' }, t('kEnterHelp')),
        planetBox, el('div', { className: 'btnrow' }, fillButton), chartBox));
    return root;
  }

  FEATURES.kundali = view;
  window.KundaliTools = { compute };
})();
