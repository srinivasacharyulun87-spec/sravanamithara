/* reminders.js : which reminders are due, and when. No screen code here.
   Used by the page (notify.js) and by the service worker (sw.js), so it must not touch the page.
   Everything is worked out on the device from the app's own files. No internet is needed. */
(function (root) {
  'use strict';
  const IST = 19800000;
  const DAY = 86400000;

  /* ---------- default choices ---------- */
  const DEFAULTS = {
    master: false,                 // nothing is sent until the person turns reminders on
    lang: 'te', city: 'hyderabad', method: 'surya',
    panchangam: { on: true, time: '06:30' },
    horoscope: { on: false, time: '07:00' },
    festival: { on: true, time: '07:00', dayBefore: true },
    vrata: { on: true, time: '19:00' },            // evening before Ekadashi and Pournami
    rahu: { on: false, lead: 15 },
    yama: { on: false, lead: 15 },
    muhurtham: { on: false, lead: 15 },            // Abhijit Muhurtham
    brahma: { on: false, lead: 30 },
    announce: { on: true }
  };
  function mergePrefs(saved) {
    const out = JSON.parse(JSON.stringify(DEFAULTS));
    if (saved && typeof saved === 'object') {
      Object.keys(out).forEach(key => {
        if (typeof out[key] === 'object') Object.assign(out[key], saved[key] && typeof saved[key] === 'object' ? saved[key] : {});
        else if (saved[key] !== undefined) out[key] = saved[key];
      });
    }
    return out;
  }

  /* ---------- text (English, Telugu) ---------- */
  const S = {
    panchTitle: ["Today's Panchangam", 'నేటి పంచాంగం'],
    tithi: ['Tithi', 'తిథి'], star: ['Nakshatram', 'నక్షత్రం'], rahu: ['Rahu Kalam', 'రాహు కాలం'],
    calcNote: ['(calculated, approximate)', '(లెక్కించినది, సుమారు)'],
    horoTitle: ["Today's Moon sign", 'నేటి చంద్ర రాశి'],
    horoBody: ['The Moon is in {r}. Sravanamithra does not make predictions.', 'చంద్రుడు {r} రాశిలో ఉన్నాడు. శ్రవణమిత్ర ఫలితాలు ఊహించి చెప్పదు.'],
    festToday: ['Today: {n}', 'ఈ రోజు: {n}'], festTomorrow: ['Tomorrow: {n}', 'రేపు: {n}'],
    festBody: ['Festival reminder. Dates can differ by tradition, so please confirm in your Panchangam.', 'పండుగ రిమైండర్. సంప్రదాయం బట్టి తేదీలు మారవచ్చు, మీ పంచాంగంలో సరిచూడండి.'],
    vrataTitle: ['Tomorrow is {n}', 'రేపు {n}'],
    vrataBody: ['This is the tithi at sunrise tomorrow, as calculated by this app. Please confirm in your Panchangam.', 'ఇది రేపు సూర్యోదయ సమయంలోని తిథి (ఈ యాప్ లెక్క ప్రకారం). మీ పంచాంగంలో సరిచూడండి.'],
    soon: ['{n} starts in {m} minutes', '{n} {m} నిమిషాల్లో మొదలవుతుంది'],
    rahuName: ['Rahu Kalam', 'రాహు కాలం'], yamaName: ['Yamagandam', 'యమగండం'],
    abhijitName: ['Abhijit Muhurtham', 'అభిజిత్ ముహూర్తం'], brahmaName: ['Brahma Muhurtham', 'బ్రహ్మ ముహూర్తం'],
    muhNote: ['Times are calculated for {c}.', 'సమయాలు {c} కోసం లెక్కించినవి.'],
    testTitle: ['Test reminder', 'పరీక్ష రిమైండర్'],
    testBody: ['If you can read this, reminders can reach you on this device.', 'ఇది చదవగలిగితే, ఈ పరికరంలో రిమైండర్లు మీకు చేరుతాయి.']
  };
  const L = lang => (lang === 'en' ? 0 : 1);
  const tx = (key, lang, vars) => String(S[key][L(lang)]).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined ? vars[k] : m));

  /* ---------- dates and times (India time) ---------- */
  const isoOf = ms => new Date(ms + IST).toISOString().slice(0, 10);
  const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
  function atClock(iso, hhmm) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ''));
    const minutes = m ? Math.min(23, +m[1]) * 60 + Math.min(59, +m[2]) : 0;
    return Date.parse(iso + 'T00:00:00Z') - IST + minutes * 60000;
  }
  function clock(ms, lang) {
    const d = new Date(Math.round(ms / 60000) * 60000 + IST);
    const h = d.getUTCHours();
    const text = (h % 12 || 12) + ':' + String(d.getUTCMinutes()).padStart(2, '0');
    return lang === 'en' ? text + (h < 12 ? ' am' : ' pm')
      : (h < 4 ? 'తె.' : h < 12 ? 'ఉ.' : h < 16 ? 'మ.' : h < 19 ? 'సా.' : 'రా.') + ' ' + text;
  }
  const span = (pair, lang) => clock(pair[0], lang) + ' – ' + clock(pair[1], lang);

  /* ---------- names ---------- */
  function tithiName(i, lang) {
    const INFO = root.INFO, l = L(lang);
    if (i === 14) return INFO.purnima[l];
    if (i === 29) return INFO.amavasya[l];
    return INFO.paksha[i < 15 ? 0 : 1][l] + ' ' + INFO.tithis[i % 15][l];
  }
  const starName = (i, lang) => root.INFO.nakshatras[i][lang === 'en' ? 'nameEn' : 'nameTe'];
  const rasiName = (i, lang) => root.INFO.rasis[i][lang === 'en' ? 'nameEn' : 'nameTe'];
  const item = (list, kind, lang) => {
    const first = list[0];
    if (!first) return '';
    if (first.index === null) return first.raw;
    return kind === 'tithi' ? tithiName(first.index, lang) : starName(first.index, lang);
  };
  function bookNames() {
    const INFO = root.INFO;
    return {
      tithi: Array.from({ length: 30 }, (_, i) => (i === 14 ? INFO.purnima[1] : i === 29 ? INFO.amavasya[1] : INFO.tithis[i % 15][1])),
      nakshatra: INFO.nakshatras.map(n => n.nameTe),
      yoga: INFO.yogas.map(y => y[1]),
      karana: Array.from({ length: 60 }, (_, i) => (INFO.fixedKaranas[i] || INFO.karanas[(i - 1) % 7])[1])
    };
  }

  /* ---------- the day's facts (kept in memory so they are worked out once) ---------- */
  const memory = new Map();
  let names = null;
  function dayFacts(iso, prefs) {
    const key = iso + '|' + prefs.city + '|' + prefs.method;
    if (!memory.has(key)) {
      if (memory.size > 40) memory.clear();
      names = names || bookNames();
      const cities = root.CITIES || [];
      const city = cities.find(c => c.id === prefs.city) || cities[0];
      memory.set(key, root.Panchangam.forDate(iso, city, prefs.method === 'drik' ? 'drik' : 'surya', root.BOOK_DATA || {}, names));
    }
    return memory.get(key);
  }
  const cityName = (prefs, lang) => {
    const c = (root.CITIES || []).find(x => x.id === prefs.city) || (root.CITIES || [])[0] || {};
    return lang === 'en' ? c.nameEn : c.nameTe;
  };

  /* ---------- the plan: every reminder between two moments ---------- */
  function plan(prefs, from, to) {
    prefs = mergePrefs(prefs);
    const lang = prefs.lang === 'en' ? 'en' : 'te';
    const out = [];
    const push = (id, at, title, body, url) => { if (at >= from && at <= to) out.push({ id, at, title, body, url: url || './#panchangam' }); };
    const first = addDays(isoOf(from), -1);
    const last = addDays(isoOf(to), 2);
    for (let iso = first; iso <= last; iso = addDays(iso, 1)) {
      const d = dayFacts(iso, prefs);

      if (prefs.panchangam.on) {
        const star = d.nakshatra.value[0];
        const parts = [
          tx('tithi', lang) + ': ' + item(d.tithi.value, 'tithi', lang),
          tx('star', lang) + ': ' + item(d.nakshatra.value, 'nakshatra', lang),
          tx('rahu', lang) + ': ' + (d.rahu.value[0] ? span(d.rahu.value[0], lang) : '')
        ];
        void star;
        push('panchangam:' + iso, atClock(iso, prefs.panchangam.time), tx('panchTitle', lang),
          parts.join(' · ') + (d.source === 'book' ? '' : ' ' + tx('calcNote', lang)), './#panchangam');
      }

      if (prefs.horoscope.on && d.calc.moonSign && d.calc.moonSign[0]) {
        push('horoscope:' + iso, atClock(iso, prefs.horoscope.time), tx('horoTitle', lang),
          tx('horoBody', lang, { r: rasiName(d.calc.moonSign[0].index, lang) }), './#horoscope');
      }

      if (prefs.festival.on) {
        const today = (root.FESTIVALS || []).filter(f => f.date === iso).map(f => (lang === 'en' ? f.nameEn : f.nameTe));
        if (today.length) {
          push('festival:' + iso, atClock(iso, prefs.festival.time), tx('festToday', lang, { n: today.join(', ') }), tx('festBody', lang), './#festivals');
          if (prefs.festival.dayBefore) {
            push('festival-eve:' + iso, atClock(addDays(iso, -1), '19:00'), tx('festTomorrow', lang, { n: today.join(', ') }), tx('festBody', lang), './#festivals');
          }
        }
      }

      if (prefs.vrata.on) {
        const t = d.tithi.value[0];
        if (t && t.index !== null && (t.index === 10 || t.index === 25 || t.index === 14)) {
          push('vrata:' + iso, atClock(addDays(iso, -1), prefs.vrata.time),
            tx('vrataTitle', lang, { n: tithiName(t.index, lang) }), tx('vrataBody', lang), './#panchangam');
        }
      }

      const soon = (id, key, pair, lead, nameKey) => {
        if (!pair) return;
        push(id + ':' + iso, pair[0] - lead * 60000, tx('soon', lang, { n: tx(nameKey, lang), m: lead }),
          span(pair, lang) + ' · ' + tx('muhNote', lang, { c: cityName(prefs, lang) }), './#muhurtham');
        void key;
      };
      if (prefs.rahu.on) soon('rahu', 'rahu', d.rahu.value[0], +prefs.rahu.lead || 15, 'rahuName');
      if (prefs.yama.on) soon('yama', 'yamagandam', d.yamagandam.value[0], +prefs.yama.lead || 15, 'yamaName');
      if (prefs.muhurtham.on && d.weekday !== 3) soon('abhijit', 'abhijit', d.abhijit.value[0], +prefs.muhurtham.lead || 15, 'abhijitName');   // not used on Wednesday
      if (prefs.brahma.on) soon('brahma', 'brahma', d.brahma.value[0], +prefs.brahma.lead || 30, 'brahmaName');
    }
    return out.sort((a, b) => a.at - b.at);
  }

  /* ---------- small saved store that both the page and the service worker can read ---------- */
  function openDb() {
    return new Promise((resolve, reject) => {
      const request = root.indexedDB.open('sravanamithra', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('kv');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }
  const kv = {
    get(key) {
      return openDb().then(db => new Promise((resolve, reject) => {
        const q = db.transaction('kv').objectStore('kv').get(key);
        q.onsuccess = () => resolve(q.result);
        q.onerror = () => reject(q.error);
      })).catch(() => undefined);
    },
    set(key, value) {
      return openDb().then(db => new Promise((resolve, reject) => {
        const tx2 = db.transaction('kv', 'readwrite');
        tx2.objectStore('kv').put(value, key);
        tx2.oncomplete = () => resolve(true);
        tx2.onerror = () => reject(tx2.error);
      })).catch(() => false);
    }
  };

  async function addInbox(event, how) {
    const list = (await kv.get('inbox')) || [];
    if (list.some(x => x.id === event.id)) return;
    list.unshift({ id: event.id, at: event.at, title: event.title, body: event.body, url: event.url, how, savedAt: Date.now() });
    await kv.set('inbox', list.slice(0, 50));
  }

  /* ---------- check what is due now ---------- */
  // popGrace: a reminder this late is still shown as a notification.
  // inboxGrace: older ones (up to this long ago) are only saved in the list as "missed".
  async function run(options) {
    const now = options.now || Date.now();
    const popGrace = options.popGrace === undefined ? 10 * 60000 : options.popGrace;
    const inboxGrace = options.inboxGrace === undefined ? 12 * 3600000 : options.inboxGrace;
    const prefs = options.prefs || await kv.get('prefs');
    if (!prefs || !prefs.master || !root.Panchangam || !root.INFO) return [];
    const fired = (await kv.get('fired')) || {};
    const due = plan(prefs, now - inboxGrace, now).filter(e => !fired[e.id]);
    const shown = [];
    for (const event of due) {
      fired[event.id] = now;
      if (now - event.at <= popGrace) {
        try { const how = await options.notify(event); shown.push(event); await addInbox(event, how || 'notified'); } catch (e) { await addInbox(event, 'missed'); }
      } else {
        await addInbox(event, 'missed');
      }
    }
    Object.keys(fired).forEach(id => { if (now - fired[id] > 4 * DAY) delete fired[id]; });
    await kv.set('fired', fired);
    return shown;
  }

  /* ---------- announcements: short messages the owner can put in announcements.json ---------- */
  // load() returns the parsed file (it throws when there is no internet). Saved copies stay readable offline.
  async function syncAnnouncements(options) {
    const prefs = options.prefs || (await kv.get('prefs')) || DEFAULTS;
    const now = options.now || Date.now();
    let data = null;
    try { data = await options.load(); } catch (e) { data = null; }
    if (!data || !Array.isArray(data.items)) {
      const old = await kv.get('announcements');
      return { ok: false, items: old ? old.items : [], syncedAt: old ? old.syncedAt : 0, fresh: [] };
    }
    const items = data.items.filter(x => x && x.id && Array.isArray(x.title) && Array.isArray(x.body)).slice(0, 30);
    const seen = await kv.get('annSeen');
    const fresh = seen ? items.filter(x => !seen.includes(x.id)) : [];      // the very first sync only fills the list
    await kv.set('announcements', { items, syncedAt: now });
    await kv.set('annSeen', Array.from(new Set((seen || []).concat(items.map(x => x.id)))).slice(-200));
    if (prefs.master && prefs.announce && prefs.announce.on) {
      const l = prefs.lang === 'en' ? 0 : 1;
      for (const x of fresh) {
        const event = { id: 'ann:' + x.id, at: now, title: String(x.title[l] || x.title[0]), body: String(x.body[l] || x.body[0]), url: './#reminders' };
        try { if (options.notify) await options.notify(event); } catch (e) { /* still saved below */ }
        await addInbox(event, 'announcement');
      }
    }
    return { ok: true, items, syncedAt: now, fresh };
  }

  // Shows one system notification through a service worker registration
  function showOne(registration, event, extra) {
    return registration.showNotification(event.title, Object.assign({
      body: event.body, tag: event.id, icon: 'icon-192.png.png', badge: 'icon-192.png.png',
      lang: 'te', data: { url: event.url }
    }, extra || {}));
  }

  root.Reminders = { DEFAULTS, mergePrefs, plan, run, kv, addInbox, showOne, syncAnnouncements, text: tx, isoOf, addDays, clock };
})(typeof window === 'undefined' ? globalThis : window);
