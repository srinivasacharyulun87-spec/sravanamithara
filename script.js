/* script.js : the screen. Data lives in the other files; calculation in panchangam.js. */
(() => {
  'use strict';
  const { INFO, TEXT, Panchangam } = window;
  const BOOK = window.BOOK_DATA || {};             // a broken data file must not stop the app
  const FESTIVALS = [...(window.FESTIVALS || [])].sort((a, b) => a.date.localeCompare(b.date));
  const CITIES = window.CITIES && window.CITIES.length ? window.CITIES
    : [{ id: 'hyderabad', nameEn: 'Hyderabad', nameTe: 'హైదరాబాద్', lat: 17.385, lon: 78.487 }];
  const IST = 19800000;

  // [route, icon, text key]
  const PAGES = [
    ['panchangam', '☀', 'pageDetail'], ['rasis', '✦', 'pageRasis'], ['nakshatras', '★', 'pageStars'],
    ['festivals', '❁', 'pageFestivals'], ['muhurtham', '◷', 'pageMuhurtham'], ['horoscope', '☾', 'pageHoroscope']
  ];
  const DATE_PAGES = ['', 'panchangam', 'muhurtham', 'horoscope'];
  const TIMINGS = [
    ['rahu', 'aboutRahu'], ['yamagandam', 'aboutYama'], ['gulika', 'aboutGulika'], ['varjyam', 'aboutVarjyam'],
    ['durmuhurtham', 'aboutDur'], ['amrita', 'aboutAmrita'], ['abhijit', 'aboutAbhijit'], ['brahma', 'aboutBrahma']
  ];

  /* ---------- saved preferences ---------- */
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch (e) { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* private mode */ } }
  };
  function savedCity() {
    const value = store.get('city');
    const oldOrder = ['hyderabad', 'vijayawada', 'visakhapatnam', 'tirupati'];  // version 1 saved a number
    const id = /^\d+$/.test(value || '') ? oldOrder[value] : value;
    return CITIES.some(c => c.id === id) ? id : CITIES[0].id;
  }
  const todayIso = () => new Date(Date.now() + IST).toISOString().slice(0, 10);

  const state = {
    lang: store.get('lang') === 'te' ? 'te' : 'en',
    large: store.get('large') === 'yes',
    method: store.get('method') === 'drik' ? 'drik' : 'surya',
    city: savedCity(),
    date: todayIso(),
    followToday: true
  };

  /* ---------- small helpers ---------- */
  const $ = id => document.getElementById(id);
  const li = () => (state.lang === 'te' ? 1 : 0);
  const pick = pair => pair[li()];
  const t = key => (TEXT[key] ? TEXT[key][li()] : key);
  const nameOf = item => (state.lang === 'te' ? item.nameTe : item.nameEn);
  const city = () => CITIES.find(c => c.id === state.city) || CITIES[0];
  const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
  const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

  function el(tag, props, ...children) {
    const node = document.createElement(tag);
    Object.assign(node, props || {});
    node.append(...children.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false));
    return node;
  }
  const fill = (id, ...children) => $(id).replaceChildren(...children.flat(Infinity).filter(Boolean));

  function longDate(iso, options) {
    try {
      return new Date(iso + 'T12:00:00Z').toLocaleDateString(state.lang === 'te' ? 'te-IN' : 'en-IN',
        Object.assign({ timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, options));
    } catch (e) { return iso; }
  }

  // Time in India; adds "previous day" or "next day" when it is not on the chosen date
  function time(ms) {
    const d = new Date(Math.round(ms / 60000) * 60000 + IST);
    const h = d.getUTCHours();
    const clock = (h % 12 || 12) + ':' + String(d.getUTCMinutes()).padStart(2, '0');
    const label = state.lang === 'te'
      ? (h < 4 ? 'తె.' : h < 12 ? 'ఉ.' : h < 16 ? 'మ.' : h < 19 ? 'సా.' : 'రా.') + ' ' + clock
      : clock + (h < 12 ? ' am' : ' pm');
    const date = d.toISOString().slice(0, 10);
    return (date > state.date ? t('nextDay') + ' ' : date < state.date ? t('prevDay') + ' ' : '') + label;
  }
  const until = ms => (state.lang === 'te' ? time(ms) + ' ' + t('until') : t('until') + ' ' + time(ms));
  const ranges = list => (list.length ? list.map(([a, b]) => time(a) + ' – ' + time(b)).join(', ') : t('none'));

  /* ---------- names ---------- */
  function limbName(kind, index) {
    if (kind === 'tithi') {
      if (index === 14) return pick(INFO.purnima);
      if (index === 29) return pick(INFO.amavasya);
      return pick(INFO.paksha[index < 15 ? 0 : 1]) + ' ' + pick(INFO.tithis[index % 15]);
    }
    if (kind === 'nakshatra') return nameOf(INFO.nakshatras[index]);
    if (kind === 'yoga') return pick(INFO.yogas[index]);
    if (kind === 'karana') return pick(INFO.fixedKaranas[index] || INFO.karanas[(index - 1) % 7]);
    return nameOf(INFO.rasis[index]);
  }
  // Telugu names by position, used to read the book
  const bookNames = {
    tithi: Array.from({ length: 30 }, (_, i) => (i === 14 ? INFO.purnima[1] : i === 29 ? INFO.amavasya[1] : INFO.tithis[i % 15][1])),
    nakshatra: INFO.nakshatras.map(n => n.nameTe),
    yoga: INFO.yogas.map(y => y[1]),
    karana: Array.from({ length: 60 }, (_, i) => (INFO.fixedKaranas[i] || INFO.karanas[(i - 1) % 7])[1])
  };
  const dayData = iso => Panchangam.forDate(iso, city(), state.method, BOOK, bookNames);

  function limbText(kind, list, nextRise) {
    return list.map((item, i) => {
      const name = item.index === null ? item.raw : limbName(kind, item.index);
      let text = (i ? ', ' + t('then') + ' ' : '') + name;
      if (item.allDay) text += state.lang === 'te' ? ' (రోజంతా)' : ' (whole day)';
      else if (item.end && (i === 0 || item.end < nextRise)) text += ' (' + until(item.end) + ')';
      return text;
    }).join('');
  }

  /* ---------- building blocks ---------- */
  const tag = src => el('span', { className: 'src', title: t(src === 'book' ? 'fromBook' : 'calculated') },
    src === 'book' ? '📖' : '🧮');
  const row = (label, value, src, wide, note) => el('div', { className: wide ? 'wide' : '' },
    el('dt', {}, label, ' ', src && tag(src)), el('dd', {}, value), note && el('small', {}, note));
  const badge = data => el('p', { className: 'badge' },
    t(data.source === 'book' ? 'fromBook' : data.source === 'mixed' ? 'mixed' : 'calculated'));
  const bookNotes = data => [
    data.source !== 'calc' && el('p', { className: 'muted' }, t('bookNote')),
    data.warnings.length > 0 && el('p', { className: 'warn' }, t('mismatch') + ' ' + data.warnings.map(t).join(', '))
  ];

  function timingRows(data, keys, explain) {
    return keys.map(([key, about]) => row(t(key), ranges(data[key].value), data[key].src, true,
      explain ? 'ℹ ' + t(about) : null));
  }

  function specialItems(data) {
    const items = FESTIVALS.filter(f => f.date === data.date)
      .map(f => '❁ ' + nameOf(f) + (f.noteEn ? ' (' + (state.lang === 'te' ? f.noteTe : f.noteEn) + ')' : ''));
    const first = data.tithi.value[0].index;
    if (first === 10 || first === 25) items.push(t('ekadashiDay'));
    if (first === 14) items.push(t('purnimaDay'));
    if (first === 29) items.push(t('amavasyaDay'));
    if (data.calc.sankranti !== null) items.push(t('sankranti') + ' ' + limbName('rasi', data.calc.sankranti));
    return items;
  }

  function festivalItem(f) {
    const away = daysBetween(state.date, f.date);
    const when = away === 0 ? '' : away > 0
      ? (state.lang === 'te' ? ' · ' + away + ' రోజుల్లో' : ' · in ' + away + ' days') : '';
    const button = el('button', { type: 'button', className: 'festival' + (away < 0 ? ' past' : '') },
      el('b', {}, nameOf(f)),
      el('span', {}, longDate(f.date, { weekday: 'short' }) + when),
      f.noteEn && el('small', {}, state.lang === 'te' ? f.noteTe : f.noteEn));
    button.onclick = () => { setDate(f.date); location.hash = '#home'; };
    return el('li', {}, button);
  }

  /* ---------- screens ---------- */
  function renderHome() {
    const data = dayData(state.date);
    const limbs = ['tithi', 'nakshatra', 'yoga', 'karana'].map(k =>
      row(t(k), limbText(k, data[k].value, data.nextRise), data[k].src, true));
    fill('panchang',
      el('h2', {}, t('panchangam')), badge(data),
      el('dl', {}, limbs,
        row(t('sunrise'), time(data.sunrise.value), data.sunrise.src),
        row(t('sunset'), time(data.sunset.value), data.sunset.src)),
      bookNotes(data));
    fill('timings', el('h2', {}, t('timings')), el('dl', {}, timingRows(data, TIMINGS)));

    const special = specialItems(data);
    fill('special', el('h2', {}, t('special')),
      special.length ? el('ul', {}, special.map(s => el('li', {}, s))) : el('p', { className: 'muted' }, t('noSpecial')));

    const next = FESTIVALS.filter(f => f.date >= state.date).slice(0, 4);
    fill('upcoming', el('h2', {}, t('upcoming')),
      next.length ? el('ul', { className: 'festivals' }, next.map(festivalItem)) : el('p', {}, t('noFestivals')),
      el('p', { className: 'muted' }, t('festivalNote')));
  }

  function padaText(starIndex) {
    return [0, 1, 2, 3].map(p => (p + 1) + ': ' + nameOf(INFO.rasis[Math.floor((starIndex * 4 + p) / 9)])).join(' · ');
  }
  const fact = (label, value) => el('p', {}, el('b', {}, label + ': '), value);

  const views = {
    panchangam() {
      const data = dayData(state.date);
      const position = Panchangam.positions[state.method];
      const all = ['tithi', 'nakshatra', 'yoga', 'karana'].map(kind => {
        const list = Panchangam.spans(position, Panchangam.LIMBS[kind], data.calc.rise, data.calc.nextRise);
        return [el('h3', {}, t(kind), ' ', tag(data[kind].src)),
          data[kind].src === 'book' ? el('p', {}, limbText(kind, data[kind].value, data.nextRise))
            : el('ul', {}, list.map(s => el('li', {}, limbName(kind, s.index) + ': ' + time(s.start) + ' – ' + time(s.end))))];
      });
      return [badge(data), all, bookNotes(data),
        el('p', { className: 'muted' }, t('method') + ': ' + t(state.method)),
        el('p', { className: 'muted' }, t('methodNote'))];
    },
    muhurtham() {
      const data = dayData(state.date);
      return [badge(data), el('dl', {}, timingRows(data, TIMINGS, true)), bookNotes(data)];
    },
    rasis() {
      return INFO.rasis.map((rasi, r) => {
        const padas = [];
        for (let i = r * 9; i < r * 9 + 9; i++) padas.push(nameOf(INFO.nakshatras[Math.floor(i / 4)]) + ' ' + (i % 4 + 1));
        return el('details', {}, el('summary', {}, el('span', { className: 'sign' }, rasi.symbol + '︎'), nameOf(rasi)),
          fact(t('lord'), pick(INFO.lords[rasi.lord])),
          fact(t('element'), pick(INFO.elements[rasi.element])),
          fact(t('starsIn'), padas.join(', ')));
      });
    },
    nakshatras() {
      return INFO.nakshatras.map((star, i) => el('details', {}, el('summary', {}, (i + 1) + '. ' + nameOf(star)),
        fact(t('lord'), pick(INFO.lords[star.lord])),
        fact(t('symbol'), pick(star.symbol)),
        fact(t('deity'), pick(star.deity)),
        fact(t('padas'), padaText(i))));
    },
    festivals() {
      return [el('ul', { className: 'festivals' }, FESTIVALS.map(festivalItem)),
        FESTIVALS.length === 0 && el('p', {}, t('noFestivals')),
        el('p', { className: 'muted' }, t('festivalNote'))];
    },
    horoscope() {
      const data = dayData(state.date);
      const moon = data.calc.moonSign.map(s => ({ index: s.index, end: s.end }));
      return [el('h3', {}, t('moonIn'), ' ', tag('calc')),
        el('p', { className: 'big' }, limbText('rasi', moon, data.nextRise)),
        el('p', { className: 'muted' }, t('noPrediction'))];
    }
  };

  /* ---------- drawing the whole screen ---------- */
  const route = () => {
    const name = location.hash.slice(1);
    return PAGES.some(p => p[0] === name) ? name : '';
  };

  function menuLinks() {
    return PAGES.map(([name, icon, key]) => el('a', { href: '#' + name },
      Object.assign(el('span', {}, icon + ' '), { ariaHidden: 'true' }), t(key)));
  }

  function render() {
    const root = document.documentElement;
    root.lang = state.lang;
    root.classList.toggle('large', state.large);
    document.querySelectorAll('[data-t]').forEach(node => { node.textContent = t(node.dataset.t); });
    document.querySelectorAll('[data-label]').forEach(node => node.setAttribute('aria-label', t(node.dataset.label)));
    $('lang').textContent = state.lang === 'en' ? 'తెలుగు' : 'English';
    $('small').setAttribute('aria-pressed', String(!state.large));
    $('big').setAttribute('aria-pressed', String(state.large));
    fill('method', ['surya', 'drik'].map(m => el('option', { value: m }, t(m))));
    $('method').value = state.method;
    fill('city', CITIES.map(c => el('option', { value: c.id }, nameOf(c))));
    $('city').value = state.city;
    $('picker').value = state.date;
    $('date').textContent = longDate(state.date);
    fill('tiles', menuLinks());
    fill('drawer', menuLinks());

    const name = route();
    $('hero').hidden = name !== '';
    $('controls').hidden = !DATE_PAGES.includes(name);
    $('home').hidden = name !== '';
    $('page').hidden = name === '';
    try {
      if (name === '') renderHome();
      else {
        $('pageTitle').textContent = t(PAGES.find(p => p[0] === name)[2]) + (DATE_PAGES.includes(name) ? ' · ' + longDate(state.date, { weekday: undefined }) : '');
        fill('pageBody', views[name]());
      }
      $('error').hidden = true;
    } catch (e) {
      console.error(e);
      $('error').hidden = false;
      $('error').textContent = 'Something went wrong while showing this screen. Please check the last file you edited.';
    }
  }

  function setDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || Number.isNaN(Date.parse(iso))) return;
    state.date = iso;
    state.followToday = iso === todayIso();
    render();
  }

  /* ---------- events (each attached once) ---------- */
  const panels = [['drawer', 'menuBtn'], ['settings', 'setBtn']];
  function closePanels() {
    panels.forEach(([panel, button]) => { $(panel).hidden = true; $(button).setAttribute('aria-expanded', 'false'); });
  }
  panels.forEach(([panel, button]) => {
    $(button).onclick = () => {
      const open = $(panel).hidden;
      closePanels();
      $(panel).hidden = !open;
      $(button).setAttribute('aria-expanded', String(open));
    };
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closePanels(); });
  $('drawer').addEventListener('click', e => { if (e.target.closest('a')) closePanels(); });

  const change = (key, value, saveAs) => { state[key] = value; store.set(key, saveAs === undefined ? value : saveAs); render(); };
  $('lang').onclick = () => change('lang', state.lang === 'en' ? 'te' : 'en');
  $('small').onclick = () => change('large', false, 'no');
  $('big').onclick = () => change('large', true, 'yes');
  $('method').onchange = e => change('method', e.target.value);
  $('city').onchange = e => change('city', e.target.value);
  $('prev').onclick = () => setDate(addDays(state.date, -1));
  $('next').onclick = () => setDate(addDays(state.date, 1));
  $('today').onclick = () => setDate(todayIso());
  $('picker').onchange = e => setDate(e.target.value);

  window.addEventListener('hashchange', () => { closePanels(); render(); window.scrollTo(0, 0); });
  // If the app stays open past midnight, move to the new day
  const newDay = () => { if (state.followToday && state.date !== todayIso()) setDate(todayIso()); };
  document.addEventListener('visibilitychange', newDay);
  window.setInterval(newDay, 60000);

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  $('version').textContent = window.APP_VERSION || '';
  render();
})();
