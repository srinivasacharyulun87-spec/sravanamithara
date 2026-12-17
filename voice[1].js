/* voice.js : "Listen" bar. Reads the Panchangam or the Moon sign aloud with the browser's SpeechSynthesis.
   Which voices exist depends on the phone, the computer and the browser. Some devices have no Telugu voice.
   Nothing is sent anywhere by this app: the browser or the device does the speaking. */
(function () {
  'use strict';
  const FEATURES = (window.FEATURES = window.FEATURES || {});
  const supported = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  const synth = supported ? window.speechSynthesis : null;

  /* ---------- the player ---------- */
  // Long text is spoken sentence by sentence. Pause = stop now and remember the sentence;
  // Play again = continue from that sentence. (The browser's own pause does not work on many Android phones.)
  const player = { chunks: [], index: 0, status: 'idle', lang: 'te', voiceURI: '', rate: 1, token: 0, kind: '' };
  const listeners = new Set();
  const notify = () => listeners.forEach(fn => fn(player.status, player.index, player.chunks.length));
  const setStatus = status => { player.status = status; notify(); };

  const voices = () => (supported ? synth.getVoices() || [] : []);
  const voicesFor = lang => voices().filter(v => String(v.lang).toLowerCase().replace('_', '-').startsWith(lang === 'te' ? 'te' : 'en'));
  function chooseVoice(lang, uri) {
    const list = voicesFor(lang);
    return list.find(v => v.voiceURI === uri) || (lang === 'en' ? list.find(v => /en-IN/i.test(v.lang)) : null) || list[0] || null;
  }

  function speakFrom(index, token) {
    if (token !== player.token) return;
    if (index >= player.chunks.length) { player.index = 0; setStatus('idle'); return; }
    player.index = index;
    const utterance = new window.SpeechSynthesisUtterance(player.chunks[index]);
    utterance.lang = player.lang === 'te' ? 'te-IN' : 'en-IN';
    utterance.rate = player.rate;
    const voice = chooseVoice(player.lang, player.voiceURI);
    if (voice) { utterance.voice = voice; utterance.lang = voice.lang; }
    utterance.onend = () => speakFrom(index + 1, token);
    utterance.onerror = event => {
      if (token !== player.token) return;                       // we cancelled it ourselves (pause or stop)
      if (event && (event.error === 'canceled' || event.error === 'interrupted')) return;
      player.token++;
      setStatus('error');
    };
    notify();
    synth.speak(utterance);
  }

  function play(chunks, options) {
    if (!supported) return false;
    Object.assign(player, { lang: options.lang, voiceURI: options.voiceURI || '', rate: options.rate || 1, kind: options.kind || '' });
    synth.cancel();
    player.token++;
    player.chunks = chunks.filter(Boolean);
    if (!player.chunks.length) { setStatus('idle'); return false; }
    setStatus('playing');
    speakFrom(0, player.token);
    return true;
  }
  function pause() {
    if (!supported || player.status !== 'playing') return;
    player.token++;                                              // the cancelled sentence must not move on
    synth.cancel();
    setStatus('paused');
  }
  function resume() {
    if (!supported || player.status !== 'paused') return;
    player.token++;
    setStatus('playing');
    speakFrom(player.index, player.token);
  }
  function stop() {
    if (!supported) return;
    player.token++;
    synth.cancel();
    player.index = 0;
    if (player.status !== 'idle') setStatus('idle');
  }
  if (supported) {
    window.addEventListener('pagehide', stop);
    if (synth.addEventListener) synth.addEventListener('voiceschanged', notify);
  }

  /* ---------- the Listen bar (for the Panchangam and Horoscope tabs) ---------- */
  function bar(a, kind) {
    const { el, t, state } = a;
    const box = el('div', { className: 'voice' }, el('h2', {}, '🔊\uFE0E ', t('listenTitle')));
    if (!supported) { box.append(el('p', { className: 'warn' }, t('voiceNone'))); return box; }

    const saved = a.store.get('voiceLang');
    let lang = saved === 'te' || saved === 'en' ? saved : state.lang;
    let voiceURI = a.store.get('voiceURI') || '';
    let rate = +a.store.get('voiceRate') || 1;

    const langSelect = el('select', {}, el('option', { value: 'te' }, 'తెలుగు'), el('option', { value: 'en' }, 'English'));
    langSelect.value = lang;
    const voiceSelect = el('select', {});
    const rateSelect = el('select', {}, [[0.8, 'rateSlow'], [1, 'rateNormal'], [1.2, 'rateFast']].map(([v, key]) => el('option', { value: v }, t(key))));
    rateSelect.value = String(rate);
    if (rateSelect.value !== String(rate)) { rateSelect.value = '1'; rate = 1; }
    const field = (label, control) => el('label', { className: 'field' }, el('span', {}, label), control);

    const playBtn = el('button', { type: 'button', className: 'pill primary' });
    const stopBtn = el('button', { type: 'button', className: 'pill' }, '■\uFE0E ', t('voiceStop'));
    const message = el('p', { className: 'note', role: 'status' });

    function fillVoices() {
      const list = voicesFor(lang);
      voiceSelect.replaceChildren(el('option', { value: '' }, t('voiceAuto')), ...list.map(v => el('option', { value: v.voiceURI }, v.name + ' (' + v.lang + ')')));
      voiceSelect.value = list.some(v => v.voiceURI === voiceURI) ? voiceURI : '';
      voiceSelect.disabled = list.length === 0;
      message.textContent = list.length === 0 ? t(lang === 'te' ? 'voiceNoTelugu' : 'voiceNoEnglish') : '';
      message.className = 'note' + (list.length === 0 ? ' warn' : '');
    }
    function show() {
      const mine = player.kind === kind;
      const status = mine ? player.status : 'idle';
      playBtn.textContent = (status === 'playing' ? '❚❚\uFE0E ' : '▶\uFE0E ') + t(status === 'playing' ? 'voicePause' : status === 'paused' ? 'voiceResume' : 'voicePlay');
      playBtn.setAttribute('aria-pressed', String(status === 'playing'));
      stopBtn.disabled = status === 'idle';
      if (mine && status === 'error') { message.textContent = t('voiceError'); message.className = 'note warn'; }
    }
    const listener = () => { if (!box.isConnected) { listeners.delete(listener); return; } show(); };
    listeners.add(listener);

    langSelect.onchange = () => { lang = langSelect.value; a.store.set('voiceLang', lang); if (player.status !== 'idle') stop(); fillVoices(); show(); };
    voiceSelect.onchange = () => { voiceURI = voiceSelect.value; a.store.set('voiceURI', voiceURI); };
    rateSelect.onchange = () => { rate = +rateSelect.value; a.store.set('voiceRate', String(rate)); };
    playBtn.onclick = () => {
      const mine = player.kind === kind;
      if (mine && player.status === 'playing') pause();
      else if (mine && player.status === 'paused') resume();
      else if (!play(a.speechText(kind, lang), { lang, voiceURI, rate, kind })) { message.textContent = t('voiceError'); message.className = 'note warn'; }
    };
    stopBtn.onclick = stop;
    const onVoices = () => {                                      // many phones load their voices a moment late
      if (!box.isConnected) { synth.removeEventListener('voiceschanged', onVoices); return; }
      fillVoices();
    };
    if (synth.addEventListener) synth.addEventListener('voiceschanged', onVoices);
    fillVoices();
    show();

    box.append(el('div', { className: 'voice-grid' }, field(t('voiceLang'), langSelect), field(t('voiceVoice'), voiceSelect), field(t('voiceSpeed'), rateSelect)),
      el('div', { className: 'btnrow' }, playBtn, stopBtn), message,
      el('p', { className: 'muted' }, t('voiceNote')));
    return box;
  }

  FEATURES.listen = bar;
  window.Voice = { supported, play, pause, resume, stop, voicesFor, player };
})();
