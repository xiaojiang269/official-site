/* ============================================================
   SkyDeck EFB — flight data package
   Airlines · airports · METAR · cabin PA scripts · checklists
   ATC phraseology · first officer call-outs · pax names
   ============================================================ */
window.DATA = (function () {

  /* ---------------- Airlines ---------------- */
  const airlines = [
    { code: 'NH', icao: 'ANA', name: 'All Nippon Airways', short: 'ANA', call: 'All Nippon', flight: '888', langs: ['ja', 'en'], base: 'RJTT', color: '#0b2f6b', hub: 'Tokyo Haneda' },
    { code: 'JL', icao: 'JAL', name: 'Japan Airlines', short: 'JAL', call: 'Japan Air', flight: '31', langs: ['ja', 'en'], base: 'RJTT', color: '#b3121a', hub: 'Tokyo Haneda' },
    { code: 'MU', icao: 'CES', name: 'China Eastern', short: 'CES', call: 'China Eastern', flight: '501', langs: ['zh', 'en'], base: 'ZSPD', color: '#1b3d7a', hub: 'Shanghai Pudong' },
    { code: 'CA', icao: 'CCA', name: 'Air China', short: 'CCA', call: 'Air China', flight: '981', langs: ['zh', 'en'], base: 'ZBAA', color: '#8f1717', hub: 'Beijing Capital' },
    { code: 'CZ', icao: 'CSN', name: 'China Southern', short: 'CSN', call: 'China Southern', flight: '327', langs: ['zh', 'en'], base: 'ZGGG', color: '#1a4f8a', hub: 'Guangzhou' },
    { code: 'HU', icao: 'CHH', name: 'Hainan Airlines', short: 'CHH', call: 'Hainan', flight: '7925', langs: ['zh', 'en'], base: 'ZHHH', color: '#8a1c1c', hub: 'Haikou' },
    { code: 'ZH', icao: 'CSZ', name: 'Shenzhen Airlines', short: 'CSZ', call: 'Shenzhen Air', flight: '6231', langs: ['zh', 'en'], base: 'ZGSZ', color: '#a5261d', hub: 'Shenzhen' },
    { code: '3U', icao: 'CSC', name: 'Sichuan Airlines', short: 'CSC', call: 'Sichuan', flight: '8881', langs: ['zh', 'en'], base: 'ZUUU', color: '#8a2020', hub: 'Chengdu' },
    { code: 'MF', icao: 'CXA', name: 'Xiamen Airlines', short: 'CXA', call: 'Xiamen Air', flight: '8511', langs: ['zh', 'en'], base: 'ZSAM', color: '#1f5f9c', hub: 'Xiamen' },
    { code: 'CX', icao: 'CPA', name: 'Cathay Pacific', short: 'CPA', call: 'Cathay', flight: '255', langs: ['en', 'zh'], base: 'VHHH', color: '#0a5b52', hub: 'Hong Kong' },
    { code: 'SQ', icao: 'SIA', name: 'Singapore Airlines', short: 'SIA', call: 'Singapore', flight: '830', langs: ['en', 'zh'], base: 'WSSS', color: '#1a3c6e', hub: 'Singapore Changi' },
    { code: 'EK', icao: 'UAE', name: 'Emirates', short: 'UAE', call: 'Emirates', flight: '384', langs: ['en', 'zh'], base: 'OMDB', color: '#8d1c1c', hub: 'Dubai' },
    { code: 'QR', icao: 'QTR', name: 'Qatar Airways', short: 'QTR', call: 'Qatari', flight: '830', langs: ['en', 'zh'], base: 'OTHH', color: '#5b1a3d', hub: 'Doha' },
    { code: 'LH', icao: 'DLH', name: 'Lufthansa', short: 'DLH', call: 'Lufthansa', flight: '720', langs: ['de', 'en'], base: 'EDDF', color: '#1c2f5a', hub: 'Frankfurt' },
    { code: 'BA', icao: 'BAW', name: 'British Airways', short: 'BAW', call: 'Speedbird', flight: '39', langs: ['en'], base: 'EGLL', color: '#1a2a5c', hub: 'London Heathrow' },
    { code: 'AF', icao: 'AFR', name: 'Air France', short: 'AFR', call: 'Airfrans', flight: '116', langs: ['fr', 'en'], base: 'LFPG', color: '#1b2a63', hub: 'Paris CDG' },
    { code: 'KL', icao: 'KLM', name: 'KLM', short: 'KLM', call: 'KLM', flight: '895', langs: ['nl', 'en'], base: 'EHAM', color: '#0b5fa5', hub: 'Amsterdam' },
    { code: 'TK', icao: 'THY', name: 'Turkish Airlines', short: 'THY', call: 'Turkish', flight: '198', langs: ['en'], base: 'LTFM', color: '#8c1d1d', hub: 'Istanbul' },
    { code: 'UA', icao: 'UAL', name: 'United Airlines', short: 'UAL', call: 'United', flight: '858', langs: ['en'], base: 'KSFO', color: '#1a2a6b', hub: 'San Francisco' },
    { code: 'DL', icao: 'DAL', name: 'Delta Air Lines', short: 'DAL', call: 'Delta', flight: '155', langs: ['en'], base: 'KATL', color: '#8a1b25', hub: 'Atlanta' },
    { code: 'AA', icao: 'AAL', name: 'American Airlines', short: 'AAL', call: 'American', flight: '127', langs: ['en'], base: 'KDFW', color: '#5c6169', hub: 'Dallas' },
    { code: 'AC', icao: 'ACA', name: 'Air Canada', short: 'ACA', call: 'Air Canada', flight: '27', langs: ['en', 'fr'], base: 'CYVR', color: '#8a1b23', hub: 'Vancouver' },
    { code: 'QF', icao: 'QFA', name: 'Qantas', short: 'QFA', call: 'Qantas', flight: '1', langs: ['en'], base: 'YSSY', color: '#8a1a1a', hub: 'Sydney' },
    { code: 'NZ', icao: 'ANZ', name: 'Air New Zealand', short: 'ANZ', call: 'New Zealand', flight: '7', langs: ['en'], base: 'AKL', color: '#20242a', hub: 'Auckland' },
    { code: 'KE', icao: 'KAL', name: 'Korean Air', short: 'KAL', call: 'Korean Air', flight: '901', langs: ['en', 'zh'], base: 'ICN', color: '#1c4f8c', hub: 'Seoul Incheon' },
    { code: 'OZ', icao: 'AAR', name: 'Asiana Airlines', short: 'AAR', call: 'Asiana', flight: '201', langs: ['en', 'zh'], base: 'ICN', color: '#8a1f2a', hub: 'Seoul Incheon' },
    { code: 'TG', icao: 'THA', name: 'Thai Airways', short: 'THA', call: 'Thai', flight: '660', langs: ['en'], base: 'BKK', color: '#4b1e57', hub: 'Bangkok' },
    { code: 'MH', icao: 'MAS', name: 'Malaysia Airlines', short: 'MAS', call: 'Malaysian', flight: '88', langs: ['en'], base: 'WMKK', color: '#1a3a6b', hub: 'Kuala Lumpur' },
    { code: 'CI', icao: 'CAL', name: 'China Airlines', short: 'CAL', call: 'Dynasty', flight: '5', langs: ['zh', 'en'], base: 'TPE', color: '#3d2a6b', hub: 'Taipei' },
    { code: 'BR', icao: 'EVA', name: 'EVA Air', short: 'EVA', call: 'Eva', flight: '32', langs: ['zh', 'en'], base: 'TPE', color: '#1d5c3a', hub: 'Taipei' },
    { code: 'SU', icao: 'AFL', name: 'Aeroflot', short: 'AFL', call: 'Aeroflot', flight: '236', langs: ['en'], base: 'SVO', color: '#1d3f7a', hub: 'Moscow' },
    { code: 'ET', icao: 'ETH', name: 'Ethiopian Airlines', short: 'ETH', call: 'Ethiopian', flight: '920', langs: ['en'], base: 'ADD', color: '#1f6b3a', hub: 'Addis Ababa' }
  ];

  const allAirlines = airlines.concat((window.WORLD_AIRLINES || []).filter(a => !airlines.some(x => x.code === a.code)));

  const langMeta = {
    en: { label: 'English', tag: 'en-US', voice: ['en-US', 'en-GB'] },
    zh: { label: 'Chinese', tag: 'zh-CN', voice: ['zh-CN', 'zh-TW'] },
    ja: { label: 'Japanese', tag: 'ja-JP', voice: ['ja-JP'] },
    de: { label: 'German', tag: 'de-DE', voice: ['de-DE'] },
    fr: { label: 'French', tag: 'fr-FR', voice: ['fr-FR'] },
    nl: { label: 'Dutch', tag: 'nl-NL', voice: ['nl-NL'] }
  };

  /* ---------------- Airports ---------------- */
  const airports = [
    { icao: 'ZBAA', iata: 'PEK', name: 'Beijing Capital Intl', city: 'Beijing', country: 'China', lat: 40.0801, lon: 116.5846, elev: 116, transAlt: 11900, runways: [['36L', 3800, 60], ['36R', 3200, 50], ['01', 3800, 60]], magVar: -6.2, tz: 8 },
    { icao: 'ZSPD', iata: 'PVG', name: 'Shanghai Pudong Intl', city: 'Shanghai', country: 'China', lat: 31.1443, lon: 121.8083, elev: 13, transAlt: 11000, runways: [['35L', 4000, 60], ['34R', 3800, 60], ['16R', 3800, 60]], magVar: -5.4, tz: 8 },
    { icao: 'ZSSS', iata: 'SHA', name: 'Shanghai Hongqiao Intl', city: 'Shanghai', country: 'China', lat: 31.1979, lon: 121.3363, elev: 10, transAlt: 11000, runways: [['36L', 3300, 60], ['18R', 3300, 60]], magVar: -5.4, tz: 8 },
    { icao: 'ZHHH', iata: 'WUH', name: 'Wuhan Tianhe Intl', city: 'Wuhan', country: 'China', lat: 30.7838, lon: 114.2081, elev: 113, transAlt: 11000, runways: [['04R', 3600, 60], ['22L', 3600, 60], ['04L', 3400, 60]], magVar: -4.8, tz: 8 },
    { icao: 'ZSHC', iata: 'HGH', name: 'Hangzhou Xiaoshan Intl', city: 'Hangzhou', country: 'China', lat: 30.2295, lon: 120.4344, elev: 23, transAlt: 11000, runways: [['07', 3400, 60], ['25', 3400, 60]], magVar: -5.2, tz: 8 },
    { icao: 'ZGGG', iata: 'CAN', name: 'Guangzhou Baiyun Intl', city: 'Guangzhou', country: 'China', lat: 23.3924, lon: 113.2988, elev: 50, transAlt: 11000, runways: [['02R', 3800, 60], ['20L', 3800, 60], ['02L', 3600, 60]], magVar: -3.6, tz: 8 },
    { icao: 'ZGSZ', iata: 'SZX', name: 'Shenzhen Baoan Intl', city: 'Shenzhen', country: 'China', lat: 22.6393, lon: 113.8107, elev: 13, transAlt: 11000, runways: [['33', 3400, 60], ['15', 3400, 60]], magVar: -3.3, tz: 8 },
    { icao: 'ZUUU', iata: 'CTU', name: 'Chengdu Shuangliu Intl', city: 'Chengdu', country: 'China', lat: 30.5785, lon: 103.9471, elev: 1625, transAlt: 12000, runways: [['02R', 3600, 60], ['20L', 3600, 60]], magVar: -1.7, tz: 8 },
    { icao: 'RJTT', iata: 'HND', name: 'Tokyo Haneda Intl', city: 'Tokyo', country: 'Japan', lat: 35.5533, lon: 139.7811, elev: 21, transAlt: 14000, runways: [['34R', 3000, 60], ['16L', 3000, 60], ['05', 2500, 60], ['22', 3360, 60]], magVar: -7.9, tz: 9 },
    { icao: 'RJAA', iata: 'NRT', name: 'Tokyo Narita Intl', city: 'Tokyo', country: 'Japan', lat: 35.7720, lon: 140.3929, elev: 141, transAlt: 14000, runways: [['16R', 4000, 60], ['34L', 4000, 60], ['16L', 2500, 60]], magVar: -7.9, tz: 9 },
    { icao: 'VHHH', iata: 'HKG', name: 'Hong Kong Intl', city: 'Hong Kong', country: 'China', lat: 22.3080, lon: 113.9185, elev: 28, transAlt: 11000, runways: [['07L', 3800, 60], ['07R', 3800, 60], ['25L', 3800, 60]], magVar: -2.6, tz: 8 },
    { icao: 'WSSS', iata: 'SIN', name: 'Singapore Changi', city: 'Singapore', country: 'Singapore', lat: 1.3644, lon: 103.9915, elev: 22, transAlt: 11000, runways: [['02L', 4000, 60], ['20R', 4000, 60], ['02C', 4000, 60]], magVar: 0.2, tz: 8 },
    { icao: 'OMDB', iata: 'DXB', name: 'Dubai Intl', city: 'Dubai', country: 'UAE', lat: 25.2528, lon: 55.3644, elev: 62, transAlt: 13000, runways: [['12L', 4000, 60], ['30R', 4000, 60]], magVar: 2.4, tz: 4 },
    { icao: 'EDDF', iata: 'FRA', name: 'Frankfurt Main', city: 'Frankfurt', country: 'Germany', lat: 50.0379, lon: 8.5622, elev: 364, transAlt: 18000, runways: [['25C', 4000, 60], ['07C', 4000, 60], ['18', 4000, 45]], magVar: 1.5, tz: 1 },
    { icao: 'EGLL', iata: 'LHR', name: 'London Heathrow', city: 'London', country: 'United Kingdom', lat: 51.4700, lon: -0.4543, elev: 83, transAlt: 18000, runways: [['27R', 3902, 50], ['09L', 3902, 50]], magVar: 0.3, tz: 0 },
    { icao: 'KJFK', iata: 'JFK', name: 'John F. Kennedy Intl', city: 'New York', country: 'United States', lat: 40.6413, lon: -73.7781, elev: 13, transAlt: 18000, runways: [['04L', 3460, 45], ['22R', 2560, 45], ['13R', 4423, 60]], magVar: -13.1, tz: -5 },
    { icao: 'KLAX', iata: 'LAX', name: 'Los Angeles Intl', city: 'Los Angeles', country: 'United States', lat: 33.9416, lon: -118.4085, elev: 128, transAlt: 18000, runways: [['24R', 3382, 45], ['06L', 2721, 45], ['25L', 3685, 45]], magVar: -12.2, tz: -8 },
    { icao: 'KSFO', iata: 'SFO', name: 'San Francisco Intl', city: 'San Francisco', country: 'United States', lat: 37.6213, lon: -122.3790, elev: 13, transAlt: 18000, runways: [['28R', 3530, 60], ['28L', 3530, 60], ['01R', 2637, 60]], magVar: -13.4, tz: -8 },
    { icao: 'YSSY', iata: 'SYD', name: 'Sydney Kingsford Smith', city: 'Sydney', country: 'Australia', lat: -33.9399, lon: 151.1753, elev: 21, transAlt: 12000, runways: [['16R', 3962, 45], ['34L', 3962, 45]], magVar: 12.5, tz: 10 }
  ];

  const allAirports = airports.concat((window.WORLD_AIRPORTS || []).filter(a => !airports.some(x => x.icao === a.icao)));

  /* ---------------- Phases ---------------- */
  const phases = [
    { id: 'ready', label: 'Preflight', short: 'Preflight', dur: 75, gs: 0, alt: 0, vs: 0, ias: 0, tas: 0, onGround: true },
    { id: 'taxi_out', label: 'Taxi Out', short: 'Taxi Out', dur: 60, gs: 14, alt: 0, vs: 0, ias: 14, tas: 14, onGround: true },
    { id: 'takeoff', label: 'Take-off', short: 'Take-off', dur: 35, gs: 165, alt: 1500, vs: 2400, ias: 158, tas: 170, onGround: false },
    { id: 'climb', label: 'Climb', short: 'Climb', dur: 95, gs: 330, alt: 22000, vs: 1800, ias: 290, tas: 330, onGround: false },
    { id: 'cruise', label: 'Cruise', short: 'Cruise', dur: 200, gs: 487, alt: 35000, vs: 0, ias: 282, tas: 487, onGround: false },
    { id: 'descent', label: 'Descent', short: 'Descent', dur: 110, gs: 300, alt: 12000, vs: -1600, ias: 300, tas: 300, onGround: false },
    { id: 'approach', label: 'Approaches', short: 'Approach', dur: 80, gs: 180, alt: 2400, vs: -600, ias: 180, tas: 185, onGround: false },
    { id: 'landing', label: 'Landing', short: 'Landing', dur: 30, gs: 138, alt: 0, vs: -320, ias: 140, tas: 145, onGround: false },
    { id: 'taxi_in', label: 'Taxi In', short: 'Taxi In', dur: 50, gs: 16, alt: 0, vs: 0, ias: 16, tas: 16, onGround: true },
    { id: 'parked', label: 'Parked', short: 'Parked', dur: 0, gs: 0, alt: 0, vs: 0, ias: 0, tas: 0, onGround: true }
  ];

  /* ---------------- Cabin PA scripts ---------------- */
  /* phase · auto · chime · bgm · source · scripts */
  const announcements = [
    {
      id: 'boarding_starts', file: 'BoardingStarts', name: 'Boarding Starts', phase: 'ready', auto: true, chime: 'dingdong', bgm: true, source: 'tts',
      en: 'Ladies and gentlemen, welcome to {airline}. Boarding for flight {flight} to {destCity} is now beginning at gate {gate}. Passengers seated in rows 1 to 20 may board through door one; passengers in rows 21 to 44 through door two. Please have your boarding pass ready.',
      zh: '女士们、先生们，欢迎乘坐{airline}。飞往{destCity}的{flight}号航班现在开始登机，请由{gate}号登机口（1至20排走一号门，21至44排走二号门）依次登机，并准备好您的登机牌。'
    },
    {
      id: 'welcome_aboard', file: 'BoardingWelcome', name: 'Welcome Aboard', phase: 'ready', auto: true, chime: 'dingdong', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, on behalf of {airline} and the entire crew, welcome aboard flight {flight} bound for {destCity}. Our flying time today will be about {mins} minutes, at a cruising altitude of {alt} feet. The cabin is secured and the doors are closed. We ask you to fasten your seat belt, keep your seat back upright and place your hand baggage in the overhead bin.',
      zh: '女士们、先生们，{airline}全体机组欢迎您乘坐{flight}号航班前往{destCity}。本次飞行时间约{mins}分钟，巡航高度{alt}英尺。客舱已准备完毕，请您系好安全带，调直座椅靠背，并将手提行李放入行李架。'
    },
    {
      id: 'boarding_music', file: 'BoardingMusic', name: 'Boarding Music', phase: 'ready', auto: true, chime: 'none', bgm: true, source: 'record',
      en: 'Boardings music.',
      zh: '登机背景音乐。'
    },
    {
      id: 'boarding_complete', file: 'BoardingComplete', name: 'Boarding Complete', phase: 'ready', auto: true, chime: 'dingdong', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, boarding is now complete. Welcome aboard {airline} flight {flight}. The cabin crew will show you the safety demonstration; please give them your attention, even if you are a frequent flyer.',
      zh: '女士们、先生们，登机完毕。欢迎乘坐{airline}{flight}号航班。乘务员将为您进行安全演示，无论您是否经常乘机，都请留意观看。'
    },
    {
      id: 'departure_delayed', file: 'DepartureDelayed', name: 'Departure Delayed', phase: 'ready', auto: false, chime: 'dong', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, may we have your attention. Our departure is delayed by approximately {delay} minutes due to {reason}. We apologise for the inconvenience and will keep you informed of any further change.',
      zh: '女士们、先生们，请注意，由于{reason}，本次航班预计延误约{delay}分钟。对由此造成的不便我们深表歉意，如有进一步变化将及时通知您。'
    },
    {
      id: 'arm_doors', file: 'ArmDoors', name: 'Arm Doors', phase: 'ready', auto: false, chime: 'none', bgm: false, source: 'tts',
      en: 'Cabin crew, doors for departure.',
      zh: '乘务员，请做好舱门待命。'
    },
    {
      id: 'before_safety', file: 'BeforeSafetyBriefing', name: 'Before Safety Briefing', phase: 'taxi_out', auto: true, chime: 'dong', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we will shortly be showing you the safety demonstration. Please take a moment to locate your nearest exit, which may be behind you.',
      zh: '女士们、先生们，我们即将为您播放安全演示。请留意离您最近的安全出口，出口可能在您的身后。'
    },
    {
      id: 'safety_briefing', file: 'SafetyBriefing', name: 'Safety Briefing', phase: 'taxi_out', auto: true, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, for your safety please note the following. Fasten your seat belt low across your hips. In the event of a decompression, oxygen masks will drop from the panel above you; pull the mask towards you and breathe normally. Your life jacket is under your seat. Count the seats between you and the nearest exit. All electronic devices must be in flight mode. Smoking is not permitted on board.',
      zh: '女士们、先生们，为了您的安全，请注意以下事项。请将安全带系在髋部并系紧。如遇客舱释压，氧气面罩将从头顶上方落下，请拉下面罩正常呼吸。救生衣位于座椅下方，请数一数您与最近出口之间的座位。所有电子设备请调至飞行模式，客舱内禁止吸烟。'
    },
    {
      id: 'travel_prayer', file: 'TravelPrayer', name: 'Travel Prayer', phase: 'taxi_out', auto: false, chime: 'none', bgm: false, source: 'none',
      en: 'Ladies and gentlemen, may we invite you to join us for a moment of quiet reflection for a safe journey.',
      zh: '女士们、先生们，请与我们一同静默片刻，祈愿本次旅途平安顺利。'
    },
    {
      id: 'taxi', file: 'Taxi', name: 'Taxi', phase: 'taxi_out', auto: true, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we are now taxiing. Please remain seated with your seat belt fastened, and keep your mobile phone in flight mode until we are airborne.',
      zh: '女士们、先生们，飞机开始滑行。请您在座位上坐好并系好安全带，手机请保持飞行模式直至起飞。'
    },
    {
      id: 'before_takeoff_check', file: 'BeforeTakeoffDoubleCheck', name: 'Before Take-off Check', phase: 'taxi_out', auto: true, chime: 'ding', bgm: false, source: 'tts',
      en: 'Cabin crew, take-off check. Cabin secured, all doors armed and cross-checked.',
      zh: '乘务员，起飞前检查。客舱已确认，各舱门已待命并交叉检查完毕。'
    },
    {
      id: 'cabin_lights_dimmed', file: 'CabinLightsDimmed', name: 'Cabin Lights Dimmed', phase: 'taxi_out', auto: false, chime: 'none', bgm: false, source: 'none',
      en: 'Cabin lights dimmed for take-off.',
      zh: '客舱灯光已调暗，准备起飞。'
    },
    {
      id: 'takeoff', file: 'Takeoff', name: 'Take-off', phase: 'takeoff', auto: false, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we have taken off from {originCity}. Please keep your seat belt fastened as we climb to our cruising altitude.',
      zh: '女士们、先生们，我们已从{originCity}起飞。飞机正在爬升，请系好安全带。'
    },
    {
      id: 'climb', file: 'Climb', name: 'Climb', phase: 'takeoff', auto: true, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we are now climbing through {currentAlt} feet. We expect to reach our cruising altitude of {alt} feet shortly.',
      zh: '女士们、先生们，飞机目前正在爬升，高度{currentAlt}英尺，稍后即将到达巡航高度{alt}英尺。'
    },
    {
      id: 'seatbelt_off', file: 'SeatBeltSignOff', name: 'Seat Belt Sign Off', phase: 'climb', auto: true, chime: 'ding', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, the seat belt sign has been switched off. You may now move about the cabin, but we recommend keeping your seat belt fastened while seated. The cabin crew will begin the service shortly.',
      zh: '女士们、先生们，安全带指示灯已熄灭。您现在可以在客舱内活动，但建议就座时仍系好安全带。乘务员稍后将开始客舱服务。'
    },
    {
      id: 'turbulence', file: 'Turbulence', name: 'Turbulence', phase: 'climb', auto: true, chime: 'dong', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we are passing through an area of light turbulence. Please fasten your seat belt and return to your seat. We apologise for the discomfort.',
      zh: '女士们、先生们，飞机正在经过轻度颠簸区域。请您系好安全带回到座位，由此带来的不适敬请谅解。'
    },
    {
      id: 'duty_free', file: 'DutyFree', name: 'Duty Free', phase: 'climb', auto: false, chime: 'ding', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, duty free sales will begin shortly. A selection of fragrances, cosmetics, watches and confectionery is available. Please ask a member of the cabin crew for the catalogue.',
      zh: '女士们、先生们，免税品销售即将开始，我们为您准备了香水、化妆品、腕表及糖果点心。如需商品目录，请联系乘务员。'
    },
    {
      id: 'cruise', file: 'Cruise', name: 'Cruise', phase: 'cruise', auto: true, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we are now cruising at {alt} feet. Our flight to {destCity} will take approximately {mins} minutes. For your comfort, the cabin crew will begin the meal service. Please lower your tray table and enjoy the flight.',
      zh: '女士们、先生们，飞机现已巡航，高度{alt}英尺。预计飞抵{destCity}还有约{mins}分钟。乘务员将开始为您提供餐食服务，请放下小桌板，祝您旅途愉快。'
    },
    {
      id: 'meal_service', file: 'MealService', name: 'Meal Service', phase: 'cruise', auto: true, chime: 'dingdong', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we will shortly be serving today\'s meal. Please choose between {meal1} and {meal2}. Special meals have been prepared for passengers who ordered them. Please lower your tray table when the trolley reaches you.',
      zh: '女士们、先生们，我们即将为您提供今日餐食，您可选择{meal1}或{meal2}。预订特殊餐食的旅客，餐食已为您准备。餐车到达时请放下小桌板。'
    },
    {
      id: 'snack_service', file: 'SnackService', name: 'Snack', phase: 'cruise', auto: false, chime: 'ding', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we are now serving a light snack and a drink. Please let the cabin crew know if you would like tea, coffee or a soft drink.',
      zh: '女士们、先生们，现在为您提供小食和饮品。如需茶、咖啡或饮料，请告知乘务员。'
    },
    {
      id: 'light_meal', file: 'LightMeal', name: 'Light Meal', phase: 'cruise', auto: false, chime: 'ding', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, a light meal will be served shortly before our arrival in {destCity}. Please lower your tray table when the cabin crew passes.',
      zh: '女士们、先生们，抵达{destCity}前我们将为您提供一份简餐。乘务员经过时请放下小桌板。'
    },
    {
      id: 'drink_service', file: 'DrinkService', name: 'Drink Service', phase: 'cruise', auto: false, chime: 'ding', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we will now serve beverages. Tea, coffee, juice and mineral water are available. Please keep your cup on the tray table.',
      zh: '女士们、先生们，现在开始提供饮品，有茶、咖啡、果汁和矿泉水。请将杯子放置在小桌板上。'
    },
    {
      id: 'inflight_sales', file: 'InflightSales', name: 'In-flight Sales', phase: 'cruise', auto: false, chime: 'ding', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, our in-flight sales service is now open. Today\'s offers include travel accessories, model aircraft and local specialities. All prices are in US dollars; major credit cards are accepted.',
      zh: '女士们、先生们，机上销售服务现已开始，今日为您准备了旅行用品、飞机模型及地方特产。商品以美元标价，可使用主要信用卡支付。'
    },
    {
      id: 'duty_free_sales', file: 'DutyFreeSales', name: 'Duty Free Sales', phase: 'cruise', auto: false, chime: 'dingdong', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, duty free sales are now available in the aft galley. Cigarettes, perfume and liquor are on display. Please have your boarding pass ready.',
      zh: '女士们、先生们，免税品销售现已在后舱开始，香烟、香水及酒类均有陈列，请准备好您的登机牌。'
    },
    {
      id: 'lavatory', file: 'Lavatory', name: 'Lavatory', phase: 'cruise', auto: false, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, the lavatories are located at the front and rear of the cabin. Please do not smoke in the lavatories; smoke detectors are installed and tampering with them is an offence.',
      zh: '女士们、先生们，洗手间位于客舱前部与后部。洗手间内禁止吸烟，内设烟雾探测器，擅自遮挡属违法行为。'
    },
    {
      id: 'scenic_view', file: 'ScenicView', name: 'Scenic View', phase: 'cruise', auto: false, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, if you are seated on the left side of the aircraft, you can see {view} below us. The cabin lights will be dimmed so that you can enjoy the view.',
      zh: '女士们、先生们，如果您坐在飞机左侧，可以在机下看到{view}。客舱灯光将调暗，方便您欣赏景色。'
    },
    {
      id: 'cabin_report', file: 'CabinReport', name: 'Cabin Report', phase: 'cruise', auto: false, chime: 'none', bgm: false, source: 'none',
      en: 'Cabin report, please.',
      zh: '请报告客舱情况。'
    },
    {
      id: 'descent', file: 'Descent', name: 'Descent', phase: 'descent', auto: true, chime: 'dingdong', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we are now descending towards {destCity}. Please return to your seat, fasten your seat belt and stow your tray table, seat back and hand baggage. The cabin crew will collect any remaining items.',
      zh: '女士们、先生们，飞机已开始下降，即将抵达{destCity}。请您回到座位，系好安全带，收起小桌板、调直座椅靠背并收好手提行李。乘务员将进行客舱检查。'
    },
    {
      id: 'seatbelt_on', file: 'SeatBeltSignOn', name: 'Seat Belt Sign On', phase: 'descent', auto: true, chime: 'dong', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, the seat belt sign is now on. Please fasten your seat belt and keep it fastened until we have parked at the gate.',
      zh: '女士们、先生们，安全带指示灯已亮起。请您系好安全带，并在飞机停靠廊桥前保持系好。'
    },
    {
      id: 'landing_prep', file: 'LandingPrep', name: 'Landing Preparation', phase: 'descent', auto: true, chime: 'ding', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we will be landing in approximately {mins} minutes. Please ensure your seat is upright, your tray table is stowed and all electronic devices are in flight mode. The cabin crew will now prepare the cabin for landing.',
      zh: '女士们、先生们，飞机预计约{mins}分钟后着陆。请调直座椅靠背、收起小桌板，并将电子设备调至飞行模式。乘务员现在进行着陆前准备。'
    },
    {
      id: 'arrival_info', file: 'ArrivalInfo', name: 'Arrival Information', phase: 'descent', auto: true, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we will be arriving at {dest} {destName}. Local time is {localTime}, and the temperature is {temp} degrees. If you are connecting to another flight, please check the information screens in the terminal.',
      zh: '女士们、先生们，我们即将抵达{dest}{destName}。当地时间为{localTime}，地面温度{temp}度。如需转机，请留意航站楼内的航班信息显示屏。'
    },
    {
      id: 'approach', file: 'Approach', name: 'Approach', phase: 'approach', auto: true, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we are on final approach to {dest}. Please fasten your seat belt and remain seated. Cabin crew, prepare for landing.',
      zh: '女士们、先生们，飞机已进入{dest}最后进近。请系好安全带并在座位上坐好，乘务员请做好着陆准备。'
    },
    {
      id: 'landing', file: 'Landing', name: 'Landing', phase: 'landing', auto: true, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we have landed at {dest}. Please remain seated with your seat belt fastened until the aircraft has come to a complete stop and the seat belt sign has been switched off.',
      zh: '女士们、先生们，飞机已降落在{dest}。在飞机完全停稳、安全带指示灯熄灭之前，请留在座位上并系好安全带。'
    },
    {
      id: 'after_landing', file: 'AfterLanding', name: 'After Landing', phase: 'taxi_in', auto: true, chime: 'dingdong', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, welcome to {destCity}. The local time is {localTime}. Please keep your seat belt fastened until we have parked at the gate. Take care when opening the overhead bins, as items may have shifted during the flight.',
      zh: '女士们、先生们，欢迎抵达{destCity}。当地时间为{localTime}。请在飞机停靠廊桥前继续系好安全带。开启行李架时请注意，物品可能在飞行中移位。'
    },
    {
      id: 'taxi_in', file: 'TaxiIn', name: 'Taxi In', phase: 'taxi_in', auto: false, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we are taxiing to our stand. Please remain seated until the aircraft has stopped and the doors are opened.',
      zh: '女士们、先生们，飞机正在滑行至停机位。请在飞机停稳、舱门开启后再起身。'
    },
    {
      id: 'arrival', file: 'Arrival', name: 'Arrival', phase: 'parked', auto: true, chime: 'dingdong', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we have arrived at {dest}. The aircraft is now parked and the seat belt sign has been switched off. Please take your time when leaving the aircraft and check that you have all your belongings. On behalf of {airline}, thank you for flying with us. We hope to welcome you on board again soon.',
      zh: '女士们、先生们，我们已抵达{dest}，飞机已停稳，安全带指示灯已熄灭。请您带好随身物品再下机。{airline}感谢您的乘坐，期待与您再次相见。'
    },
    {
      id: 'deplaning', file: 'Deplaning', name: 'Deplaning', phase: 'parked', auto: false, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, the doors are now open. Passengers may disembark through door one. Please have your boarding pass ready if you are continuing your journey.',
      zh: '女士们、先生们，舱门已开启，请由一号门依次下机。继续行程的旅客请准备好登机牌。'
    },
    {
      id: 'baggage', file: 'Baggage', name: 'Baggage', phase: 'parked', auto: false, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, checked baggage will be delivered to carousel {carousel} in the arrivals hall. Please keep your baggage claim tag with you.',
      zh: '女士们、先生们，托运行李将在到达厅{carousel}号行李转盘提取，请保留好您的行李牌。'
    },
    {
      id: 'delay_apology', file: 'DelayApology', name: 'Delay Apology', phase: 'ready', auto: false, chime: 'dong', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we apologise for the delay to today\'s flight. We are working with air traffic control to obtain an earlier slot and will keep you updated.',
      zh: '女士们、先生们，对本次航班延误我们深表歉意。我们正与空管协调争取更早的时隙，并将及时向您通报进展。'
    },
    {
      id: 'medical', file: 'MedicalEvent', name: 'Medical Assistance', phase: 'cruise', auto: false, chime: 'dingdong', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, may we have your attention. If there is a doctor or a nurse on board, please press your call bell or contact the nearest cabin crew member. Thank you.',
      zh: '女士们、先生们，请注意。如机上有医生或护士，请按呼唤铃或联系最近的乘务员。谢谢。'
    },
    {
      id: 'emergency', file: 'EmergencyBriefing', name: 'Emergency Briefing', phase: 'approach', auto: false, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, this is your captain. We have a technical issue and will be diverting to {divert}. Please listen carefully to the cabin crew and follow their instructions.',
      zh: '女士们、先生们，我是本次航班机长。飞机出现技术问题，我们将备降{divert}。请仔细听从乘务员的指挥。'
    },
    {
      id: 'go_around', file: 'GoAround', name: 'Go-around', phase: 'approach', auto: false, chime: 'none', bgm: false, source: 'tts',
      en: 'Ladies and gentlemen, we were unable to land on this approach and will make another approach shortly. Please remain seated and keep your seat belt fastened.',
      zh: '女士们、先生们，本次进近无法着陆，我们即将重新进近。请在座位上坐好并系好安全带。'
    }
  ];

  /* ---------------- Airport board ---------------- */
  const board = [
    ['MU 501', 'ZSPD', 'ZHHH', '08:35', 'Boarding', 'A12'],
    ['CA 1502', 'ZSHC', 'ZBAA', '08:45', 'On time', 'B06'],
    ['CZ 327', 'ZGGG', 'ZSPD', '08:50', 'Delayed 15', 'A08'],
    ['NH 888', 'RJTT', 'ZSPD', '09:05', 'Final call', 'A03'],
    ['HU 7925', 'ZHHH', 'ZSHC', '09:20', 'On time', 'B12'],
    ['3U 8881', 'ZUUU', 'ZSPD', '09:30', 'Gate closing', 'A16'],
    ['MF 8511', 'ZSAM', 'ZSHC', '09:40', 'On time', 'B09'],
    ['ZH 6231', 'ZGSZ', 'ZHHH', '09:55', 'On time', 'A05']
  ];

  /* ---------------- ATC static data ---------------- */
  const atcPhraseology = {
    ready: [
      ['atc', 'Clearance Delivery', 'China Eastern 501, cleared to {dest} via PIKAS1 departure, flight level 350, squawk 4521.'],
      ['pilot', 'Readback', 'Cleared to {dest} via PIKAS1, flight level 350, squawk 4521, China Eastern 501.'],
      ['atc', 'Clearance Delivery', 'China Eastern 501, readback correct, contact ground 121.650 when ready for pushback.'],
      ['pilot', 'Readback', 'Ground 121.650, China Eastern 501.'],
      ['pilot', 'Pushback', '{facility}, China Eastern 501, stand 108, request pushback and start-up.'],
      ['atc', 'Ground', 'China Eastern 501, push and start approved, tail west.']
    ],
    taxi_out: [
      ['pilot', 'Taxi', 'Ground, China Eastern 501, ready to taxi.'],
      ['atc', 'Ground', 'China Eastern 501, taxi to holding point runway 36L via B3, hold short of runway 36L.'],
      ['pilot', 'Readback', 'Taxi to holding point 36L via B3, hold short 36L, China Eastern 501.'],
      ['atc', 'Tower', 'China Eastern 501, contact tower 118.100 at the holding point.']
    ],
    takeoff: [
      ['pilot', 'Take-off', 'Tower, China Eastern 501, at holding point 36L, ready for departure.'],
      ['atc', 'Tower', 'China Eastern 501, line up and wait runway 36L.'],
      ['atc', 'Tower', 'China Eastern 501, runway 36L, cleared for take-off, wind 340 degrees 6 knots.'],
      ['pilot', 'Readback', 'Runway 36L, cleared for take-off, China Eastern 501.']
    ],
    climb: [
      ['atc', 'Departure', 'China Eastern 501, radar contact, climb to flight level 350, proceed on course.'],
      ['pilot', 'Readback', 'Climb to flight level 350 on course, China Eastern 501.'],
      ['atc', 'Departure', 'China Eastern 501, contact Shanghai Control 125.900. Good day.'],
      ['pilot', 'Readback', '125.900, good day, China Eastern 501.']
    ],
    cruise: [
      ['pilot', 'Position', 'Shanghai Control, China Eastern 501, level 350, estimating PIKAS at 0450.'],
      ['atc', 'Control', 'China Eastern 501, roger, maintain level 350, report leaving PIKAS.'],
      ['atc', 'Control', 'China Eastern 501, traffic twelve o\'clock, eight miles, opposite direction, level 350.'],
      ['pilot', 'Traffic', 'Traffic in sight, China Eastern 501.']
    ],
    descent: [
      ['atc', 'Control', 'China Eastern 501, descend to flight level 240, expect ILS approach runway 04R at Wuhan.'],
      ['pilot', 'Readback', 'Descend to flight level 240, ILS runway 04R, China Eastern 501.'],
      ['atc', 'Approach', 'China Eastern 501, contact Wuhan Approach 119.100.']
    ],
    approach: [
      ['pilot', 'Approach', 'Wuhan Approach, China Eastern 501, descending to 12 000 feet, information Kilo.'],
      ['atc', 'Approach', 'China Eastern 501, cleared ILS approach runway 04R, descend to 2 500 feet.'],
      ['pilot', 'Readback', 'Cleared ILS 04R, descend 2 500 feet, China Eastern 501.'],
      ['atc', 'Tower', 'China Eastern 501, contact Wuhan Tower 118.800.']
    ],
    landing: [
      ['pilot', 'Landing', 'Tower, China Eastern 501, established ILS 04R.'],
      ['atc', 'Tower', 'China Eastern 501, runway 04R, cleared to land, wind 050 degrees 4 knots.'],
      ['pilot', 'Readback', 'Cleared to land runway 04R, China Eastern 501.']
    ],
    taxi_in: [
      ['atc', 'Tower', 'China Eastern 501, vacate left at A3, contact ground 121.900.'],
      ['pilot', 'Readback', 'Vacate left A3, ground 121.900, China Eastern 501.'],
      ['atc', 'Ground', 'China Eastern 501, taxi to stand 108 via A3, A, hold position.'],
      ['pilot', 'Readback', 'Taxi to stand 108 via A3, A, China Eastern 501.']
    ],
    parked: [
      ['atc', 'Ground', 'China Eastern 501, stand 108, marshaller on stand, engines off, welcome to Wuhan.'],
      ['pilot', 'Parked', 'Stand 108, engines off, thank you, China Eastern 501.']
    ]
  };

  /* ---------------- First officer call-outs ---------------- */
  const foGroups = [
    {
      id: 'engines', label: 'Engines', on: true, calls: [
        { t: 'Start sequence, engine two.', phase: 'ready' },
        { t: 'Engine two stable, engine one start.', phase: 'ready' },
        { t: 'Both engines stable, parameters normal.', phase: 'taxi_out' }
      ]
    },
    {
      id: 'takeoff', label: 'Take-off', on: true, calls: [
        { t: 'Thrust set.', phase: 'takeoff' },
        { t: 'Eighty knots.', phase: 'takeoff', at: 8 },
        { t: 'V one.', phase: 'takeoff', at: 14 },
        { t: 'Rotate.', phase: 'takeoff', at: 18 },
        { t: 'V two.', phase: 'takeoff', at: 22 },
        { t: 'Positive rate, gear up.', phase: 'takeoff', at: 26 }
      ]
    },
    {
      id: 'gear', label: 'Landing Gear', on: true, calls: [
        { t: 'Gear up, three green.', phase: 'climb' },
        { t: 'Gear down, three green.', phase: 'approach' }
      ]
    },
    {
      id: 'flaps', label: 'Flaps', on: true, calls: [
        { t: 'Flaps one.', phase: 'takeoff' },
        { t: 'Flaps fifteen, approach checklist.', phase: 'approach' },
        { t: 'Flaps thirty, landing checklist.', phase: 'approach', at: 40 }
      ]
    },
    {
      id: 'height', label: 'Height', on: true, calls: [
        { t: 'Passing one thousand feet.', phase: 'climb' },
        { t: 'Passing ten thousand feet.', phase: 'climb', at: 40 },
        { t: 'One thousand feet to go.', phase: 'approach' }
      ]
    },
    {
      id: 'systems', label: 'Systems', on: true, calls: [
        { t: 'Cabin secure, doors armed.', phase: 'taxi_out' },
        { t: 'APU bleed off, packs normal.', phase: 'climb' },
        { t: 'Fuel checked, balance normal.', phase: 'cruise' }
      ]
    },
    {
      id: 'approaches', label: 'Approaches', on: true, calls: [
        { t: 'Localiser alive.', phase: 'approach' },
        { t: 'Glideslope alive.', phase: 'approach', at: 15 },
        { t: 'ILS established, runway zero four right.', phase: 'approach', at: 30 },
        { t: 'Minimums.', phase: 'approach', at: 64 }
      ]
    },
    {
      id: 'rollout', label: 'Rollout', on: true, calls: [
        { t: 'Speed brakes, reverse green.', phase: 'landing' },
        { t: 'Seventy knots.', phase: 'landing', at: 18 },
        { t: 'Twenty knots, cancel reverse.', phase: 'landing', at: 26 }
      ]
    },
    {
      id: 'warnings', label: 'Warnings', on: true, calls: [
        { t: 'Master caution, engine anti-ice.', phase: 'climb' },
        { t: 'Wind shear warning, go around.', phase: 'approach' }
      ]
    },
    {
      id: 'landing', label: 'Landing', on: true, calls: [
        { t: 'Landing runway zero four right, wind zero five zero four knots.', phase: 'landing' },
        { t: 'Touchdown, stabilised, good landing.', phase: 'taxi_in' },
        { t: 'Welcome to Wuhan, captain.', phase: 'parked' }
      ]
    }
  ];

  /* ---------------- Checklists ---------------- */
  const checklists = [
    {
      phase: 'ready', name: 'Preflight', items: [
        ['Flight plan and route checked', 'auto'],
        ['Fuel quantity and balance', 'auto'],
        ['Passenger manifest and loadsheet', 'auto'],
        ['Doors closed and armed', 'manual'],
        ['Beacon on, anti-collision checked', 'auto']
      ]
    },
    {
      phase: 'taxi_out', name: 'Before Taxi', items: [
        ['APU bleed off, engine start', 'auto'],
        ['Flaps set for take-off', 'manual'],
        ['Taxi clearance received', 'auto'],
        ['Flight controls checked', 'manual'],
        ['Trim set', 'manual']
      ]
    },
    {
      phase: 'takeoff', name: 'Before Take-off', items: [
        ['Cabin secure, doors armed', 'auto'],
        ['Take-off data set', 'manual'],
        ['Landing lights on', 'auto'],
        ['Transponder on', 'auto'],
        ['Runway entry clearance', 'auto']
      ]
    },
    {
      phase: 'climb', name: 'After Take-off', items: [
        ['Gear up', 'auto'],
        ['Flaps retracted', 'auto'],
        ['Climb thrust set', 'auto'],
        ['Seat belt sign off', 'auto'],
        ['Pressurisation normal', 'manual']
      ]
    },
    {
      phase: 'cruise', name: 'Cruise', items: [
        ['Level flight, altitude hold', 'auto'],
        ['Fuel consumption checked', 'auto'],
        ['Cabin service completed', 'manual'],
        ['Position report', 'auto'],
        ['Weather ahead checked', 'manual']
      ]
    },
    {
      phase: 'descent', name: 'Before Descent', items: [
        ['Descent clearance', 'auto'],
        ['Landing data set', 'manual'],
        ['Altimeter set', 'auto'],
        ['Cabin prepared for landing', 'auto'],
        ['Approach briefing', 'manual']
      ]
    },
    {
      phase: 'approach', name: 'Approach', items: [
        ['ILS tuned and identified', 'auto'],
        ['Gear down, three green', 'auto'],
        ['Flaps set', 'auto'],
        ['Landing lights on', 'auto'],
        ['Minimums call', 'auto']
      ]
    },
    {
      phase: 'landing', name: 'Landing', items: [
        ['Speed brakes armed', 'auto'],
        ['Reverse thrust', 'auto'],
        ['Autobrake', 'auto'],
        ['Runway vacated', 'auto'],
        ['Taxi clearance', 'auto']
      ]
    }
  ];

  /* ---------------- Passengers ---------------- */
  const surnames = ['王', '李', '张', '刘', '陈', '杨', '黄', '赵', '吴', '周', '徐', '孙', '马', '朱', '胡', '郭', '何', '林', '罗', '高', '郑', '梁', '谢', '宋', '唐', '许', '邓', '冯', '韩', '曹', '曾', '彭', '萧', '蔡', '潘', '田', '董', '袁', '于', '余'];
  const given = ['文轩', '雨桐', '子墨', '思远', '一诺', '嘉怡', '浩然', '梓涵', '若曦', '欣妍', '晨曦', '宇航', '佳琪', '雅静', '志强', '慧敏', '建国', '秀英', '明辉', '丽华', '俊杰', '晓东', '婷婷', '海燕', '伟', '静', '涛', '敏', '磊', '娜', '鑫', '璐', '鹏', '雪', '斌', '倩'];
  const enNames = ['James Wilson', 'Olivia Brown', 'Liam Chen', 'Emma Davis', 'Noah Garcia', 'Sophia Lee', 'Mason Kim', 'Ava Martin', 'Ethan Wang', 'Mia Lopez', 'Lucas Smith', 'Isabella Rossi', 'Henry Park', 'Amelia Jones', 'Leo Tanaka', 'Chloe Dubois', 'Ryan Miller', 'Grace Liu', 'Daniel Novak', 'Nora Ali'];
  const crew = ['李思颖', '陈可欣', '张雅婷', '王海燕', '周丽'];

  /* ---------------- Career / logbook seed ---------------- */
  const career = {
    rank: 'First Officer', airline: 'China Eastern', base: 'ZSPD', salary: 86, hours: 412.6, sectors: 168,
    ratings: [['A320', 94], ['B737', 88], ['B777', 76], ['A350', 61]],
    roster: [['MU 501', 'ZSPD–ZHHH', 'Nov 28', 'Report 07:10'], ['MU 502', 'ZHHH–ZSPD', 'Nov 28', 'Report 12:20'], ['MU 737', 'ZSPD–ZSHC', 'Nov 29', 'Report 06:40']]
  };
  const logbookSeed = [
    { date: 'Nov 26 2026', flight: 'MU 501', route: 'ZSPD–ZHHH', type: 'B777-300ER', block: '1:38', score: 92, land: '-168 fpm' },
    { date: 'Nov 25 2026', flight: 'MU 502', route: 'ZHHH–ZSPD', type: 'B777-300ER', block: '1:41', score: 88, land: '-212 fpm' },
    { date: 'Nov 23 2026', flight: 'MU 737', route: 'ZSPD–ZSHC', type: 'A320neo', block: '0:52', score: 95, land: '-142 fpm' },
    { date: 'Nov 20 2026', flight: 'MU 215', route: 'ZSPD–RJTT', type: 'A350-900', block: '2:12', score: 90, land: '-186 fpm' }
  ];

  /* ---------------- Aircraft ---------------- */
  const aircraft = [
    { id: 'B77W', name: 'B777-300ER', type: 'B777', pax: 354, rows: 44, mtow: 351500, mlw: 251290, zfw: 237000, fuelCap: 145000, cruise: 35000, v1: 142, vr: 152, v2: 160, engines: 'GE90-115B', range: 7370 },
    { id: 'A20N', name: 'A320neo', type: 'A320', pax: 174, rows: 29, mtow: 79000, mlw: 66000, zfw: 64300, fuelCap: 26730, cruise: 35000, v1: 138, vr: 148, v2: 155, engines: 'LEAP-1A26', range: 3400 },
    { id: 'B738', name: 'B737-800', type: 'B737', pax: 162, rows: 27, mtow: 79016, mlw: 65317, zfw: 61688, fuelCap: 26020, cruise: 35000, v1: 135, vr: 145, v2: 152, engines: 'CFM56-7B27', range: 2935 },
    { id: 'A359', name: 'A350-900', type: 'A350', pax: 325, rows: 40, mtow: 280000, mlw: 205000, zfw: 192000, fuelCap: 138000, cruise: 37000, v1: 140, vr: 150, v2: 158, engines: 'Trent XWB-84', range: 8100 }
  ];

  const allAircraft = aircraft.concat((window.WORLD_AIRCRAFT || []).filter(a => !aircraft.some(x => x.id === a.id)));

  /* ---------------- Store ---------------- */
  const store = [
    { id: 'nh', name: 'ANA Official PA', sub: 'Tokyo Haneda · Japanese / English', size: '412 MB', vouchers: 1, desc: 'Recorded by ANA cabin crew. 38 announcements, chimes and boarding music for the full sector.' },
    { id: 'mu', name: 'China Eastern Official PA', sub: 'Shanghai Pudong · Chinese / English', size: '386 MB', vouchers: 1, desc: 'Official Mandarin and English cabin announcements, recorded on the A350 and B777 fleet.' },
    { id: 'sq', name: 'Singapore Airlines Official PA', sub: 'Changi · English / Chinese', size: '455 MB', vouchers: 1, desc: 'The full SQ boarding, safety and arrival set, including the signature boarding music.' },
    { id: 'ek', name: 'Emirates Official PA', sub: 'Dubai · English / Chinese', size: '501 MB', vouchers: 1, desc: 'ICE cabin announcements in English and Mandarin, with Arabic safety briefing video.' },
    { id: 'atc', name: 'ATC Voices — Asia', sub: 'Twelve facilities', size: '260 MB', vouchers: 0, desc: 'Ground, tower, approach and control voices for the Asia region, including CPDLC.' },
    { id: 'charts', name: 'Airport Charts — Global', sub: 'MyBrief subscription', size: '1.2 GB', vouchers: 0, desc: 'Jeppesen-style SID, STAR and approach charts with airport detail maps.' }
  ];

  /* ---------------- Helpers ---------------- */
  function gcDist(a, b) {
    const R = 3440.065, toR = Math.PI / 180;
    const dLat = (b.lat - a.lat) * toR, dLon = (b.lon - a.lon) * toR;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function bearing(a, b) {
    const toR = Math.PI / 180;
    const y = Math.sin((b.lon - a.lon) * toR) * Math.cos(b.lat * toR);
    const x = Math.cos(a.lat * toR) * Math.sin(b.lat * toR) - Math.sin(a.lat * toR) * Math.cos(b.lat * toR) * Math.cos((b.lon - a.lon) * toR);
    return (Math.atan2(y, x) / toR + 360) % 360;
  }
  function wx(icao) {
    return icao;
  }
  function metar(ap, seedHour) {
    const seed = (ap.icao.charCodeAt(1) * 37 + ap.icao.charCodeAt(2) * 11 + (seedHour || 0) * 7) % 360;
    const dir = Math.round(seed / 10) * 10 || 360;
    const spd = 4 + (seed % 12);
    const gust = spd > 12 ? spd + 8 : 0;
    const vis = seed % 5 === 0 ? '6000' : '9999';
    const clouds = ['FEW035', 'SCT040', 'BKN028', 'SCT025 BKN060', 'FEW020'][seed % 5];
    const temp = Math.round(12 + (seed % 16));
    const dew = temp - (3 + (seed % 6));
    const qnh = 1004 + (seed % 18);
    const raw = `${ap.icao} ${String(seedHour || 12).padStart(2, '0')}${String((seed % 6) * 10).padStart(2, '0')}Z ${String(dir).padStart(3, '0')}${String(spd).padStart(2, '0')}${gust ? 'G' + gust : ''}KT ${vis} ${clouds} ${temp}/${dew} Q${qnh} NOSIG`;
    return { dir, spd, gust, vis, clouds, temp, dew, qnh, raw };
  }

  /* ---------------- Routes ---------------- */
  const fixPool = ['PIKAS', 'SADLI', 'FUE', 'PIMAP', 'LAGAL', 'TOLOL', 'BETUV', 'NIXAL', 'SASAN', 'KOSKA', 'MALSO', 'TUNGA', 'ELGAR', 'WAKER', 'BARIN', 'SOLAR', 'NAKED', 'TOMIG', 'RUSDO', 'HARPI', 'VADAR', 'OKSEB', 'MELON', 'CANDY', 'SUNNY', 'WINDY', 'CLOUD', 'RIVER', 'MOUNT', 'FIELD'];

  function buildRoute(dep, arr) {
    const pts = [dep];
    const idx = (dep.icao.charCodeAt(0) + arr.icao.charCodeAt(0)) % fixPool.length;
    const n = 3;
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1);
      const lat = dep.lat + (arr.lat - dep.lat) * t + Math.sin(t * Math.PI) * (i % 2 ? 1.1 : -0.9);
      const lon = dep.lon + (arr.lon - dep.lon) * t + Math.sin(t * Math.PI) * (i % 2 ? -1.4 : 1.2);
      pts.push({ icao: fixPool[(idx + i * 5) % fixPool.length], lat, lon });
    }
    pts.push(arr);
    return pts;
  }

  return {
    airlines, allAirlines, langMeta, airports, allAirports, phases, announcements, board, atcPhraseology, foGroups,
    checklists, surnames, given, enNames, crew, career, logbookSeed, aircraft, allAircraft, store,
    gcDist, bearing, metar, buildRoute, fixPool
  };
})();
