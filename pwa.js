/* pwa.js : offline use and installing.
   - registers the service worker (sw.js) that keeps the app files for offline use
   - shows a bar when the internet is gone, and another when a new version is ready
   - shows an "Install app" button when the browser offers it (Android Chrome and others)
   Text on the bars comes from translations.js (data-t) and is filled in by script.js.
   This file works on its own: if it fails, the rest of the app still runs. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  let installEvent = null;
  const hadController = 'serviceWorker' in navigator && Boolean(navigator.serviceWorker.controller);

  function showOnline() {
    const off = navigator.onLine === false;
    if ($('netBar')) $('netBar').hidden = !off;
    document.documentElement.classList.toggle('is-offline', off);
    if (!off && registration) registration.update().catch(() => {});      // back online: look for new files
  }

  let registration = null;
  async function offlineReady() {
    try { return Boolean(await caches.match('index.html')) && Boolean(navigator.serviceWorker.controller); } catch (e) { return false; }
  }
  async function showState() {
    const box = $('pwaState');
    if (!box) return;
    const ready = await offlineReady();
    box.dataset.ready = ready ? 'yes' : 'no';
    box.dataset.t = ready ? 'pwaReady' : 'pwaNotReady';
    if (window.TEXT && window.TEXT[box.dataset.t]) box.textContent = window.TEXT[box.dataset.t][document.documentElement.lang === 'te' ? 1 : 0];
  }

  window.addEventListener('online', showOnline);
  window.addEventListener('offline', showOnline);

  // The browser says the app can be installed: keep the event and show our own button
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    installEvent = event;
    if ($('installBtn')) $('installBtn').hidden = false;
  });
  window.addEventListener('appinstalled', () => {
    installEvent = null;
    if ($('installBtn')) $('installBtn').hidden = true;
  });

  document.addEventListener('DOMContentLoaded', () => {
    showOnline();
    if ($('installBtn')) {
      $('installBtn').onclick = async () => {
        if (!installEvent) return;
        installEvent.prompt();
        try { await installEvent.userChoice; } catch (e) { /* ignore */ }
        installEvent = null;
        $('installBtn').hidden = true;
      };
    }
    if ($('reloadBtn')) $('reloadBtn').onclick = () => location.reload();

    if (!('serviceWorker' in navigator) || !location.protocol.startsWith('http')) { showState(); return; }

    navigator.serviceWorker.register('sw.js').catch(() => showState());
    // "ready" is answered as soon as a worker is active, even if register() itself is still waiting for an update check
    navigator.serviceWorker.ready.then(reg => {
      registration = reg;
      window.PWA.registration = reg;
      reg.update().catch(() => {});
      showState();
    });
    showState();

    // A new version took over: ask the person to reload (we never reload by ourselves)
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && $('updateBar')) $('updateBar').hidden = false;
      showState();
    });
    // A notification was tapped while the app was already open
    navigator.serviceWorker.addEventListener('message', event => {
      const data = event.data || {};
      if (data.type === 'open' && typeof data.hash === 'string' && /^#[a-z]+$/.test(data.hash)) location.hash = data.hash;
    });
    // Ask the browser not to delete the saved reminders and settings when it is short of space
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* ignore */ }
  });

  window.PWA = { registration: null, offlineReady, showState };
})();
