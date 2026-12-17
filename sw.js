// Service worker: offline use, reminders in the background (where the browser allows it) and push messages.
//
// FILES   Online: always fetch the newest file and keep a copy. Offline: use the saved copy.
// REMINDERS  Chrome on Android can wake this worker now and then ("periodic background sync", installed app only).
//            Then it shows any reminder that is due. Timing is chosen by the browser, so it is NOT exact.
// PUSH    A real push message from a server (push-config.js) is shown here. Without a server nothing arrives.
self.window = self;                         // the data files write to "window"; a worker has no window
importScripts('version.js');
const PREFIX = 'sravanamithara-';
const CACHE_NAME = PREFIX + self.APP_VERSION;

// Needed to start: if one of these cannot be fetched, the new version is not installed and the old one keeps working.
const CORE = ['./', 'index.html', 'style.css', 'version.js', 'translations.js', 'info.js', 'cities.js', 'festivals.js',
  'book.js', 'panchangam.js', 'script.js', 'manifest.json', 'icon-192.png.png', 'icon-512.png.png'];
// Nice to have: a missing one does not stop the install.
const MORE = ['navagraha.js', 'reminders.js', 'push-config.js', 'notify.js', 'voice.js', 'kundali.js', 'pwa.js', 'offline.html', 'announcements.json'];

// The reminder code is shared with the page. If it cannot be loaded, the app still works without background reminders.
let reminderCodeReady = false;
try {
  importScripts('info.js', 'cities.js', 'festivals.js', 'book.js', 'panchangam.js', 'reminders.js');
  reminderCodeReady = Boolean(self.Reminders && self.Panchangam && self.INFO);
} catch (error) { reminderCodeReady = false; }

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await cache.addAll(CORE.map(file => new Request(file, { cache: 'reload' })));
    await Promise.all(MORE.map(file => cache.add(new Request(file, { cache: 'reload' })).catch(() => {})));
  })());
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE_NAME).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const ownFile = url.origin === self.location.origin;
  const font = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (!ownFile && !font) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const response = await fetch(request, ownFile ? { cache: 'no-cache' } : undefined);
      if (response.ok || response.type === 'opaque') await cache.put(request, response.clone());
      return response;
    } catch (error) {
      const saved = await cache.match(request, { ignoreSearch: ownFile });
      if (saved) return saved;
      if (request.mode === 'navigate') {
        return (await cache.match('index.html')) || (await cache.match('offline.html')) || Response.error();
      }
      return Response.error();
    }
  })());
});

/* ---------- reminders ---------- */
function showReminder(event) {
  if (reminderCodeReady) return self.Reminders.showOne(self.registration, event);
  return self.registration.showNotification(event.title, { body: event.body, tag: event.id, icon: 'icon-192.png.png', data: { url: event.url } });
}
async function checkReminders(options) {
  if (!reminderCodeReady) return [];
  return self.Reminders.run(Object.assign({ notify: async event => { await showReminder(event); return 'notified'; } }, options));
}
async function checkAnnouncements() {
  if (!reminderCodeReady) return;
  await self.Reminders.syncAnnouncements({
    load: async () => { const res = await fetch('announcements.json', { cache: 'no-cache' }); if (!res.ok) throw new Error('no file'); return res.json(); },
    notify: async event => { await showReminder(event); }
  });
}

// Chrome wakes the worker now and then (installed app only, timing not exact)
self.addEventListener('periodicsync', event => {
  if (event.tag === 'sravanamithra-reminders') {
    event.waitUntil((async () => {
      await checkReminders({ popGrace: 3 * 3600 * 1000 });      // a reminder up to 3 hours late is still shown
      await checkAnnouncements();
    })());
  }
});

// The page can ask for a check (used when testing)
self.addEventListener('message', event => {
  const data = event.data || {};
  if (data.type === 'check-reminders') {
    event.waitUntil(checkReminders({ now: data.now, popGrace: data.popGrace }).then(shown => {
      if (event.source && event.source.postMessage) event.source.postMessage({ type: 'reminders-checked', count: shown.length });
    }));
  }
});

/* ---------- real push (needs a push server: see push-config.js) ---------- */
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (error) { data = { body: event.data ? event.data.text() : '' }; }
  const item = {
    id: String(data.tag || 'push:' + Date.now()), at: Date.now(),
    title: String(data.title || 'శ్రవణమిత్ర'), body: String(data.body || ''), url: String(data.url || './#panchangam')
  };
  event.waitUntil((async () => {
    await showReminder(item);                                    // a push must always show something
    if (reminderCodeReady) await self.Reminders.addInbox(item, 'announcement');
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || './#panchangam', self.registration.scope);
  event.waitUntil((async () => {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    const open = windows.find(w => w.url.startsWith(self.registration.scope));
    if (open) {
      await open.focus();
      open.postMessage({ type: 'open', hash: target.hash || '#panchangam' });
    } else {
      await self.clients.openWindow(target.href);
    }
  })());
});
