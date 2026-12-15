/* panchangam.js : calculation engine only (no screen code here).
   Two methods:
     'surya' = Surya Siddhanta (traditional "purva paddhati"). Checked against the
               Butte Gantala Panchangam for 5-15 Dec 2026: within about 10 minutes.
     'drik'  = modern Sun and Moon positions with Lahiri ayanamsa (approximate).
   All results are times in milliseconds; the screen formats them in India time. */
(function (root) {
  'use strict';
  const RAD = Math.PI / 180;
  const DAY = 86400000;
  const sin = d => Math.sin(d * RAD);
  const cos = d => Math.cos(d * RAD);
  const norm = x => ((x % 360) + 360) % 360;
  const julian = ms => ms / DAY + 2440587.5;

  /* ---------- Surya Siddhanta ---------- */
  const CIVIL_DAYS = 1577917828;                 // civil days in one Mahayuga
  const KALI_EPOCH = 588465.5 - 75.7684 / 360;   // midnight at Ujjain
  const SUN_APOGEE = 77 + 17 / 60;

  function mandaEquation(mean, apogee, evenSize, oddSize) {
    const size = evenSize - (evenSize - oddSize) * Math.abs(sin(mean - apogee));
    return -Math.asin(size / 360 * sin(mean - apogee)) / RAD;
  }

  function surya(ms) {
    const days = julian(ms) - KALI_EPOCH;
    const turns = revolutions => norm((days * revolutions / CIVIL_DAYS % 1) * 360);
    const sunMean = turns(4320000);
    const moonMean = turns(57753336);
    const moonApogee = norm(90 + turns(488203));
    const sunEq = mandaEquation(sunMean, SUN_APOGEE, 14, 13 + 40 / 60);
    const moonEq = mandaEquation(moonMean, moonApogee, 32, 31 + 40 / 60);
    const shift = sunEq / 360;                   // bhujantara correction
    return {
      sun: norm(sunMean + sunEq + shift * 0.9856),
      moon: norm(moonMean + moonEq + shift * 13.1764)
    };
  }

  /* ---------- Drik (modern positions) ---------- */
  const daysFrom2000 = ms => julian(ms) - 2451545;

  function sunTropical(d) {
    const g = 357.529 + 0.98560028 * d;
    return norm(280.459 + 0.98564736 * d + 1.915 * sin(g) + 0.020 * sin(2 * g) - 0.0057);
  }

  // [size, D, M, M', F] : main terms of the Moon's motion
  const MOON_TERMS = [[6.288774,0,0,1,0],[1.274027,2,0,-1,0],[0.658314,2,0,0,0],[0.213618,0,0,2,0],
    [-0.185116,0,1,0,0],[-0.114332,0,0,0,2],[0.058793,2,0,-2,0],[0.057066,2,-1,-1,0],
    [0.053322,2,0,1,0],[0.045758,2,-1,0,0],[-0.040923,0,1,-1,0],[-0.034720,1,0,0,0],
    [-0.030383,0,1,1,0],[0.015327,2,0,0,-2],[-0.012528,0,0,1,2],[0.010980,0,0,1,-2],
    [0.010675,4,0,-1,0],[0.010034,0,0,3,0],[0.008548,4,0,-2,0],[-0.007888,2,1,-1,0],
    [-0.006766,2,1,0,0],[-0.005163,1,0,-1,0]];

  function moonTropical(d) {
    const T = d / 36525;
    const L = 218.3164477 + 481267.88123421 * T;
    const D = 297.8501921 + 445267.1114034 * T;
    const M = 357.5291092 + 35999.0502909 * T;
    const P = 134.9633964 + 477198.8675055 * T;
    const F = 93.2720950 + 483202.0175233 * T;
    return norm(MOON_TERMS.reduce((s, [a, d1, m, p, f]) => s + a * sin(d1 * D + m * M + p * P + f * F), L));
  }

  function drik(ms) {
    const d = daysFrom2000(ms);
    const ayanamsa = 23.853 + 1.3969 * d / 36525;
    return { sun: norm(sunTropical(d) - ayanamsa), moon: norm(moonTropical(d) - ayanamsa) };
  }

  const METHODS = { surya, drik };

  /* ---------- Sunrise and sunset for a city ---------- */
  function sunTimes(dayStartUtc, city) {
    const noon = dayStartUtc + DAY / 2 - city.lon * 240000;
    const d = daysFrom2000(noon);
    const L = sunTropical(d);
    const tilt = 23.439 - 0.0000004 * d;
    const dec = Math.asin(sin(tilt) * sin(L)) / RAD;
    const ra = Math.atan2(cos(tilt) * sin(L), cos(L)) / RAD;
    const equationOfTime = ((norm(280.459 + 0.98564736 * d - ra) + 180) % 360) - 180;
    const half = Math.acos((sin(-0.833) - sin(city.lat) * sin(dec)) / (cos(city.lat) * cos(dec))) / RAD;
    const middle = noon - equationOfTime * 240000;
    return { rise: middle - half * 240000, set: middle + half * 240000 };
  }

  /* ---------- Tithi, Nakshatram, Yogam, Karanam ---------- */
  const LIMBS = {
    tithi:     { count: 30, size: 12,     angle: p => norm(p.moon - p.sun) },
    nakshatra: { count: 27, size: 40 / 3, angle: p => p.moon },
    yoga:      { count: 27, size: 40 / 3, angle: p => norm(p.moon + p.sun) },
    karana:    { count: 60, size: 6,      angle: p => norm(p.moon - p.sun) },
    moonSign:  { count: 12, size: 30,     angle: p => p.moon }
  };
  const IST = 19800000;                          // India time is UTC + 5:30

  // First moment after (step > 0) or before (step < 0) "from" where the value changes
  function boundary(valueAt, from, step) {
    const start = valueAt(from);
    let inside = from, outside = from;
    for (let i = 0; i < 60 && valueAt(outside) === start; i++) { inside = outside; outside += step; }
    while (Math.abs(outside - inside) > 20000) {
      const middle = (inside + outside) / 2;
      if (valueAt(middle) === start) inside = middle; else outside = middle;
    }
    return outside;
  }

  // Every value of one limb that touches the time range
  function spans(position, limb, from, to) {
    const valueAt = t => Math.floor(limb.angle(position(t)) / limb.size) % limb.count;
    const list = [];
    let t = from;
    let start = boundary(valueAt, from, -3600000);
    for (let i = 0; i < 6 && t < to; i++) {
      const end = boundary(valueAt, t, 3600000);
      list.push({ index: valueAt(t), start, end });
      start = end;
      t = end + 30000;
    }
    return list;
  }

  /* ---------- Timings that depend on weekday or nakshatram ---------- */
  // Which eighth of the day (0-7), Sunday to Saturday
  const EIGHTHS = { rahu: [7,1,6,4,5,3,2], yamagandam: [4,3,2,1,0,6,5], gulika: [6,5,4,3,2,1,0] };
  // Which fifteenth of the day; a number above 100 means a night part (107 = 7th of night)
  const DURMUHURTHAM = [[14], [9, 12], [4, 107], [8], [6, 12], [4, 9], [1, 2]];
  // Start point out of 60 parts of each nakshatram (checked against the printed book)
  const VARJYAM = [[50],[24],[30],[40],[14],[21],[30],[20],[32],[30],[20],[18],[21],[20],[14],[14],[10],[14],[20,56],[24],[20],[10],[10],[18],[16],[24],[30]];
  const AMRITA = [42,48,54,52,38,35,54,44,56,54,44,42,45,44,38,38,34,38,44,48,44,34,34,42,40,48,54];

  function eighth(rise, set, weekday, name) {
    const part = (set - rise) / 8;
    const start = rise + EIGHTHS[name][weekday] * part;
    return [start, start + part];
  }

  function dayParts(rise, set, weekday) {
    return {
      rahu: [eighth(rise, set, weekday, 'rahu')],
      yamagandam: [eighth(rise, set, weekday, 'yamagandam')],
      gulika: [eighth(rise, set, weekday, 'gulika')]
    };
  }

  function weekdayOf(isoDate) {
    return new Date(isoDate + 'T00:00:00Z').getUTCDay();
  }

  function calculate(isoDate, city, method) {
    const position = METHODS[method] || METHODS.surya;
    const dayStartUtc = Date.parse(isoDate + 'T00:00:00Z');
    const { rise, set } = sunTimes(dayStartUtc, city);
    const nextRise = sunTimes(dayStartUtc + DAY, city).rise;
    const weekday = weekdayOf(isoDate);
    const result = { date: isoDate, weekday, rise, set, nextRise };
    Object.keys(LIMBS).forEach(name => {
      result[name] = spans(position, LIMBS[name], rise, nextRise);
    });
    Object.assign(result, dayParts(rise, set, weekday));

    result.varjyam = [];
    result.amrita = [];
    result.nakshatra.forEach(star => {
      const length = star.end - star.start;
      const add = (list, point) => {
        const start = star.start + point / 60 * length;
        if (start >= rise && start < nextRise) list.push([start, start + 4 / 60 * length]);
      };
      VARJYAM[star.index].forEach(point => add(result.varjyam, point));
      add(result.amrita, AMRITA[star.index]);
    });

    const dayPart = (set - rise) / 15;
    const nightPart = (nextRise - set) / 15;
    result.durmuhurtham = DURMUHURTHAM[weekday].map(n => {
      const night = n > 100;
      const length = night ? nightPart : dayPart;
      const start = (night ? set : rise) + ((night ? n - 100 : n) - 1) * length;
      return [start, start + length];
    });
    result.abhijit = [[rise + 7 * dayPart, rise + 8 * dayPart]];
    result.brahma = [[rise - 96 * 60000, rise - 48 * 60000]];

    // Sankranti: the Sun moves into a new sign during this India date
    const signAt = t => Math.floor(position(t).sun / 30);
    const midnight = dayStartUtc - IST;
    result.sankranti = signAt(midnight) === signAt(midnight + DAY) ? null : signAt(midnight + DAY);
    return result;
  }

  /* ---------- Book values first, calculation otherwise ---------- */
  const REFERENCE = { lat: 16.506, lon: 80.648 };   // Vijayawada, used only to check book entries
  const gap = (a, b) => Math.abs(a - b);

  function clockToMs(isoDate, text, notBefore) {
    const match = /^(\d{1,2}):(\d{2})$/.exec(String(text).trim());
    if (!match) throw new Error('Bad time: ' + text);
    let ms = Date.parse(isoDate + 'T00:00:00Z') - IST + (match[1] * 60 + +match[2]) * 60000;
    while (ms < notBefore) ms += DAY;
    return ms;
  }

  function bookInterval(isoDate, text, rise) {
    const [from, to] = String(text).split('-');
    const start = clockToMs(isoDate, from, rise);
    return [start, clockToMs(isoDate, to, start)];
  }

  // Telugu name in the book -> position number (the one nearest to the calculation)
  function indexOfName(name, names, near) {
    let best = null;
    names.forEach((n, i) => {
      if (n !== name) return;
      const away = k => Math.min(gap(k, near), names.length - gap(k, near));
      if (best === null || away(i) < away(best)) best = i;
    });
    return best;
  }

  function bookLimb(isoDate, entry, rise, names, near) {
    const [name, time] = entry;
    const index = indexOfName(name, names, near);
    const end = time ? clockToMs(isoDate, time, rise) : null;
    const list = [{ index, raw: index === null ? name : undefined, end, allDay: !time }];
    if (time && index !== null) list.push({ index: (index + 1) % names.length, end: null });
    return list;
  }

  // Does a book ending time agree with the traditional calculation?
  function agrees(isoDate, limbName, item) {
    if (item.index === null) return false;
    const midnight = Date.parse(isoDate + 'T00:00:00Z') - IST;
    const found = spans(surya, LIMBS[limbName], midnight, midnight + 36 * 3600000)
      .find(span => span.index === item.index);
    return Boolean(found) && (item.end === null || gap(found.end, item.end) < 40 * 60000);
  }

  function forDate(isoDate, city, method, book, names) {
    const calc = calculate(isoDate, city, method);
    const out = { date: isoDate, weekday: calc.weekday, nextRise: calc.nextRise, calc, warnings: [] };
    const put = (key, value, src) => { out[key] = { value, src }; };

    put('sunrise', calc.rise, 'calc');
    put('sunset', calc.set, 'calc');
    ['tithi', 'nakshatra', 'yoga', 'karana'].forEach(key => put(key, calc[key], 'calc'));
    ['rahu', 'yamagandam', 'gulika', 'varjyam', 'durmuhurtham', 'amrita', 'abhijit', 'brahma']
      .forEach(key => put(key, calc[key], 'calc'));

    const entry = book && book[isoDate];
    if (entry) {
      // Sunrise and sunset first: the other timings depend on them
      let rise = calc.rise, set = calc.set;
      const safely = (key, work) => { try { work(); } catch (e) { out.warnings.push(key); } };
      safely('sunrise', () => {
        if (!entry.sunrise) return;
        rise = clockToMs(isoDate, entry.sunrise, 0);
        put('sunrise', rise, 'book');
        if (gap(rise, sunTimes(Date.parse(isoDate + 'T00:00:00Z'), REFERENCE).rise) > 25 * 60000) out.warnings.push('sunrise');
      });
      safely('sunset', () => {
        if (!entry.sunset) return;
        set = clockToMs(isoDate, entry.sunset, rise);
        put('sunset', set, 'book');
      });

      // Recalculate day-based timings from the sunrise that is shown
      Object.entries(dayParts(rise, set, calc.weekday)).forEach(([key, value]) => put(key, value, 'calc'));
      const part = (set - rise) / 15;
      put('abhijit', [[rise + 7 * part, rise + 8 * part]], 'calc');
      put('brahma', [[rise - 96 * 60000, rise - 48 * 60000]], 'calc');
      const nightPart = (calc.nextRise - set) / 15;
      put('durmuhurtham', DURMUHURTHAM[calc.weekday].map(n => {
        const night = n > 100, length = night ? nightPart : part;
        const start = (night ? set : rise) + ((night ? n - 100 : n) - 1) * length;
        return [start, start + length];
      }), 'calc');

      ['tithi', 'nakshatra', 'yoga', 'karana'].forEach(key => safely(key, () => {
        if (!entry[key]) return;
        const near = calc[key][0].index;
        const list = bookLimb(isoDate, entry[key], rise, names[key], near);
        put(key, list, 'book');
        if (!agrees(isoDate, key, list[0])) out.warnings.push(key);
      }));

      ['varjyam', 'durmuhurtham', 'amrita'].forEach(key => safely(key, () => {
        if (entry[key]) put(key, entry[key].map(t => bookInterval(isoDate, t, rise)), 'book');
      }));
    }

    const sources = Object.keys(out).filter(k => out[k] && out[k].src).map(k => out[k].src);
    out.source = !sources.includes('book') ? 'calc' : sources.includes('calc') ? 'mixed' : 'book';
    return out;
  }

  root.Panchangam = { forDate, calculate, spans, LIMBS, positions: METHODS };
})(typeof window === 'undefined' ? globalThis : window);
