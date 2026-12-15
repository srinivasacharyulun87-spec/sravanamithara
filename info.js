/* info.js : names and traditional information. DATA ONLY.
   Each entry is ['English', 'Telugu'] unless written with field names.
   Change a spelling here and it changes everywhere in the app. */
window.INFO = (() => {
  const pairs = (en, te) => { const t = te.split(','); return en.split(',').map((name, i) => [name, t[i]]); };

  const lords = {
    sun: ['Sun', 'సూర్యుడు'], moon: ['Moon', 'చంద్రుడు'], mars: ['Mars', 'కుజుడు'], mercury: ['Mercury', 'బుధుడు'],
    jupiter: ['Jupiter', 'గురుడు'], venus: ['Venus', 'శుక్రుడు'], saturn: ['Saturn', 'శని'],
    rahu: ['Rahu', 'రాహువు'], ketu: ['Ketu', 'కేతువు']
  };
  const elements = { fire: ['Fire', 'అగ్ని'], earth: ['Earth', 'భూమి'], air: ['Air', 'వాయువు'], water: ['Water', 'జలం'] };

  // id, English, Telugu, symbol, lord, element
  const rasis = [
    ['mesha', 'Mesha', 'మేషం', '♈', 'mars', 'fire'],
    ['vrishabha', 'Vrishabha', 'వృషభం', '♉', 'venus', 'earth'],
    ['mithuna', 'Mithuna', 'మిథునం', '♊', 'mercury', 'air'],
    ['karkataka', 'Karkataka', 'కర్కాటకం', '♋', 'moon', 'water'],
    ['simha', 'Simha', 'సింహం', '♌', 'sun', 'fire'],
    ['kanya', 'Kanya', 'కన్య', '♍', 'mercury', 'earth'],
    ['tula', 'Tula', 'తుల', '♎', 'venus', 'air'],
    ['vrischika', 'Vrischika', 'వృశ్చికం', '♏', 'mars', 'water'],
    ['dhanu', 'Dhanu', 'ధనుస్సు', '♐', 'jupiter', 'fire'],
    ['makara', 'Makara', 'మకరం', '♑', 'saturn', 'earth'],
    ['kumbha', 'Kumbha', 'కుంభం', '♒', 'saturn', 'air'],
    ['meena', 'Meena', 'మీనం', '♓', 'jupiter', 'water']
  ].map(([id, nameEn, nameTe, symbol, lord, element]) => ({ id, nameEn, nameTe, symbol, lord, element }));

  // English, Telugu, symbol (English, Telugu), deity (English, Telugu). Lords repeat in this order:
  const lordOrder = ['ketu', 'venus', 'sun', 'moon', 'mars', 'rahu', 'jupiter', 'saturn', 'mercury'];
  const nakshatras = [
    ['Ashwini', 'అశ్విని', 'Horse head', 'గుర్రం తల', 'Ashwini Kumaras', 'అశ్వినీ దేవతలు'],
    ['Bharani', 'భరణి', 'Yoni', 'యోని', 'Yama', 'యముడు'],
    ['Krittika', 'కృత్తిక', 'Blade or flame', 'కత్తి లేదా జ్వాల', 'Agni', 'అగ్ని'],
    ['Rohini', 'రోహిణి', 'Cart', 'బండి', 'Brahma', 'బ్రహ్మ'],
    ['Mrigashira', 'మృగశిర', 'Deer head', 'జింక తల', 'Soma', 'సోముడు'],
    ['Ardra', 'ఆర్ద్ర', 'Teardrop', 'కన్నీటి బొట్టు', 'Rudra', 'రుద్రుడు'],
    ['Punarvasu', 'పునర్వసు', 'Bow and quiver', 'విల్లు, అంబులపొది', 'Aditi', 'అదితి'],
    ['Pushyami', 'పుష్యమి', 'Lotus', 'పద్మం', 'Brihaspati', 'బృహస్పతి'],
    ['Ashlesha', 'ఆశ్లేష', 'Coiled serpent', 'చుట్టుకున్న సర్పం', 'Nagas', 'సర్పాలు'],
    ['Magha', 'మఖ', 'Throne', 'సింహాసనం', 'Pitrus', 'పితృ దేవతలు'],
    ['Purva Phalguni', 'పుబ్బ', 'Front legs of a cot', 'మంచం ముందు కోళ్లు', 'Bhaga', 'భగుడు'],
    ['Uttara Phalguni', 'ఉత్తర', 'Back legs of a cot', 'మంచం వెనుక కోళ్లు', 'Aryaman', 'అర్యముడు'],
    ['Hasta', 'హస్త', 'Hand', 'హస్తం', 'Savitr', 'సవిత'],
    ['Chitra', 'చిత్త', 'Bright jewel', 'మెరిసే రత్నం', 'Tvashta', 'త్వష్ట'],
    ['Swati', 'స్వాతి', 'Young shoot', 'లేత మొలక', 'Vayu', 'వాయువు'],
    ['Vishakha', 'విశాఖ', 'Arch', 'తోరణం', 'Indra and Agni', 'ఇంద్రాగ్నులు'],
    ['Anuradha', 'అనూరాధ', 'Lotus', 'పద్మం', 'Mitra', 'మిత్రుడు'],
    ['Jyeshtha', 'జ్యేష్ఠ', 'Earring', 'కుండలం', 'Indra', 'ఇంద్రుడు'],
    ['Mula', 'మూల', 'Bunch of roots', 'వేళ్ల గుత్తి', 'Nirriti', 'నిరృతి'],
    ['Purvashadha', 'పూర్వాషాఢ', 'Fan', 'విసనకర్ర', 'Apas (Waters)', 'ఆపః (జలాలు)'],
    ['Uttarashadha', 'ఉత్తరాషాఢ', 'Elephant tusk', 'ఏనుగు దంతం', 'Vishvedevas', 'విశ్వేదేవతలు'],
    ['Shravana', 'శ్రవణం', 'Ear', 'చెవి', 'Vishnu', 'విష్ణువు'],
    ['Dhanishta', 'ధనిష్ఠ', 'Drum', 'మద్దెల', 'Vasus', 'అష్ట వసువులు'],
    ['Shatabhisha', 'శతభిషం', 'Circle', 'వృత్తం', 'Varuna', 'వరుణుడు'],
    ['Purvabhadra', 'పూర్వాభాద్ర', 'Sword', 'ఖడ్గం', 'Aja Ekapada', 'అజైకపాదుడు'],
    ['Uttarabhadra', 'ఉత్తరాభాద్ర', 'Twins', 'కవలలు', 'Ahir Budhnya', 'అహిర్బుధ్న్యుడు'],
    ['Revati', 'రేవతి', 'Fish', 'చేప', 'Pushan', 'పూషుడు']
  ].map((n, i) => ({ nameEn: n[0], nameTe: n[1], symbol: [n[2], n[3]], deity: [n[4], n[5]], lord: lordOrder[i % 9] }));

  return {
    lords, elements, rasis, nakshatras,
    tithis: pairs('Pratipada,Dwitiya,Tritiya,Chaturthi,Panchami,Shashthi,Saptami,Ashtami,Navami,Dashami,Ekadashi,Dwadashi,Trayodashi,Chaturdashi',
      'పాడ్యమి,విదియ,తదియ,చవితి,పంచమి,షష్ఠి,సప్తమి,అష్టమి,నవమి,దశమి,ఏకాదశి,ద్వాదశి,త్రయోదశి,చతుర్దశి'),
    purnima: ['Purnima', 'పౌర్ణమి'], amavasya: ['Amavasya', 'అమావాస్య'],
    paksha: [['Shukla', 'శుక్ల'], ['Krishna', 'బహుళ']],
    yogas: pairs('Vishkambha,Priti,Ayushman,Saubhagya,Shobhana,Atiganda,Sukarma,Dhriti,Shula,Ganda,Vriddhi,Dhruva,Vyaghata,Harshana,Vajra,Siddhi,Vyatipata,Variyan,Parigha,Shiva,Siddha,Sadhya,Shubha,Shukla,Brahma,Indra,Vaidhriti',
      'విష్కంభం,ప్రీతి,ఆయుష్మాన్,సౌభాగ్యం,శోభనం,అతిగండం,సుకర్మ,ధృతి,శూలం,గండం,వృద్ధి,ధ్రువం,వ్యాఘాతం,హర్షణం,వజ్రం,సిద్ధి,వ్యతీపాతం,వరీయాన్,పరిఘం,శివం,సిద్ధం,సాధ్యం,శుభం,శుక్లం,బ్రహ్మం,ఐంద్రం,వైధృతి'),
    karanas: pairs('Bava,Balava,Kaulava,Taitila,Garaja,Vanija,Vishti', 'బవ,బాలవ,కౌలవ,తైతుల,గరజి,వణిజ,భద్ర'),
    // Fixed karanas by position 0-59
    fixedKaranas: { 0: ['Kimstughna', 'కింస్తుఘ్నం'], 57: ['Shakuni', 'శకుని'], 58: ['Chatushpada', 'చతుష్పాత్'], 59: ['Naga', 'నాగవం'] }
  };
})();
