// Menu items: [icon, English name, Telugu name]
const sections = [
  ['☀', 'Daily Panchangam', 'నేటి పంచాంగం'],
  ['✦', '12 Rasis', '12 రాశులు'],
  ['★', '27 Nakshatras', '27 నక్షత్రాలు'],
  ['❁', 'Festival Calendar', 'పండుగల క్యాలెండర్'],
  ['◷', 'Muhurtham', 'ముహూర్తం'],
  ['☾', 'Daily Horoscope', 'దిన ఫలాలు'],
  ['ॐ', 'About', 'మా గురించి']
];

let lang = 'en';
let chosen = null; // the menu card the user tapped

function show() {
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-en]').forEach(el => el.textContent = el.dataset[lang]);
  document.getElementById('lang').textContent = lang === 'en' ? 'తెలుగు' : 'English';
  document.getElementById('date').textContent = new Date().toLocaleDateString(
    lang === 'en' ? 'en-IN' : 'te-IN',
    { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  const menu = document.getElementById('menu');
  menu.textContent = '';
  sections.forEach((item, i) => {
    const button = document.createElement('button');
    const icon = document.createElement('span');
    icon.textContent = item[0];
    button.append(icon, lang === 'en' ? item[1] : item[2]);
    button.onclick = () => { chosen = i; show(); };
    menu.append(button);
  });

  const soon = document.getElementById('soon');
  soon.hidden = chosen === null;
  if (chosen !== null) {
    soon.textContent = lang === 'en'
      ? sections[chosen][1] + ': coming in a later step.'
      : sections[chosen][2] + ': తర్వాతి దశలో వస్తుంది.';
  }
} 

document.getElementById('lang').onclick = () => {
  lang = lang === 'en' ? 'te' : 'en';
  show();
};

show();
