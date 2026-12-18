/* notify.js : the Reminders tab and the code that shows reminders on this device.
   The three kinds of reminder are kept apart on purpose:
     1. LOCAL (in-app)     : checked by this app on your device and shown inside the app. Works only while the app is open.
     2. BROWSER notification: the same local reminder shown through the system notification tray (needs permission).
                              Still started by this app or the browser on your device, not by a server.
     3. REAL PUSH          : sent by a server, arrives even when the app is closed. Needs a push server (see push-config.js).
   Nothing here promises delivery when the app is closed. */
(function () {
  'use strict';
  const R = window.Reminders;
  const FEATURES = (window.FEATURES = window.FEATURES || {});
  const PERIODIC_TAG = 'sravanamithra-reminders';
  let api = null;
  let current = null;        // the saved choices, kept in memory
  let busy = false;

  /* ---------- saved choices (localStorage for the page, a copy in IndexedDB for the service worker) ---------- */
  const lsGet = key => { try { return localStorage.getItem(key); } catch (e) { return null; } };
  const lsSet = (key, value) => { try { localStorage.setItem(key, value); } catch (e) { /* private mode */ } };
  function prefs() {
    if (!current) {
      let saved = null;
      try { saved = JSON.parse(lsGet('reminders')); } catch (e) { saved = null; }
      current = R.mergePrefs(saved);
      if (!saved && api) { current.lang = api.state.lang; current.city = api.state.city; current.method = api.state.method; }
    }
    return current;
  }
  function save() {
    const p = prefs();
    if (api) { p.lang = api.state.lang; p.city = api.state.city; p.method = api.state.method; }
    lsSet('reminders', JSON.stringify(p));
    return R.kv.set('prefs', p);
  }

  /* ---------- what this browser can do ---------- */
  const hasNotification = () => 'Notification' in window;
  const permission = () => (hasNotification() ? Notification.permission : 'unsupported');
  function caps() {
    return {
      permission: permission(),
      sw: 'serviceWorker' in navigator,
      controlled: Boolean('serviceWorker' in navigator && navigator.serviceWorker.controller),
      installed: window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true,
      trigger: hasNotification() && 'showTrigger' in Notification.prototype && typeof window.TimestampTrigger === 'function',
      pushApi: 'PushManager' in window,
      pushServer: Boolean(window.PUSH_CONFIG && window.PUSH_CONFIG.vapidPublicKey && window.PUSH_CONFIG.serverUrl),
      online: navigator.onLine !== false
    };
  }
  const getReg = () => (('serviceWorker' in navigator) ? navigator.serviceWorker.getRegistration().catch(() => null) : Promise.resolve(null));
  async function periodicState() {
    const reg = await getReg();
    if (!reg || !('periodicSync' in reg)) return 'unsupported';
    try { return (await reg.periodicSync.getTags()).includes(PERIODIC_TAG) ? 'on' : 'off'; } catch (e) { return 'off'; }
  }
  async function registerPeriodic() {
    const reg = await getReg();
    if (!reg || !('periodicSync' in reg)) return false;
    try { await reg.periodicSync.register(PERIODIC_TAG, { minInterval: 3 * 3600 * 1000 }); return true; } catch (e) { return false; }
  }

  /* ---------- showing one reminder ---------- */
  // Returns how it was shown: 'notified' (system notification) or 'inapp' (message inside the app)
  async function deliver(event) {
    if (permission() === 'granted') {
      try {
        const reg = await getReg();
        if (reg) { await R.showOne(reg, event, { lang: api && api.state.lang === 'en' ? 'en' : 'te' }); return 'notified'; }
        new Notification(event.title, { body: event.body, tag: event.id, icon: 'icon-192.png.png' });
        return 'notified';
      } catch (e) { /* fall through to the in-app message */ }
    }
    if (api) api.toast(event.title + ' - ' + event.body, 9000);
    return 'inapp';
  }

  // If the browser can schedule notifications itself (almost none can today), hand it the next 3 days.
  async function scheduleTriggers() {
    const p = prefs();
    if (!p.master || permission() !== 'granted' || !caps().trigger) return 0;
    const reg = await getReg();
    if (!reg) return 0;
    try {
      const old = await reg.getNotifications({ includeTriggered: true });
      old.forEach(n => { if (n.data && n.data.scheduled) n.close(); });
      const now = Date.now();
      const events = R.plan(p, now + 5000, now + 3 * 86400000).slice(0, 40);
      for (const event of events) {
        await R.showOne(reg, event, { showTrigger: new window.TimestampTrigger(event.at), data: { url: event.url, scheduled: true } });
      }
      return events.length;
    } catch (e) { return 0; }
  }

  /* ---------- checking what is due ---------- */
  async function check() {
    if (!api || busy || !prefs().master) return [];
    busy = true;
    try {
      const shown = await R.run({ now: Date.now(), prefs: prefs(), notify: deliver });
      if (shown.length) window.dispatchEvent(new CustomEvent('sravanamithra:inbox'));
      return shown;
    } catch (e) { return []; } finally { busy = false; }
  }

  async function loadAnnouncements() {
    const res = await fetch('announcements.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('no file');
    return res.json();
  }
  async function syncAnnouncements() {
    const result = await R.syncAnnouncements({ prefs: prefs(), load: loadAnnouncements, notify: deliver });
    window.dispatchEvent(new CustomEvent('sravanamithra:inbox'));
    return result;
  }

  /* ---------- actions the buttons call ---------- */
  // Returns: 'system' (notifications allowed), 'inapp' (only inside the app), 'denied', 'unsupported'
  async function enable() {
    const p = prefs();
    p.master = true;
    let result = 'inapp';
    if (!hasNotification()) result = 'unsupported';
    else {
      if (Notification.permission === 'default') {
        try { await Notification.requestPermission(); } catch (e) { /* older browsers use a callback */ }
      }
      result = Notification.permission === 'granted' ? 'system' : Notification.permission === 'denied' ? 'denied' : 'inapp';
    }
    await save();
    if (result === 'system') { await registerPeriodic(); await scheduleTriggers(); }
    check();
    return result;
  }
  async function disable() {
    prefs().master = false;
    await save();
    const reg = await getReg();
    if (reg && 'periodicSync' in reg) { try { await reg.periodicSync.unregister(PERIODIC_TAG); } catch (e) { /* ignore */ } }
  }
  async function test() {
    const lang = api.state.lang === 'en' ? 'en' : 'te';
    const event = { id: 'test:' + Date.now(), at: Date.now(), title: R.text('testTitle', lang), body: R.text('testBody', lang), url: './#reminders' };
    const how = await deliver(event);
    await R.addInbox(event, how === 'notified' ? 'test' : 'inapp');
    window.dispatchEvent(new CustomEvent('sravanamithra:inbox'));
    return how;
  }
  // Real push: only possible after the owner fills push-config.js and runs a push server.
  async function subscribePush() {
    const config = window.PUSH_CONFIG || {};
    if (!config.vapidPublicKey || !config.serverUrl) return { ok: false, reason: 'not-configured' };
    if (!('PushManager' in window)) return { ok: false, reason: 'unsupported' };
    try {
      const reg = await navigator.serviceWorker.ready;
      const padding = '='.repeat((4 - config.vapidPublicKey.length % 4) % 4);
      const raw = atob((config.vapidPublicKey + padding).replace(/-/g, '+').replace(/_/g, '/'));
      const key = Uint8Array.from(raw, c => c.charCodeAt(0));
      const subscription = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      const res = await fetch(config.serverUrl.replace(/\/$/, '') + '/subscribe', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscription: subscription.toJSON(), lang: prefs().lang, city: prefs().city })
      });
      return { ok: res.ok, reason: res.ok ? 'subscribed' : 'server-error' };
    } catch (e) { return { ok: false, reason: 'failed' }; }
  }

  function init(theApi) {
    api = theApi;
    prefs();
    save();                                                   // makes sure the service worker has a copy
    window.setInterval(check, 30000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
    window.addEventListener('focus', check);
    window.addEventListener('online', () => { syncAnnouncements(); });
    check();
    if (navigator.onLine !== false) syncAnnouncements(); else loadSaved();
    scheduleTriggers();
  }
  function loadSaved() { window.dispatchEvent(new CustomEvent('sravanamithra:inbox')); }

  // Choices change when the app language, city or method change
  function refresh() { if (api) save(); }

  /* ================= the Reminders tab ================= */
  function view(a) {
    const { el, t, state } = a;
    const lang = () => (state.lang === 'en' ? 'en' : 'te');
    const p = prefs();
    const root = el('div', { className: 'rem' });
    const area = name => el('section', { className: 'rem-area ' + name });
    const status = area('status'), caps$ = area('caps'), controls = area('controls'), upcoming = area('upcoming'),
      inbox = area('inbox'), news = area('news'), pushBox = area('push');
    const live = el('p', { className: 'note', role: 'status' });
    const notice = text => { live.textContent = text; };

    const mark = (ok, text, detail) => el('li', { className: ok === true ? 'yes' : ok === false ? 'no' : 'maybe' },
      el('b', { className: 'mk', 'aria-hidden': 'true' }, ok === true ? '✓' : ok === false ? '✕' : '–'),
      el('span', {}, el('b', {}, text), detail ? el('small', {}, detail) : null));

    /* --- 1. the three kinds --- */
    const kinds = el('div', { className: 'kinds' },
      ['remKind1', 'remKind2', 'remKind3'].map((key, i) => el('div', { className: 'kind k' + (i + 1) },
        el('h3', {}, t(key + 'Title')), el('p', {}, t(key + 'Text')))));

    /* --- 2. what works on this device --- */
    async function drawCaps() {
      const c = caps();
      const periodic = await periodicState();
      if (!caps$.isConnected) return;
      const perm = c.permission;
      caps$.replaceChildren(el('h3', {}, t('remDevice')), el('ul', { className: 'marks' },
        mark(perm === 'granted' ? true : perm === 'default' ? null : false, t('capPermission'),
          perm === 'granted' ? t('capGranted') : perm === 'denied' ? t('capDenied') : perm === 'default' ? t('capAsk') : t('capNoApi')),
        mark(c.controlled, t('capOffline'), c.controlled ? t('capOfflineYes') : t('capOfflineNo')),
        mark(c.installed ? true : null, t('capInstalled'), c.installed ? t('capInstalledYes') : t('capInstalledNo')),
        mark(periodic === 'on' ? true : periodic === 'off' ? null : false, t('capPeriodic'),
          periodic === 'on' ? t('capPeriodicOn') : periodic === 'off' ? t('capPeriodicOff') : t('capPeriodicNo')),
        mark(c.trigger, t('capTrigger'), c.trigger ? t('capTriggerYes') : t('capTriggerNo')),
        mark(c.pushServer, t('capPush'), c.pushServer ? t('capPushYes') : t('capPushNo')),
        mark(c.online, t('capOnline'), c.online ? t('capOnlineYes') : t('capOnlineNo'))));
    }

    /* --- 3. turn on / off, test --- */
    function drawStatus() {
      const on = prefs().master;
      const c = caps();
      const how = !on ? t('remIsOff') : c.permission === 'granted' ? t('remIsOnSystem') : t('remIsOnInApp');
      const toggle = el('button', { type: 'button', className: 'pill primary', id: 'remToggle' }, on ? t('remTurnOff') : t('remTurnOn'));
      toggle.onclick = async () => {
        toggle.disabled = true;
        if (on) { await disable(); notice(t('remNowOff')); }
        else {
          const result = await enable();
          notice(result === 'system' ? t('remNowSystem') : result === 'denied' ? t('remNowDenied') : result === 'unsupported' ? t('remNowUnsupported') : t('remNowInApp'));
        }
        drawStatus(); drawCaps(); drawUpcoming();
      };
      const testButton = el('button', { type: 'button', className: 'pill', id: 'remTest' }, t('remTest'));
      testButton.onclick = async () => {
        const result = await test();
        notice(result === 'notified' ? t('remTestSent') : t('remTestInApp'));
        drawInbox();
      };
      status.replaceChildren(
        el('p', { className: 'rem-state ' + (on ? 'on' : 'off') }, el('b', {}, on ? '● ' : '○ '), how),
        el('div', { className: 'btnrow' }, toggle, testButton), live);
    }

    /* --- 4. what to be reminded about --- */
    function update(change) { change(prefs()); save().then(() => { drawUpcoming(); scheduleTriggers(); }); }
    function row(label, onValue, onChange, control) {
      const input = el('input', { type: 'checkbox', className: 'sw', checked: onValue });
      input.onchange = () => onChange(input.checked);
      return el('div', { className: 'rem-row' }, el('label', {}, input, el('span', {}, label)), control || null);
    }
    const timeBox = (key, label) => {
      const input = el('input', { type: 'time', value: p[key].time });
      input.setAttribute('aria-label', label);
      input.onchange = () => { if (/^\d\d:\d\d$/.test(input.value)) update(x => { x[key].time = input.value; }); };
      return input;
    };
    const leadBox = (key, label) => {
      const select = el('select', {}, [5, 10, 15, 30, 45, 60].map(n => el('option', { value: n }, n + ' ' + t('minutes'))));
      select.value = String(p[key].lead);
      if (select.value !== String(p[key].lead)) select.value = '15';
      select.setAttribute('aria-label', label);
      select.onchange = () => update(x => { x[key].lead = +select.value; });
      return select;
    };
    function drawControls() {
      const on = key => p[key].on;
      const set = (key, field) => value => update(x => { x[key][field || 'on'] = value; });
      controls.replaceChildren(el('h3', {}, t('remWhat')),
        row(t('remPanchangam'), on('panchangam'), set('panchangam'), timeBox('panchangam', t('remPanchangam'))),
        row(t('remHoroscope'), on('horoscope'), set('horoscope'), timeBox('horoscope', t('remHoroscope'))),
        row(t('remFestival'), on('festival'), set('festival'), timeBox('festival', t('remFestival'))),
        row(t('remFestivalEve'), p.festival.dayBefore, set('festival', 'dayBefore')),
        row(t('remVrata'), on('vrata'), set('vrata'), timeBox('vrata', t('remVrata'))),
        row(t('remRahu'), on('rahu'), set('rahu'), leadBox('rahu', t('remRahu'))),
        row(t('remYama'), on('yama'), set('yama'), leadBox('yama', t('remYama'))),
        row(t('remAbhijit'), on('muhurtham'), set('muhurtham'), leadBox('muhurtham', t('remAbhijit'))),
        row(t('remBrahma'), on('brahma'), set('brahma'), leadBox('brahma', t('remBrahma'))),
        row(t('remAnnounce'), on('announce'), set('announce')),
        el('p', { className: 'muted' }, t('remCityNote') + ' ' + a.nameOf(a.city())));
    }

    /* --- 5. the next reminders (worked out on this device, so they show offline too) --- */
    function drawUpcoming() {
      const now = Date.now();
      let list = [];
      try { list = R.plan(Object.assign({}, prefs(), { lang: lang(), city: state.city, method: state.method }), now, now + 7 * 86400000).slice(0, 12); } catch (e) { list = []; }
      upcoming.replaceChildren(el('h3', {}, t('remNext')),
        list.length ? el('ul', { className: 'events' }, list.map(ev => el('li', {},
          el('b', {}, a.longDate(R.isoOf(ev.at), { weekday: 'short', day: 'numeric', month: 'short', year: undefined }) + ' · ' + R.clock(ev.at, lang())),
          el('span', {}, ev.title), el('small', {}, ev.body))))
          : el('p', { className: 'muted' }, t('remNextNone')),
        el('p', { className: 'muted' }, t('remNextNote')));
    }

    /* --- 6. saved notifications (readable offline) --- */
    async function drawInbox() {
      const items = (await R.kv.get('inbox')) || [];
      if (!inbox.isConnected) return;
      const clear = el('button', { type: 'button', className: 'pill', disabled: !items.length }, t('remClear'));
      clear.onclick = async () => { await R.kv.set('inbox', []); drawInbox(); };
      const label = how => t(how === 'missed' ? 'howMissed' : how === 'announcement' ? 'howAnnouncement' : how === 'test' ? 'howTest' : how === 'inapp' ? 'howInApp' : 'howNotified');
      inbox.replaceChildren(el('h3', {}, t('remInbox')),
        items.length ? el('ul', { className: 'events' }, items.slice(0, 20).map(x => el('li', { className: 'how-' + x.how },
          el('b', {}, a.longDate(R.isoOf(x.at), { weekday: 'short', day: 'numeric', month: 'short', year: undefined }) + ' · ' + R.clock(x.at, lang())),
          el('span', {}, x.title), el('small', {}, x.body), el('em', { className: 'tagline' }, label(x.how)))))
          : el('p', { className: 'muted' }, t('remInboxNone')),
        el('div', { className: 'btnrow' }, clear), el('p', { className: 'muted' }, t('remInboxNote')));
    }

    /* --- 7. announcements from the owner --- */
    async function drawNews() {
      const saved = await R.kv.get('announcements');
      if (!news.isConnected) return;
      const items = saved ? saved.items : [];
      const sync = el('button', { type: 'button', className: 'pill', disabled: !caps().online }, t('remSync'));
      sync.onclick = async () => {
        sync.disabled = true;
        const result = await syncAnnouncements();
        notice(result.ok ? t('remSynced') : t('remSyncFailed'));
        drawNews(); drawInbox();
      };
      const when = saved && saved.syncedAt
        ? a.longDate(R.isoOf(saved.syncedAt), { weekday: undefined, day: 'numeric', month: 'short' }) + ' ' + R.clock(saved.syncedAt, lang())
        : t('remNever');
      news.replaceChildren(el('h3', {}, t('remNews')),
        items.length ? el('ul', { className: 'events' }, items.map(x => el('li', {},
          x.date ? el('b', {}, a.longDate(x.date, { weekday: undefined, day: 'numeric', month: 'short', year: 'numeric' })) : null,
          el('span', {}, x.title[state.lang === 'en' ? 0 : 1] || x.title[0]), el('small', {}, x.body[state.lang === 'en' ? 0 : 1] || x.body[0]))))
          : el('p', { className: 'muted' }, t('remNewsNone')),
        el('p', { className: 'muted' }, t('remLastSync') + ' ' + when),
        el('div', { className: 'btnrow' }, sync), el('p', { className: 'muted' }, t('remNewsNote')));
    }

    /* --- 8. real push --- */
    function drawPush() {
      const c = caps();
      const button = el('button', { type: 'button', className: 'pill', disabled: !c.pushServer || !c.pushApi }, t('remPushBtn'));
      button.onclick = async () => {
        button.disabled = true;
        const result = await subscribePush();
        notice(result.ok ? t('remPushOk') : t('remPushFail'));
        button.disabled = false;
      };
      pushBox.replaceChildren(el('h3', {}, t('remPushTitle')),
        el('p', {}, c.pushServer ? t('remPushReady') : t('remPushNotSet')), el('div', { className: 'btnrow' }, button),
        el('p', { className: 'muted' }, t('remPushHelp')));
    }

    drawStatus(); drawCaps(); drawControls(); drawUpcoming(); drawInbox(); drawNews(); drawPush();
    const again = () => { if (!root.isConnected) { window.removeEventListener('sravanamithra:inbox', again); return; } drawInbox(); drawNews(); };
    window.addEventListener('sravanamithra:inbox', again);
    root.append(kinds, status, caps$, controls, upcoming, inbox, news, pushBox,
      el('p', { className: 'muted' }, t('remPrivacy') + ' ', el('a', { href: 'privacy.html' }, t('privacyLink'))));
    return root;
  }

  FEATURES.reminders = view;
  window.Notify = { init, refresh, check, enable, disable, test, caps, syncAnnouncements, subscribePush, scheduleTriggers, prefs };
})();
