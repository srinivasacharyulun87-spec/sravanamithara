const $ = id => document.getElementById(id);

// [id, icon, English, Telugu]
const pages = [
  ['panchangam', '☀', 'Daily Panchangam', 'నేటి పంచాంగం'],
  ['rasis', '✦', '12 Rasis', '12 రాశులు'],
  ['nakshatras', '★', '27 Nakshatras', '27 నక్షత్రాలు'],
  ['festivals', '❁', 'Festival Calendar', 'పండుగల క్యాలెండర్'],
  ['muhurtham', '◷', 'Muhurtham', 'ముహూర్తం'],
  ['horoscope', '☾', 'Daily Horoscope', 'దిన ఫలాలు']
];

const rasis = {
  en: 'Mesha,Vrishabha,Mithuna,Karkataka,Simha,Kanya,Tula,Vrischika,Dhanu,Makara,Kumbha,Meena',
  te: 'మేషం,వృషభం,మిథునం,కర్కాటకం,సింహం,కన్య,తుల,వృశ్చికం,ధనుస్సు,మకరం,కుంభం,మీనం'
};
const stars = {
  en: 'Ashwini,Bharani,Krittika,Rohini,Mrigashira,Ardra,Punarvasu,Pushyami,Ashlesha,Magha,Purva Phalguni,Uttara Phalguni,Hasta,Chitra,Swati,Vishakha,Anuradha,Jyeshtha,Mula,Purvashadha,Uttarashadha,Shravana,Dhanishta,Shatabhisha,Purvabhadra,Uttarabhadra,Revati',
  te: 'అశ్విని,భరణి,కృత్తిక,రోహిణి,మృగశిర,ఆర్ద్ర,పునర్వసు,పుష్యమి,ఆశ్లేష,మఖ,పుబ్బ,ఉత్తర,హస్త,చిత్త,స్వాతి,విశాఖ,అనూరాధ,జ్యేష్ఠ,మూల,పూర్వాషాఢ,ఉత్తరాషాఢ,శ్రవణం,ధనిష్ఠ,శతభిషం,పూర్వాభాద్ర,ఉత్తరాభాద్ర,రేవతి'
};
const festivals = {
  en: 'Makara Sankranti (mid January),Maha Shivaratri (February or March),Ugadi (March or April)',
  te: 'మకర సంక్రాంతి (జనవరి మధ్యలో),మహా శివరాత్రి (ఫిబ్రవరి లేదా మార్చి),ఉగాది (మార్చి లేదా ఏప్రిల్)'
};
const quote = { en: '"Truth alone triumphs." (Mundaka Upanishad)', te: '"సత్యమేవ జయతే." (ముండకోపనిషత్తు)' };

let lang = 'en';
let large = false;
try {
  lang = localStorage.getItem('lang') === 'te' ? 'te' : 'en';
  large = localStorage.getItem('large') === 'yes';
} catch (e) {}

function save() {
  try {
    localStorage.setItem('lang', lang);
    localStorage.setItem('large', large ? 'yes' : 'no');
  } catch (e) {}
}

function fill(list, text) {
  list.textContent = '';
  text.split(',').forEach(name => {
    const li = document.createElement('li');
    li.textContent = name;
    list.append(li);
  });
}

function links(box) {
  box.textContent = '';
  pages.forEach(([id, icon, en, te]) => {
    const a = document.createElement('a');
    const s = document.createElement('span');
    a.href = '#' + id;
    s.textContent = icon + ' ';
    s.setAttribute('aria-hidden', 'true');
    a.append(s, lang === 'en' ? en : te);
    box.append(a);
  });
}

function show() {
  document.documentElement.lang = lang;
  document.documentElement.classList.toggle('large', large);
  document.querySelectorAll('[data-en]').forEach(el => el.textContent = el.dataset[lang]);
  $('lang').textContent = lang === 'en' ? 'తెలుగు' : 'English';
  $('date').textContent = new Date().toLocaleDateString(lang === 'en' ? 'en-IN' : 'te-IN',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('quote').textContent = quote[lang];
  fill($('upcoming'), festivals[lang]);
  links($('tiles'));
  links($('drawer'));

  const page = pages.find(p => '#' + p[0] === location.hash);
  $('home').hidden = !!page;
  $('page').hidden = !page;
  if (!page) return;

  $('pageTitle').textContent = lang === 'en' ? page[2] : page[3];
  const lists = { rasis: rasis[lang], nakshatras: stars[lang], festivals: festivals[lang] };
  $('pageList').textContent = '';
  if (lists[page[0]]) fill($('pageList'), lists[page[0]]);
  $('pageNote').textContent = lists[page[0]]
    ? (lang === 'en' ? 'Basic list. More details will be added later.' : 'ప్రాథమిక జాబితా. మరిన్ని వివరాలు తర్వాత చేరుస్తాం.')
    : (lang === 'en' ? 'No real data yet. A trusted data source is needed.' : 'ఇంకా నిజమైన సమాచారం లేదు. నమ్మకమైన మూలం అవసరం.');
}

function close() {
  ['drawer', 'settings'].forEach(id => $(id).hidden = true);
  ['menuBtn', 'setBtn'].forEach(id => $(id).setAttribute('aria-expanded', 'false'));
}
function toggle(panel, button) {
  const open = $(panel).hidden;
  close();
  $(panel).hidden = !open;
  $(button).setAttribute('aria-expanded', String(open));
}

$('menuBtn').onclick = () => toggle('drawer', 'menuBtn');
$('setBtn').onclick = () => toggle('settings', 'setBtn');
$('lang').onclick = () => { lang = lang === 'en' ? 'te' : 'en'; save(); show(); };
$('small').onclick = () => { large = false; save(); show(); };
$('big').onclick = () => { large = true; save(); show(); };
window.onhashchange = () => { close(); show(); scrollTo(0, 0); };
show();
