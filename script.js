/* script.js : the screen. Data lives in the other files; calculation in panchangam.js. */
(() => {
  'use strict';
  const { INFO, TEXT, Panchangam } = window;
  const BOOK = window.BOOK_DATA || {};             // a broken data file must not stop the app
  const FESTIVALS = [...(window.FESTIVALS || [])].sort((a, b) => a.date.localeCompare(b.date));
  const CITIES = window.CITIES && window.CITIES.length ? window.CITIES
    : [{ id: 'hyderabad', nameEn: 'Hyderabad', nameTe: 'హైదరాబాద్', lat: 17.385, lon: 78.487 }];
  const IST = 19800000;

  // Text for the new menu and tabs. Added only if translations.js does not have it yet. [English, Telugu]
  const EXTRA = {
    sections: ['Sections', 'విభాగాలు'],
    closeMenu: ['Close menu', 'మెనూ మూసివేయి'],
    tabsLabel: ['Section tabs', 'విభాగాల టాబ్స్'],
    detailTitle: ['Full-day details', 'రోజు మొత్తం వివరాలు'],
    readTitle: ['How to read this app', 'ఈ యాప్\u200Cను ఎలా చదవాలి'],
    readBook: ['📖 = value taken from the printed Panchangam book.', '📖 = ముద్రిత పంచాంగం పుస్తకం నుంచి తీసుకున్న విలువ.'],
    readCalc: ['🧮 = value calculated by the app (approximate).', '🧮 = యాప్ లెక్కించిన విలువ (సుమారుగా).'],
    readMarks: ['✓ = good time, ✕ = usually avoided.', '✓ = శుభ సమయం, ✕ = సాధారణంగా మానుకునేది.'],
    readConfirm: ['For important events, please confirm with your Panchangam or a priest.', 'ముఖ్యమైన కార్యక్రమాలకు మీ పంచాంగం లేదా పురోహితులతో సరిచూసుకోండి.'],
    legendGood: ['Good time', 'శుభ సమయం'],
    legendAvoid: ['Usually avoided', 'సాధారణంగా మానుకునేది'],
    atSunrise: ['At sunrise', 'సూర్యోదయ సమయంలో'],
    skip: ['Skip', 'దాటవేయి']
  };
  Object.keys(EXTRA).forEach(key => { if (!TEXT[key]) TEXT[key] = EXTRA[key]; });

  // The ten sections: [route, icon, text key]. The order here is the order in the menu and in the tabs.
  const PAGES = [
    ['panchangam', '☀', 'pageDetail'], ['rasis', '✦', 'pageRasis'], ['nakshatras', '★', 'pageStars'],
    ['navagraha', '❂', 'pageNavagraha'], ['festivals', '❁', 'pageFestivals'], ['muhurtham', '◷', 'pageMuhurtham'],
    ['horoscope', '☾', 'pageHoroscope'], ['kundali', '☸', 'pageKundali'], ['reminders', '🔔', 'pageReminders'],
    ['about', 'ॐ', 'about']
  ];
  const DATE_PAGES = ['panchangam', 'muhurtham', 'horoscope'];   // sections that show the city and date controls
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
  const attrs = (node, list) => { Object.keys(list).forEach(k => node.setAttribute(k, list[k])); return node; };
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
  const row = (label, value, src, wide, note, tone) => el('div', { className: [wide ? 'wide' : '', tone || ''].join(' ').trim() },
    el('dt', {}, label, ' ', src && tag(src)), el('dd', {}, value), note && el('small', {}, note));
  const badge = data => el('p', { className: 'badge ' + (data.source === 'book' ? 'book' : data.source === 'mixed' ? 'mixed' : 'calc') },
    t(data.source === 'book' ? 'fromBook' : data.source === 'mixed' ? 'mixed' : 'calculated'));
  // Good times get a green mark, times to avoid get a red mark (shape + colour, so it works without colour too)
  const TONE = { abhijit: 'good', brahma: 'good', amrita: 'good', rahu: 'avoid', yamagandam: 'avoid', gulika: 'avoid', varjyam: 'avoid', durmuhurtham: 'avoid' };
  const legend = () => el('p', { className: 'legend' },
    el('span', {}, el('b', { className: 'g' }, '✓ '), t('legendGood')),
    el('span', {}, el('b', { className: 'a' }, '✕ '), t('legendAvoid')));
  const bookNotes = data => [
    data.source !== 'calc' && el('p', { className: 'muted' }, t('bookNote')),
    data.warnings.length > 0 && el('p', { className: 'warn' }, t('mismatch') + ' ' + data.warnings.map(t).join(', '))
  ];

  function timingRows(data, keys, explain) {
    return keys.map(([key, about]) => row(t(key), ranges(data[key].value), data[key].src, true,
      explain ? 'ℹ ' + t(about) : null, TONE[key]));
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
    button.onclick = () => { setDate(f.date); go('panchangam'); };
    return el('li', {}, button);
  }

  /* ---------- the seven sections ---------- */
  // Tab 1: Daily Panchangam (several cards)
  function renderPanchangam() {
    const data = dayData(state.date);
    const limbs = ['tithi', 'nakshatra', 'yoga', 'karana'].map(k =>
      row(t(k), limbText(k, data[k].value, data.nextRise), data[k].src, true, null, k === 'tithi' || k === 'nakshatra' ? 'key' : ''));
    // The day's tithi and nakshatra at sunrise, shown at the top
    const atSunrise = kind => { const item = data[kind].value[0]; return item.index === null ? item.raw : limbName(kind, item.index); };
    fill('heroSummary', el('span', { className: 'chip' }, atSunrise('tithi')), el('span', { className: 'chip' }, atSunrise('nakshatra')),
      el('small', {}, t('atSunrise')));
    if (window.FEATURES && window.FEATURES.listen) { $('listen').hidden = false; fill('listen', feature('listen', 'panchangam')); }
    else $('listen').hidden = true;
    fill('panchang',
      el('h2', {}, t('panchangam')), badge(data),
      el('dl', {}, limbs,
        row(t('sunrise'), time(data.sunrise.value), data.sunrise.src),
        row(t('sunset'), time(data.sunset.value), data.sunset.src)),
      bookNotes(data));
    fill('timings', el('h2', {}, t('timings')), legend(), el('dl', {}, timingRows(data, TIMINGS)));

    const special = specialItems(data);
    fill('special', el('h2', {}, t('special')),
      special.length ? el('ul', {}, special.map(s => el('li', {}, s))) : el('p', { className: 'muted' }, t('noSpecial')));

    const next = FESTIVALS.filter(f => f.date >= state.date).slice(0, 4);
    fill('upcoming', el('h2', {}, t('upcoming')),
      next.length ? el('ul', { className: 'festivals' }, next.map(festivalItem)) : el('p', {}, t('noFestivals')),
      el('p', { className: 'muted' }, t('festivalNote')));

    // Whole-day list of tithi, nakshatra, yoga, karana. Keeps its open or closed state when the screen redraws.
    const old = $('detail').querySelector('details');
    const position = Panchangam.positions[state.method];
    const all = ['tithi', 'nakshatra', 'yoga', 'karana'].map(kind => {
      const list = Panchangam.spans(position, Panchangam.LIMBS[kind], data.calc.rise, data.calc.nextRise);
      return [el('h3', {}, t(kind), ' ', tag(data[kind].src)),
        data[kind].src === 'book' ? el('p', {}, limbText(kind, data[kind].value, data.nextRise))
          : el('ul', {}, list.map(s => el('li', {}, limbName(kind, s.index) + ': ' + time(s.start) + ' – ' + time(s.end))))];
    });
    fill('detail', el('details', { open: Boolean(old && old.open) }, el('summary', {}, t('detailTitle')), all,
      el('p', { className: 'muted' }, t('method') + ': ' + t(state.method)),
      el('p', { className: 'muted' }, t('methodNote'))));
  }

  function padaText(starIndex) {
    return [0, 1, 2, 3].map(p => (p + 1) + ': ' + nameOf(INFO.rasis[Math.floor((starIndex * 4 + p) / 9)])).join(' · ');
  }
  const fact = (label, value) => el('p', {}, el('b', {}, label + ': '), value);

  // Tabs 2 to 6 each return the content of their own area
  const views = {
    rasis() {
      return INFO.rasis.map((rasi, r) => {
        const padas = [];
        for (let i = r * 9; i < r * 9 + 9; i++) padas.push(nameOf(INFO.nakshatras[Math.floor(i / 4)]) + ' ' + (i % 4 + 1));
        return el('details', {}, el('summary', {}, el('span', { className: 'sign' }, rasi.symbol + '\uFE0E'), nameOf(rasi)),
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
    muhurtham() {
      const data = dayData(state.date);
      return [badge(data), legend(), el('dl', {}, timingRows(data, TIMINGS, true)), bookNotes(data)];
    },
    horoscope() {
      const data = dayData(state.date);
      const moon = data.calc.moonSign.map(s => ({ index: s.index, end: s.end }));
      return [feature('listen', 'horoscope'),
        el('h3', {}, t('moonIn'), ' ', tag('calc')),
        el('p', { className: 'big' }, limbText('rasi', moon, data.nextRise)),
        el('p', { className: 'muted' }, t('noPrediction'))];
    }
  };

  /* ---------- toast (a small message at the bottom) ---------- */
  let toastTimer = 0;
  function toast(message, ms) {
    const box = $('toast');
    if (!box) return;
    box.textContent = message;
    box.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => { box.hidden = true; }, ms || 3500);
  }

  /* ---------- text for listening (Telugu or English) ---------- */
  const DAYPART = { 'తె': 'తెల్లవారుజామున', 'ఉ': 'ఉదయం', 'మ': 'మధ్యాహ్నం', 'సా': 'సాయంత్రం', 'రా': 'రాత్రి' };
  const speakable = text => String(text)
    .replace(/(తె|ఉ|మ|సా|రా)\.\s(?=\d)/g, (m, k) => DAYPART[k] + ' ')           // "ఉ. 6:30" -> "ఉదయం 6:30"
    .replace(/[\p{Extended_Pictographic}\uFE0E\uFE0F✓✕]/gu, '')                    // pictures and marks are not read
    .replace(/\s+/g, ' ').trim();
  // Returns the sentences to read for "panchangam" or "horoscope" in the chosen language, for the selected day and city
  function speechText(kind, lang) {
    const saved = state.lang;
    state.lang = lang === 'te' ? 'te' : 'en';           // the helpers below follow state.lang, so it is switched for a moment
    try {
      const te = state.lang === 'te';
      const data = dayData(state.date);
      const say = list => (list.length ? list.map(([a, b]) => (te ? time(a) + ' నుండి ' + time(b) + ' వరకు' : 'from ' + time(a) + ' to ' + time(b))).join(', ') : t('none'));
      const out = [];
      if (kind === 'horoscope') {
        const moon = data.calc.moonSign.map(s => ({ index: s.index, end: s.end }));
        out.push(t('pageHoroscope') + '. ' + longDate(state.date) + '.');
        out.push(t('moonIn') + ': ' + limbText('rasi', moon, data.nextRise) + '.');
        out.push(t('noPrediction'));
      } else {
        out.push(t('pageDetail') + '. ' + longDate(state.date) + '. ' + nameOf(city()) + '.');
        out.push(t(data.source === 'book' ? 'fromBook' : data.source === 'mixed' ? 'mixed' : 'calculated').replace(/\s*\(.*?\)/, '') + '.');
        ['tithi', 'nakshatra', 'yoga', 'karana'].forEach(k => out.push(t(k) + ': ' + limbText(k, data[k].value, data.nextRise) + '.'));
        out.push(t('sunrise') + ': ' + time(data.sunrise.value) + '.');
        out.push(t('sunset') + ': ' + time(data.sunset.value) + '.');
        TIMINGS.forEach(([key]) => out.push(t(key) + ': ' + say(data[key].value) + '.'));
        const special = specialItems(data);
        if (special.length) out.push(t('special') + ': ' + special.join('. ') + '.');
        out.push(t('readConfirm'));
      }
      return out.map(speakable).filter(Boolean);
    } finally { state.lang = saved; }
  }

  /* ---------- new features (navagraha.js, notify.js, voice.js, kundali.js plug in here) ---------- */
  // Each one adds window.FEATURES.<name> = function (api, extra) { return node(s); }.
  // If a file is missing or has a bug, only its own tab shows a message; the rest of the app keeps working.
  function feature(name, extra) {
    const make = window.FEATURES && window.FEATURES[name];
    if (typeof make !== 'function') return el('p', { className: 'warn' }, t('featureMissing') + ' (' + name + ')');
    try { return make(api, extra); } catch (e) {
      console.error(e);
      return el('p', { className: 'warn' }, t('featureError') + ' (' + name + ')');
    }
  }
  const api = {
    el, attrs, fill, t, pick, nameOf, li, state, time, ranges, longDate, limbName, limbText, dayData, tag, badge, legend, row,
    city, cities: CITIES, INFO, todayIso, addDays, store, toast, speechText, bookNotes,
    render: () => render(), setDate: iso => setDate(iso), go: name => go(name)
  };
  Object.assign(views, {
    navagraha: () => feature('navagraha'),
    kundali: () => feature('kundali'),
    reminders: () => feature('reminders')
  });

  /* ---------- menu (left sidebar) and tabs ---------- */
  const tabButtons = {};
  const sideLinks = {};
  const route = () => {
    const name = location.hash.slice(1);
    return PAGES.some(p => p[0] === name) ? name : 'panchangam';   // an empty or old address opens the first tab
  };
  function go(name) {
    if (location.hash === '#' + name) window.scrollTo(0, 0);
    else location.hash = '#' + name;
  }

  // Made once. render() only changes their text and highlight, so the keyboard focus is never lost.
  function buildNav() {
    PAGES.forEach(([name, icon, key]) => {
      const iconNode = () => attrs(el('span', { className: 'ico' }, icon + '\uFE0E'), { 'aria-hidden': 'true' });
      const labelNode = () => { const s = el('span', { className: 'lbl' }); s.dataset.t = key; return s; };

      const tab = attrs(el('button', { type: 'button', id: 'tabbtn-' + name, className: 'tab', tabIndex: -1 }, iconNode(), labelNode()),
        { role: 'tab', 'aria-controls': 'tab-' + name, 'aria-selected': 'false' });
      tab.onclick = () => go(name);
      tabButtons[name] = tab;
      $('tabs').append(tab);

      const link = el('a', { href: '#' + name, className: 'side-link' }, iconNode(), labelNode());
      sideLinks[name] = link;
      $('sideNav').append(link);
    });
  }

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function showNav(current) {
    PAGES.forEach(([name]) => {
      const on = name === current;
      tabButtons[name].setAttribute('aria-selected', String(on));
      tabButtons[name].tabIndex = on ? 0 : -1;
      sideLinks[name].classList.toggle('active', on);
      if (on) sideLinks[name].setAttribute('aria-current', 'page'); else sideLinks[name].removeAttribute('aria-current');
    });
    // Keep the chosen tab in the middle of a scrolling tab row
    const strip = $('tabs');
    const active = tabButtons[current];
    if (strip.scrollWidth > strip.clientWidth + 1) {
      strip.scrollTo({ left: active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2, behavior: reduceMotion() ? 'auto' : 'smooth' });
    }
  }

  const wide = window.matchMedia('(min-width: 1024px)');           // large screen: the sidebar stays on the left
  const isWide = () => wide.matches;
  const drawerOpen = () => $('sidebar').classList.contains('open');
  function showMenuState() {
    const expanded = isWide() ? !document.body.classList.contains('nav-hidden') : drawerOpen();
    $('menuBtn').setAttribute('aria-expanded', String(expanded));
  }
  function openDrawer() {
    $('sidebar').classList.add('open');
    document.body.classList.add('drawer-open');
    showMenuState();
    $('sideClose').focus({ preventScroll: true });
  }
  function closeDrawer(focusThis) {
    $('sidebar').classList.remove('open');
    document.body.classList.remove('drawer-open');
    showMenuState();
    if (focusThis) focusThis.focus({ preventScroll: true });
  }
  function closeSettings() {
    $('settings').hidden = true;
    $('setBtn').setAttribute('aria-expanded', 'false');
  }
  // The top bar height is needed so the tabs and the large-screen sidebar sit just below it
  const measureHeader = () => document.documentElement.style.setProperty('--head-h', document.querySelector('header').offsetHeight + 'px');

  /* ---------- drawing the whole screen ---------- */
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

    const name = route();
    showNav(name);
    PAGES.forEach(([page]) => { $('tab-' + page).hidden = page !== name; });
    $('hero').hidden = name !== 'panchangam';
    $('controls').hidden = !DATE_PAGES.includes(name);
    try {
      if (name === 'panchangam') renderPanchangam();
      else if (views[name]) {
        $('title-' + name).textContent = t(PAGES.find(p => p[0] === name)[2]) + (DATE_PAGES.includes(name) ? ' · ' + longDate(state.date, { weekday: undefined }) : '');
        fill('body-' + name, views[name]());
      }
      $('error').hidden = true;
    } catch (e) {
      console.error(e);
      $('error').hidden = false;
      $('error').textContent = 'Something went wrong while showing this screen. Please check the last file you edited.';
    }
    measureHeader();
  }

  function setDate(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || Number.isNaN(Date.parse(iso))) return;
    if (window.Voice) window.Voice.stop();
    state.date = iso;
    state.followToday = iso === todayIso();
    render();
  }

  /* ---------- intro (welcome) screen ---------- */
  // Shown once each time the app is opened (once per browser session). A tap, Enter or Escape skips it.
  // style.css also hides it by itself after about 3 seconds, so it can never get stuck.
  function showIntro() {
    const box = $('intro');
    if (!box || reduceMotion()) return;
    try { if (sessionStorage.getItem('introSeen')) return; sessionStorage.setItem('introSeen', 'yes'); } catch (e) { /* show it every time */ }
    box.hidden = false;
    document.body.classList.add('intro-open');
    let timer = 0;
    let closing = false;
    const finish = () => {
      window.clearTimeout(timer);
      box.hidden = true;
      document.body.classList.remove('intro-open');
      document.removeEventListener('keydown', onKey);
    };
    const skip = () => {
      if (closing) return;
      closing = true;
      box.classList.add('done');
      window.clearTimeout(timer);
      timer = window.setTimeout(finish, 320);
    };
    const onKey = e => { if (['Escape', 'Enter', ' '].includes(e.key)) { e.preventDefault(); skip(); } };
    box.onclick = skip;
    document.addEventListener('keydown', onKey);
    timer = window.setTimeout(finish, 3300);
    $('introSkip').focus({ preventScroll: true });
  }

  /* ---------- events (each attached once) ---------- */
  buildNav();

  // Menu button: opens the drawer on a phone, hides or shows the sidebar on a large screen
  $('menuBtn').onclick = () => {
    if (isWide()) { document.body.classList.toggle('nav-hidden'); showMenuState(); }
    else if (drawerOpen()) closeDrawer($('menuBtn'));
    else openDrawer();
  };
  $('sideClose').onclick = () => closeDrawer($('menuBtn'));
  $('scrim').onclick = () => closeDrawer($('menuBtn'));                 // a tap outside the drawer closes it
  $('sideNav').addEventListener('click', e => { if (e.target.closest('a') && !isWide()) closeDrawer($('main')); });

  $('setBtn').onclick = () => {
    const open = $('settings').hidden;
    $('settings').hidden = !open;
    $('setBtn').setAttribute('aria-expanded', String(open));
  };

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (drawerOpen()) closeDrawer($('menuBtn'));
      closeSettings();
    }
    // While the drawer is open, Tab stays inside it
    if (e.key === 'Tab' && drawerOpen() && !isWide()) {
      const items = [...$('sidebar').querySelectorAll('a[href], button')];
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Arrow keys move between the tabs; Enter or Space opens the one in focus
  $('tabs').addEventListener('keydown', e => {
    const list = PAGES.map(p => tabButtons[p[0]]);
    const at = list.indexOf(document.activeElement);
    if (at < 0) return;
    const target = { ArrowRight: (at + 1) % list.length, ArrowLeft: (at + list.length - 1) % list.length, Home: 0, End: list.length - 1 }[e.key];
    if (target === undefined) return;
    e.preventDefault();
    list[target].focus();
  });

  const modeChanged = () => { closeDrawer(); measureHeader(); };    // phone <-> large screen
  if (wide.addEventListener) wide.addEventListener('change', modeChanged); else wide.addListener(modeChanged);
  window.addEventListener('resize', measureHeader);
  window.addEventListener('load', measureHeader);

  const quiet = () => { if (window.Voice) window.Voice.stop(); };       // stop reading aloud when the content changes
  const change = (key, value, saveAs) => {
    quiet();
    state[key] = value; store.set(key, saveAs === undefined ? value : saveAs); render();
    if (window.Notify) window.Notify.refresh();                         // reminders follow the language, city and method
  };
  $('lang').onclick = () => change('lang', state.lang === 'en' ? 'te' : 'en');
  $('small').onclick = () => change('large', false, 'no');
  $('big').onclick = () => change('large', true, 'yes');
  $('method').onchange = e => change('method', e.target.value);
  $('city').onchange = e => change('city', e.target.value);
  $('prev').onclick = () => setDate(addDays(state.date, -1));
  $('next').onclick = () => setDate(addDays(state.date, 1));
  $('today').onclick = () => setDate(todayIso());
  $('picker').onchange = e => setDate(e.target.value);

  window.addEventListener('hashchange', () => { quiet(); closeSettings(); closeDrawer(); render(); window.scrollTo(0, 0); });
  // If the app stays open past midnight, move to the new day
  const newDay = () => { if (state.followToday && state.date !== todayIso()) setDate(todayIso()); };
  document.addEventListener('visibilitychange', newDay);
  window.setInterval(newDay, 60000);

  $('version').textContent = window.APP_VERSION || '';
  $('sideVersion').textContent = window.APP_VERSION || '';
  showMenuState();
  render();
  showIntro();
  if (window.Notify) { try { window.Notify.init(api); } catch (e) { console.error(e); } }   // starts the reminder checks
})();
