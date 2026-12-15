/* book.js : values typed from the printed book. DATA ONLY.
   Book: Butte Veerabhadra Daivajna Gantala Panchangam 2026-27.

   ADDING A NEW DATE
   1. Copy one whole date block, from '2026-..-..': {  to  },
   2. Change the date (year-month-day) and the values. Save. Nothing else to change.

   TIMES are 24-hour "HH:MM". Afternoon 3:06 is written 15:06.
   A time EARLIER than sunrise means early next morning (example: '02:32').
   varjyam, durmuhurtham, amrita are lists of "start-end". Write [] if there is none.

   REQUIRED: tithi, nakshatra, sunrise, sunset
     tithi / nakshatra = ['Telugu name', 'ending time']   (null = the whole day)
   OPTIONAL: varjyam, durmuhurtham, amrita, yoga, karana
     yoga / karana are written the same way as tithi.
   A field you leave out is calculated by the app and marked as calculated.

   EXAMPLE
   '2027-01-01': {
     tithi: ['నవమి', '12:40'], nakshatra: ['చిత్త', '17:05'],
     sunrise: '06:36', sunset: '17:46',
     varjyam: ['23:10-00:52'], durmuhurtham: ['08:50-09:35'], amrita: []
   },
*/
window.BOOK_DATA = {
  '2026-12-14': {
    tithi: ['పంచమి', '15:06'], nakshatra: ['శ్రవణం', '06:25'],
    sunrise: '06:23', sunset: '17:22',
    varjyam: ['10:44-12:28'], durmuhurtham: ['12:16-13:00', '14:29-15:13'], amrita: ['21:03-22:47']
  },
  '2026-12-15': {
    tithi: ['షష్ఠి', '16:28'], nakshatra: ['ధనిష్ఠ', '08:22'],
    sunrise: '06:24', sunset: '17:23',
    varjyam: ['16:02-17:41'], durmuhurtham: ['08:28-09:20', '22:34-23:25'], amrita: ['02:11-03:53']
  },
  '2026-12-16': {
    tithi: ['సప్తమి', '17:19'], nakshatra: ['శతభిషం', '09:54'],
    sunrise: '06:25', sunset: '17:23',
    varjyam: ['16:36-18:11'], durmuhurtham: ['11:34-12:18'], amrita: ['02:32-04:12']
  },
};

/* ---------------------------------------------------------------------------
   NOT USED BY THE APP: please check these dates again in the printed book.
   The earlier entries for 17 to 31 December could not be right (for example,
   one tithi lasted 30 hours, and sunset jumped 15 minutes in one day).
   The old text is kept below only so that nothing is lost.

'2026-12-17': {
  tithi: ['అష్టమి రా.11:25 వరకు, తర్వాత నవమి', 'Ashtami until 11:25 pm, then Navami'],
  star: ['పూర్వాభాద్ర సా.3:30 వరకు, తర్వాత ఉత్తరాభాద్ర', 'Purva Bhadrapada until 3:30 pm, then Uttara Bhadrapada'],
  rise: '06:29', set: '17:38',
  varjyam: '1:22 – 3:01 am (18th)',
  dur: '10:12 – 10:57 am, 2:40 – 3:24 pm',
  amrita: '7:01 – 8:43 am'
},

'2026-12-18': {
  tithi: ['నవమి రా.11:14 వరకు, తర్వాత దశమి', 'Navami until 11:14 pm, then Dashami'],
  star: ['ఉత్తరాభాద్ర సా.4:10 వరకు, తర్వాత రేవతి', 'Uttara Bhadrapada until 4:10 pm, then Revati'],
  rise: '06:30', set: '17:38',
  varjyam: '4:04 – 5:39 am (19th)',
  dur: '8:43 – 9:28 am, 12:26 – 1:11 pm',
  amrita: '11:14 am – 12:52 pm'
},

'2026-12-19': {
  tithi: ['దశమి రా.10:09 వరకు, తర్వాత ఏకాదశి', 'Dashami until 10:09 pm, then Ekadashi'],
  star: ['రేవతి సా.3:58 వరకు, తర్వాత అశ్విని', 'Revati until 3:58 pm, then Ashwini'],
  rise: '06:30', set: '17:39',
  varjyam: 'లేదు', 
  dur: '6:30 – 7:15 am, 7:15 – 7:59 am',
  amrita: '1:35 – 3:10 pm'
},

'2026-12-20': {
  tithi: ['ఏకాదశి రా.8:14 వరకు, తర్వాత ద్వాదశి', 'Ekadashi until 8:14 pm, then Dwadashi'],
  star: ['అశ్విని సా.2:55 వరకు, తర్వాత భరణి', 'Ashwini until 2:55 pm, then Bharani'],
  rise: '06:31', set: '17:39',
  varjyam: '11:06 am – 12:37 pm, 11:48 pm – 1:17 am',
  dur: '4:10 – 4:55 pm',
  amrita: '8:02 – 9:34 am'
},

'2026-12-21': {
  tithi: ['ద్వాదశి సా.5:36 వరకు, తర్వాత త్రయోదశి', 'Dwadashi until 5:36 pm, then Trayodashi'],
  star: ['భరణి మ.1:08 వరకు, తర్వాత కృత్తిక', 'Bharani until 1:08 pm, then Krittika'],
  rise: '06:31', set: '17:40',
  varjyam: '11:57 pm – 1:23 am (22nd)',
  dur: '12:28 – 1:12 pm, 2:42 – 3:26 pm',
  amrita: '8:42 – 10:11 am'
},

'2026-12-22': {
  tithi: ['త్రయోదశి మ.2:23 వరకు, తర్వాత చతుర్దశి', 'Trayodashi until 2:23 pm, then Chaturdashi'],
  star: ['కృత్తిక ఉ.10:45 వరకు, తర్వాత రోహిణి', 'Krittika until 10:45 am, then Rohini'],
  rise: '06:32', set: '17:40',
  varjyam: '12:52 – 2:17 am (23rd)',
  dur: '8:45 – 9:30 am, 10:49 – 11:41 pm',
  amrita: '8:35 – 10:02 am, 5:07 – 6:31 am'
},

'2026-12-23': {
  tithi: ['చతుర్దశి ఉ.10:47 వరకు, తర్వాత పౌర్ణమి', 'Chaturdashi until 10:47 am, then Purnima'],
  star: ['రోహిణి ఉ.7:56 వరకు, తర్వాత మృగశిర', 'Rohini until 7:56 am, then Mrigashira'],
  rise: '06:32', set: '17:41',
  varjyam: '12:49 – 2:13 pm',
  dur: '11:44 am – 12:29 pm',
  amrita: '9:12 – 10:36 pm'
},

'2026-12-24': {
  tithi: ['పౌర్ణమి ఉ.6:57 వరకు, తర్వాత పాడ్యమి', 'Purnima until 6:57 am, then Padyami'],
  star: ['మృగశిర రా.1:47 వరకు, తర్వాత ఆర్ద్ర', 'Mrigashira until 1:47 am, then Ardra'],
  rise: '06:33', set: '17:41',
  varjyam: '12:12 – 1:35 pm',
  dur: '10:16 – 11:00 am, 2:43 – 3:28 pm',
  amrita: '5:04 – 6:28 pm'
},

'2026-12-25': {
  tithi: ['విదియ రా.11:25 వరకు, తర్వాత తదియ', 'Dwitiya until 11:25 pm, then Tritiya'],
  star: ['పునర్వసు రా.10:50 వరకు, తర్వాత పుష్యమి', 'Punarvasu until 10:50 pm, then Pushya'],
  rise: '06:33', set: '17:42',
  varjyam: '12:18 – 1:42 pm, 5:57 – 7:23 am',
  dur: '8:47 – 9:31 am, 12:30 – 1:14 pm',
  amrita: '8:43 – 10:07 pm'
},

'2026-12-26': {
  tithi: ['తదియ రా.8:04 వరకు, తర్వాత చవితి', 'Tritiya until 8:04 pm, then Chaturthi'],
  star: ['పుష్యమి రా.8:12 వరకు, తర్వాత ఆశ్లేష', 'Pushya until 8:12 pm, then Ashlesha'],
  rise: '06:33', set: '17:42',
  varjyam: 'లేదు',
  dur: '6:33 – 7:18 am, 7:18 – 8:03 am',
  amrita: '2:30 – 3:56 pm'
},

'2026-12-27': {
  tithi: ['చవితి సా.5:12 వరకు, తర్వాత పంచమి', 'Chaturthi until 5:12 pm, then Panchami'],
  star: ['ఆశ్లేష సా.6:04 వరకు, తర్వాత మఖ', 'Ashlesha until 6:04 pm, then Magha'],
  rise: '06:34', set: '17:43',
  varjyam: '7:52 – 9:19 am, 5:18 – 6:48 am',
  dur: '4:14 – 4:58 pm',
  amrita: '4:37 – 6:04 pm'
},

'2026-12-28': {
  tithi: ['పంచమి మ.2:57 వరకు, తర్వాత షష్ఠి', 'Panchami until 2:57 pm, then Shashthi'],
  star: ['మఖ సా.4:32 వరకు, తర్వాత పుబ్బ', 'Magha until 4:32 pm, then Purva Phalguni'],
  rise: '06:34', set: '17:44',
  varjyam: '12:16 – 1:49 am (29th)',
  dur: '12:31 – 1:16 pm, 2:45 – 3:30 pm',
  amrita: '2:18 – 3:48 pm'
},

'2026-12-29': {
  tithi: ['షష్ఠి మ.1:24 వరకు, తర్వాత సప్తమి', 'Shashthi until 1:24 pm, then Saptami'],
  star: ['పుబ్బ సా.3:43 వరకు, తర్వాత ఉత్తర', 'Purva Phalguni until 3:43 pm, then Uttara Phalguni'],
  rise: '06:35', set: '17:44',
  varjyam: '10:53 pm – 12:28 am (30th)',
  dur: '8:49 – 9:33 am, 10:53 – 11:44 pm',
  amrita: '9:32 – 11:05 am'
},

'2026-12-30': {
  tithi: ['సప్తమి మ.12:36 వరకు, తర్వాత అష్టమి', 'Saptami until 12:36 pm, then Ashtami'],
  star: ['ఉత్తర సా.3:36 వరకు, తర్వాత హస్త', 'Uttara Phalguni until 3:36 pm, then Hasta'],
  rise: '06:35', set: '17:45',
  varjyam: '12:13 – 1:52 am (31st)',
  dur: '11:48 am – 12:32 pm',
  amrita: '8:26 – 10:02 am'
},

'2026-12-31': {
  tithi: ['అష్టమి మ.12:32 వరకు, తర్వాత నవమి', 'Ashtami until 12:32 pm, then Navami'],
  star: ['హస్త సా.4:13 వరకు, తర్వాత చిత్త', 'Hasta until 4:13 pm, then Chitra'],
  rise: '06:36', set: '17:45',
  varjyam: '12:38 – 2:19 am (1st Jan)',
  dur: '10:19 – 11:03 am, 2:47 – 3:31 pm',
  amrita: '10:04 – 11:42 am'
},
--------------------------------------------------------------------------- */
