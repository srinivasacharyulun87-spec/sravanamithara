// Approximate Panchangam from Sun and Moon positions (Lahiri ayanamsa, India time)
(() => {
  const rad = Math.PI / 180;
  const norm = x => ((x % 360) + 360) % 360;
  const sin = d => Math.sin(d * rad), cos = d => Math.cos(d * rad);
  const days = ms => ms / 86400000 + 2440587.5 - 2451545; // days since year 2000

  function sun(d) {
    const g = 357.529 + 0.98560028 * d;
    return norm(280.459 + 0.98564736 * d + 1.915 * sin(g) + 0.020 * sin(2 * g) - 0.0057);
  }

  // [size, D, M, M', F] main terms of the Moon's motion
  const terms = [[6.288774,0,0,1,0],[1.274027,2,0,-1,0],[0.658314,2,0,0,0],[0.213618,0,0,2,0],
    [-0.185116,0,1,0,0],[-0.114332,0,0,0,2],[0.058793,2,0,-2,0],[0.057066,2,-1,-1,0],
    [0.053322,2,0,1,0],[0.045758,2,-1,0,0],[-0.040923,0,1,-1,0],[-0.034720,1,0,0,0],
    [-0.030383,0,1,1,0],[0.015327,2,0,0,-2],[-0.012528,0,0,1,2],[0.010980,0,0,1,-2],
    [0.010675,4,0,-1,0],[0.010034,0,0,3,0],[0.008548,4,0,-2,0],[-0.007888,2,1,-1,0],
    [-0.006766,2,1,0,0],[-0.005163,1,0,-1,0]];

  function moon(d) {
    const T = d / 36525;
    const L = 218.3164477 + 481267.88123421 * T;
    const D = 297.8501921 + 445267.1114034 * T;
    const M = 357.5291092 + 35999.0502909 * T;
    const P = 134.9633964 + 477198.8675055 * T;
    const F = 93.2720950 + 483202.0175233 * T;
    return norm(terms.reduce((s, [a, d1, m, p, f]) => s + a * sin(d1 * D + m * M + p * P + f * F), L));
  }

  const ayan = d => 23.853 + 1.3969 * d / 36525;
  const tithiAngle = t => norm(moon(days(t)) - sun(days(t)));
  const starAngle = t => norm(moon(days(t)) - ayan(days(t)));
  const yogaAngle = t => norm(sun(days(t)) + moon(days(t)) - 2 * ayan(days(t)));

  // Time when the current value ends
  function endTime(angle, size, start) {
    const now = Math.floor(angle(start) / size);
    let lo = start, hi = start;
    while (Math.floor(angle(hi) / size) === now) { lo = hi; hi += 3600000; }
    while (hi - lo > 30000) {
      const mid = (lo + hi) / 2;
      if (Math.floor(angle(mid) / size) === now) lo = mid; else hi = mid;
    }
    return hi;
  }

  function sunTimes(y, m, day, lat, lon) {
    const noon = Date.UTC(y, m - 1, day, 12) - lon * 240000;
    const d = days(noon), L = sun(d), e = 23.439 - 0.0000004 * d;
    const dec = Math.asin(sin(e) * sin(L)) / rad;
    const ra = Math.atan2(cos(e) * sin(L), cos(L)) / rad;
    const eq = ((norm(280.459 + 0.98564736 * d - ra) + 180) % 360) - 180; // degrees
    const half = Math.acos((sin(-0.833) - sin(lat) * sin(dec)) / (cos(lat) * cos(dec))) / rad;
    const mid = noon - eq * 240000;
    return { rise: mid - half * 240000, set: mid + half * 240000 };
  }

  const list = s => s.split(',');
  const T = {
    en: list('Pratipada,Dwitiya,Tritiya,Chaturthi,Panchami,Shashthi,Saptami,Ashtami,Navami,Dashami,Ekadashi,Dwadashi,Trayodashi,Chaturdashi'),
    te: list('పాడ్యమి,విదియ,తదియ,చవితి,పంచమి,షష్ఠి,సప్తమి,అష్టమి,నవమి,దశమి,ఏకాదశి,ద్వాదశి,త్రయోదశి,చతుర్దశి')
  };
  const YOGA = {
    en: list('Vishkambha,Priti,Ayushman,Saubhagya,Shobhana,Atiganda,Sukarma,Dhriti,Shula,Ganda,Vriddhi,Dhruva,Vyaghata,Harshana,Vajra,Siddhi,Vyatipata,Variyan,Parigha,Shiva,Siddha,Sadhya,Shubha,Shukla,Brahma,Indra,Vaidhriti'),
    te: list('విష్కంభం,ప్రీతి,ఆయుష్మాన్,సౌభాగ్యం,శోభనం,అతిగండం,సుకర్మ,ధృతి,శూలం,గండం,వృద్ధి,ధ్రువం,వ్యాఘాతం,హర్షణం,వజ్రం,సిద్ధి,వ్యతీపాతం,వరీయాన్,పరిఘం,శివం,సిద్ధం,సాధ్యం,శుభం,శుక్లం,బ్రహ్మం,ఐంద్రం,వైధృతి')
  };
  const KAR = { en: list('Bava,Balava,Kaulava,Taitila,Garaja,Vanija,Vishti'), te: list('బవ,బాలవ,కౌలవ,తైతుల,గరజి,వణిజ,భద్ర') };
  const STAR = {
    en: list('Ashwini,Bharani,Krittika,Rohini,Mrigashira,Ardra,Punarvasu,Pushyami,Ashlesha,Magha,Purva Phalguni,Uttara Phalguni,Hasta,Chitra,Swati,Vishakha,Anuradha,Jyeshtha,Mula,Purvashadha,Uttarashadha,Shravana,Dhanishta,Shatabhisha,Purvabhadra,Uttarabhadra,Revati'),
    te: list('అశ్విని,భరణి,కృత్తిక,రోహిణి,మృగశిర,ఆర్ద్ర,పునర్వసు,పుష్యమి,ఆశ్లేష,మఖ,పుబ్బ,ఉత్తర,హస్త,చిత్త,స్వాతి,విశాఖ,అనూరాధ,జ్యేష్ఠ,మూల,పూర్వాషాఢ,ఉత్తరాషాఢ,శ్రవణం,ధనిష్ఠ,శతభిషం,పూర్వాభాద్ర,ఉత్తరాభాద్ర,రేవతి')
  };

  function tithiName(i, l) {
    if (i === 14) return l === 'en' ? 'Purnima' : 'పౌర్ణమి';
    if (i === 29) return l === 'en' ? 'Amavasya' : 'అమావాస్య';
    const paksha = i < 15 ? (l === 'en' ? 'Shukla ' : 'శుక్ల ') : (l === 'en' ? 'Krishna ' : 'బహుళ ');
    return paksha + T[l][i % 15];
  }
  function karanaName(k, l) {
    const fixed = { 0: ['Kimstughna', 'కింస్తుఘ్నం'], 57: ['Shakuni', 'శకుని'], 58: ['Chatushpada', 'చతుష్పాత్'], 59: ['Naga', 'నాగవం'] };
    return fixed[k] ? fixed[k][l === 'en' ? 0 : 1] : KAR[l][(k - 1) % 7];
  }

  const cities = [['Hyderabad', 'హైదరాబాద్', 17.385, 78.487], ['Vijayawada', 'విజయవాడ', 16.506, 80.648],
    ['Visakhapatnam', 'విశాఖపట్నం', 17.687, 83.218], ['Tirupati', 'తిరుపతి', 13.629, 79.419]];
  // Day is split into 8 parts. Order: Sunday to Saturday
  const bad = [['Rahu Kalam', 'రాహు కాలం', [7,1,6,4,5,3,2]], ['Yamagandam', 'యమగండం', [4,3,2,1,0,6,5]], ['Gulika Kalam', 'గుళిక కాలం', [6,5,4,3,2,1,0]]];

  function calculate(y, m, day, city) {
    const { rise, set } = sunTimes(y, m, day, city[2], city[3]);
    return { rise, set,
      tithi: Math.floor(tithiAngle(rise) / 12), tithiEnd: endTime(tithiAngle, 12, rise),
      star: Math.floor(starAngle(rise) / (40 / 3)), starEnd: endTime(starAngle, 40 / 3, rise),
      yoga: Math.floor(yogaAngle(rise) / (40 / 3)), yogaEnd: endTime(yogaAngle, 40 / 3, rise),
      karana: Math.floor(tithiAngle(rise) / 6), karanaEnd: endTime(tithiAngle, 6, rise) };
  }

  const dl = document.querySelector('.card dl');
  const badge = document.querySelector('.card .badge');
  const picker = document.createElement('select');
  picker.setAttribute('aria-label', 'City');
  picker.style.cssText = 'font:inherit;min-height:44px;margin-bottom:10px;padding:0 10px;border-radius:12px;width:100%';
  badge.after(picker);
  let chosen = 0;
  try { chosen = Number(localStorage.getItem('city')) || 0; } catch (e) {}

  function draw() {
    const l = document.documentElement.lang === 'te' ? 'te' : 'en';
    picker.textContent = '';
    cities.forEach((c, i) => picker.add(new Option(c[l === 'en' ? 0 : 1], i)));
    picker.value = chosen;

    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
    const [y, m, day] = today.split('-').map(Number);
    const p = calculate(y, m, day, cities[chosen]);
    const clock = t => new Date(t).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' });
    const until = t => {
      const date = new Date(t).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      const next = date === today ? '' : (l === 'en' ? 'tomorrow ' : 'రేపు ');
      return l === 'en' ? ' (until ' + next + clock(t) + ')' : ' (' + next + clock(t) + ' వరకు)';
    };

    const values = [tithiName(p.tithi, l) + until(p.tithiEnd), STAR[l][p.star] + until(p.starEnd),
      YOGA[l][p.yoga] + until(p.yogaEnd), karanaName(p.karana, l) + until(p.karanaEnd), clock(p.rise), clock(p.set)];
    dl.querySelectorAll('dd').forEach((dd, i) => {
      delete dd.dataset.en;
      delete dd.dataset.te;
      if (i < 6) dd.textContent = values[i];
    });

    dl.querySelectorAll('.bad').forEach(el => el.remove());
    const weekday = new Date(Date.UTC(y, m - 1, day)).getUTCDay();
    const part = (p.set - p.rise) / 8;
    bad.forEach(([en, te, order]) => {
      const box = document.createElement('div');
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      box.className = 'bad';
      dt.textContent = l === 'en' ? en : te;
      const start = p.rise + order[weekday] * part;
      dd.textContent = clock(start) + ' – ' + clock(start + part);
      box.append(dt, dd);
      dl.append(box);
    });

    delete badge.dataset.en;
    delete badge.dataset.te;
    badge.textContent = l === 'en' ? 'Calculated at sunrise, approximate' : 'సూర్యోదయ సమయానికి లెక్కించిన సుమారు విలువలు';

    if (location.hash === '#panchangam') {
      document.getElementById('pageNote').textContent = l === 'en' ? 'See today\'s Panchangam on the Home screen.' : 'నేటి పంచాంగం హోమ్ పేజీలో చూడండి.';
    }
  }

  picker.onchange = () => {
    chosen = Number(picker.value);
    try { localStorage.setItem('city', chosen); } catch (e) {}
    draw();
  };
  document.getElementById('lang').addEventListener('click', draw);
  window.addEventListener('hashchange', draw);
  window.panchangam = { calculate, cities, tithiAngle, endTime };
  draw();
})();
