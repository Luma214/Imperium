// ===== Imperium: Zrod Ríše – dáta hry (ceny, budovy, suroviny, tituly) =====
const VERZIA = '0.6f';

// Izometrická dlaždica 2:1
const TW = 64, TH = 32;

// Farby hráčov (0 = ty)
const PCOL = ['#2f6fe0', '#d83a2e', '#e0b02f', '#3aa04a', '#8e44c8', '#e07a2f'];
const PNAME = ['Ty', 'Severné kráľovstvo', 'Zlatá ríša', 'Zelená marka', 'Purpurové vojvodstvo', 'Oranžová únia'];   // staré mená (v0.5d)
// Kráľovstvá botov – slovenské názvy podľa civilizácií Age of Empires 3 DE
const KINGDOMS = ['Britská ríša', 'Francúzske kráľovstvo', 'Španielska koruna', 'Portugalské kráľovstvo', 'Holandská republika', 'Nemecké kniežatstvá',
  'Ruské cárstvo', 'Osmanská ríša', 'Švédske kráľovstvo', 'Talianske štáty', 'Maltézsky rád', 'Aztécka ríša', 'Inkská ríša', 'Irokézsky spolok',
  'Lakotský národ', 'Čínska ríša', 'Japonský šógunát', 'Mughalská ríša', 'Etiópska ríša', 'Hauská ríša', 'Mexická republika', 'Spojené štáty'];
// Obtiažnosti bota. think = ako často rozhoduje (s), vil = najviac osadníkov, hunt = loví, pen = ohrada,
// techs = koľko vylepšení na trhu, mtech = koľko vylepšení v kasárňach/stajniach, trade = obchoduje na trhu, ageVil = s koľkými osadníkmi ide do veku 2, ageMin = najskôr v minúte
// E2 hospodárstvo: q = osadníci v rade centra, gap = pri koľkých voľných miestach stavia dom, par = stavby naraz (okrem domu),
// bld = koľko osadníkov stavia, move = koľkých presunie na inú prácu za jedno rozhodnutie
// E3 prieskumník: trs = najvyšší stupeň pokladu, ktorý skúsi, ret = pri koľkých % životov ustúpi
// v0.6f vojsko bota: army = najviac vojska (obyvatelia), wave = prvá vlna (každá ďalšia +2), atk = najskorší útok (min),
// brk/stb/tow = kasárne/stajne/veže, bell = zvon, mix = jednotky podľa toho, čo videl, wret = ranený ustúpi pod (podiel životov), mq = rad v budove
const DIFF = [
  { name: 'Najľahší', think: 4,   vil: 15, hunt: 0, pen: 0, techs: 0, mtech: 0, trade: 0, ageVil: 14, ageMin: 25, q: 1, gap: 0, par: 1, bld: 1, move: 1, trs: 1, ret: .5,
    army: 6,  wave: 4,  atk: 24, brk: 1, stb: 0, tow: 0, bell: 0, mix: 0, wret: 0,   mq: 1 },
  { name: 'Ľahký',    think: 3,   vil: 25, hunt: 1, pen: 0, techs: 2, mtech: 1, trade: 0, ageVil: 18, ageMin: 16, q: 1, gap: 2, par: 1, bld: 1, move: 1, trs: 2, ret: .45,
    army: 12, wave: 6,  atk: 18, brk: 1, stb: 0, tow: 0, bell: 1, mix: 0, wret: 0,   mq: 1 },
  { name: 'Stredný',  think: 2,   vil: 40, hunt: 1, pen: 1, techs: 6, mtech: 2, trade: 0, ageVil: 20, ageMin: 11, q: 2, gap: 3, par: 1, bld: 2, move: 2, trs: 3, ret: .4,
    army: 20, wave: 10, atk: 14, brk: 1, stb: 1, tow: 1, bell: 1, mix: 1, wret: .3,  mq: 2 },
  { name: 'Ťažký',    think: 1.5, vil: 60, hunt: 1, pen: 1, techs: 9, mtech: 3, trade: 1, ageVil: 20, ageMin: 8,  q: 2, gap: 4, par: 2, bld: 2, move: 2, trs: 4, ret: .35,
    army: 30, wave: 14, atk: 12, brk: 2, stb: 1, tow: 2, bell: 1, mix: 1, wret: .35, mq: 2 },
  { name: 'Najťažší', think: 1,   vil: 99, hunt: 1, pen: 1, techs: 9, mtech: 3, trade: 1, ageVil: 20, ageMin: 6,  q: 3, gap: 5, par: 2, bld: 3, move: 3, trs: 4, ret: .3,
    army: 40, wave: 18, atk: 10, brk: 2, stb: 1, tow: 3, bell: 1, mix: 1, wret: .4,  mq: 3 }
];

// Suroviny
const RES = {
  f: { name: 'jedlo', icon: 'ic_food' },
  w: { name: 'drevo', icon: 'ic_wood' },
  s: { name: 'kameň', icon: 'ic_stone' },
  g: { name: 'zlato', icon: 'ic_gold' },
  p: { name: 'pšenica', icon: 'ic_farm' },   // z farmy, mlyn ju melie na chlieb (jedlo)
  i: { name: 'železo', icon: 'ic_iron' }     // v0.6: zo železnej bane, na vojsko
};

// Prírodné zdroje na mape
// inf = nekonečný zdroj (lomy a bane sa nikdy neminú), stromy po vyťažení zmiznú
// slots = koľko osadníkov naraz (pri bani a lome platí pre celú skupinu políčok)
const NODE = {
  oak:   { k: 'w', name: 'Dub',              a: 400, imgs: ['oak1', 'oak2', 'oak3'],       w: 1.25, slots: 3, rate: 'tree' },
  pine:  { k: 'w', name: 'Borovica',         a: 400, imgs: ['pine1', 'pine2', 'pine3'],    w: 1.05, slots: 3, rate: 'tree' },
  berry: { k: 'f', name: 'Kríky s bobuľami', a: 200, imgs: ['berry1', 'berry2', 'berry3'], w: 0.95, slots: 3, rate: 'berry' },
  stone: { k: 's', name: 'Kameňolom',        a: 1,   imgs: ['stone1', 'stone2', 'stone3'], w: 1.05, inf: 1, slots: 10, rate: 'stone' },
  gold:  { k: 'g', name: 'Zlatá baňa',       a: 1,   imgs: ['gold1', 'gold2', 'gold3'],    w: 1.05, inf: 1, slots: 10, rate: 'gold' },
  iron:  { k: 'i', name: 'Železná baňa',     a: 1,   imgs: ['iron1', 'iron2', 'iron3'],    w: 1.05, inf: 1, slots: 10, rate: 'iron' }
};
// Rýchlosť zberu ako v Age of Empires 3 (kusy za sekundu na 1 osadníka).
// Bez nosenia – každý kus ide hneď do zásob. Kameň nie je v AoE3, má rýchlosť ako baňa.
// Železo (v0.6) má rýchlosť ako zlato.
const GATHER = { tree: 0.5, berry: 0.67, farm: 0.67, gold: 0.6, stone: 0.6, iron: 0.6, hunt: 0.84, herd: 2.0 };
const FLOAT_N = 5;     // po koľkých kusoch vyletí „+5“ nad hlavou

// Budovy. s = veľkosť v dlaždiciach, w = šírka obrázka voči základni, hp = životy (v0.6c)
const BLD = {
  tc:       { name: 'Centrum mesta', s: 3, hp: 3000, arrows: 3, range: 7, cost: { w: 275, s: 100 }, time: 60, imgs: ['towncenter'], icon: 'ic_tc', pop: 10, drop: true, w: 1.12,
              desc: 'Trénuje osadníkov, strieľa na nepriateľov. +10 obyvateľov.' },
  house:    { name: 'Dom', s: 2, hp: 800, cost: { w: 30 }, time: 10, imgs: ['house1', 'house2'], icon: 'ic_house', pop: 5, w: 1.1,
              desc: '+5 obyvateľov.' },
  farm:     { name: 'Farma', s: 3, hp: 1000, cost: { w: 150 }, time: 20, imgs: ['farm'], icon: 'ic_farm', walk: true, w: 1.05, slots: 5,
              desc: 'Pšenica pre 5 osadníkov, nikdy sa neminie. Na jedlo ju zmelie mlyn.' },
  mill:     { name: 'Mlyn', s: 3, hp: 1500, cost: { w: 200, s: 50 }, time: 40, imgs: ['mill'], icon: 'ic_mill', w: 1.05, grind: 3,
              desc: 'Melie pšenicu z fariem na chlieb (jedlo) – 3 za sekundu.' },
  pen:      { name: 'Ohrada', s: 3, hp: 1000, cost: { w: 200 }, time: 30, imgs: ['pen'], icon: 'ic_pen', w: 1.05, fatten: 10,
              desc: 'Trénuje ovce a kravy. Pri ohrade priberajú rýchlejšie (naraz 10 zvierat).' },
  // age = od ktorého veku sa dá stavať, lock = príde v ďalšej časti
  // trains = ktoré jednotky trénuje (UNIT nižšie)
  barracks: { name: 'Kasárne', s: 3, hp: 2000, age: 2, cost: { w: 200 }, time: 50, imgs: ['barracks'], icon: 'barracks', w: 1.1, trains: ['pike', 'archer'],
              desc: 'Trénuje pešiakov a lukostrelcov.' },
  stable:   { name: 'Stajne', s: 3, hp: 2000, age: 2, cost: { w: 250 }, time: 50, imgs: ['stable'], icon: 'stable', w: 1.1, trains: ['cav'],
              desc: 'Trénuje jazdcov.' },
  market:   { name: 'Trh', s: 3, hp: 1500, cost: { w: 350 }, time: 45, imgs: ['market'], icon: 'market', w: 1.1,
              desc: 'Výmena surovín za zlato a hospodárske vylepšenia.' },
  tower_wood:  { name: 'Drevená veža', s: 1, hp: 1000, age: 2, cost: { w: 100 }, time: 30, imgs: ['tower_wood'], icon: 'tower_wood', w: 1.3, arrows: 2, range: 7, los: 9,
                 desc: 'Strieľa na nepriateľov do 7 políčok.' },
  tower_stone: { name: 'Kamenná veža', s: 2, hp: 2000, lock: 'v0.8', imgs: ['tower_stone'], w: 0.8 }
};
// Veľkosti mapy (dlaždice na stranu)
const MAP_SIZES = [[64, 'Malá'], [96, 'Stredná'], [144, 'Veľká'], [216, 'Obrovská']];
const BUILD_MENU = ['house', 'farm', 'mill', 'pen', 'market', 'tc', 'barracks', 'stable', 'tower_wood', 'tower_stone'];

// Zvieratá. h = výška obrázka v bodoch, food = jedlo (pri domácich na začiatku), max = po vykŕmení
// fat = priberanie za sekundu (pri ohrade ×5), slots = koľko osadníkov naraz spracúva zabité zviera
const ANIMAL = {
  deer:  { name: 'Jeleň', wild: 1, hp: 36, food: 400, speed: 2.2, wander: .6, h: 46, slots: 5, rate: 'hunt' },
  sheep: { name: 'Ovca',  hp: 7,  food: 100, max: 300, fat: .1, cost: { f: 100 }, time: 15, speed: .9, wander: .4, h: 26, slots: 5, rate: 'herd' },
  wolf:  { name: 'Vlk',    wild: 1, guard: 1, hp: 80,  dmg: 6,  rof: 1.5, speed: 2.6, wander: .5, h: 30, slots: 1 },
  bear:  { name: 'Medveď', wild: 1, guard: 1, hp: 220, dmg: 14, rof: 2,   speed: 2.0, wander: .4, h: 40, slots: 1 },
  cow:   { name: 'Krava', hp: 14, food: 200, max: 600, fat: .2, cost: { f: 200 }, time: 20, speed: .8, wander: .35, h: 34, slots: 5, rate: 'herd' }
};
// strážcovia pokladov (AoE3): napadnú každého, kto príde k pokladu, prenasledujú kúsok a vrátia sa
const GUARD = { aggro: 4.5, leash: 8 };
// Prieskumník: nemôže zbierať ani stavať, zbiera poklady, bojuje so strážcami. Keď padne, vráti sa do centra o 60 s.
const EXP = { name: 'Prieskumník', hp: 300, dmg: 15, rof: 1.5, range: 1.2, speed: 2.6, regen: 1, revive: 60, los: 10, h: 46 };
// Poklady: odmena podľa stupňa (1–4) a strážcovia
const TREAS = [
  null,
  { guards: ['wolf', 'wolf'],          n: [100, 140] },
  { guards: ['wolf', 'wolf', 'wolf'],  n: [150, 200] },
  { guards: ['bear'],                  n: [200, 260] },
  { guards: ['bear', 'wolf', 'wolf'],  n: [300, 400] }
];
// Veky (ako AoE3). Postup sa skúma v centre mesta.
const AGES = ['', 'Objaviteľský vek', 'Koloniálny vek', 'Pevnostný vek', 'Priemyselný vek', 'Imperiálny vek'];
const AGE_UP = [null, null, { cost: { f: 800 }, time: 40 }];   // ďalšie veky sa doplnia
// Vylepšenia: b = budova, age = od ktorého veku, eff = o koľko rýchlejší zber (0.1 = +10 %)
const TECH = {
  dogs:   { name: 'Lovecké psy',      b: 'market', age: 1, cost: { f: 100, w: 100 }, time: 30, eff: { hunt: .1 }, desc: 'Lov a spracovanie zveri +10 %' },
  saw:    { name: 'Rámová píla',      b: 'market', age: 1, cost: { f: 150, w: 150 }, time: 30, eff: { tree: .1 }, desc: 'Rúbanie dreva +10 %' },
  placer: { name: 'Ryžovanie zlata',  b: 'market', age: 1, cost: { f: 150, w: 150 }, time: 30, eff: { gold: .1 }, desc: 'Ťažba zlata +10 %' },
  chisel: { name: 'Kamenárske dláta', b: 'market', age: 1, cost: { f: 150, w: 150 }, time: 30, eff: { stone: .1 }, desc: 'Ťažba kameňa +10 %' },
  basket: { name: 'Zberačské koše',   b: 'market', age: 1, cost: { w: 100, g: 50 },  time: 25, eff: { berry: .1 }, desc: 'Zber bobúľ +10 %' },
  // v0.6e – Koloniálny vek: trh +20 %
  gangsaw: { name: 'Gátrová píla',     b: 'market', age: 2, cost: { f: 250, w: 250 }, time: 40, eff: { tree: .2 },  desc: 'Rúbanie dreva +20 %' },
  shafts:  { name: 'Hlbinné šachty',   b: 'market', age: 2, cost: { f: 250, w: 250 }, time: 40, eff: { gold: .2 },  desc: 'Ťažba zlata +20 %' },
  carts:   { name: 'Banské vozíky',    b: 'market', age: 2, cost: { f: 250, w: 250 }, time: 40, eff: { iron: .2 },  desc: 'Ťažba železa +20 %' },
  drill:   { name: 'Sejačka',          b: 'market', age: 2, cost: { w: 300, g: 150 }, time: 40, eff: { farm: .2 },  desc: 'Farmy +20 % pšenice' },
  // v0.6e – kasárne a stajne: u = o koľko viac životov aj útoku má jednotka (0.2 = +20 %)
  vetpike:   { name: 'Veteránski pešiaci',      b: 'barracks', age: 2, cost: { f: 200, g: 100 }, time: 40, eff: {}, u: { pike: .2 },   desc: 'Pešiaci +20 % životy a útok' },
  vetarcher: { name: 'Veteránski lukostrelci',  b: 'barracks', age: 2, cost: { f: 200, g: 100 }, time: 40, eff: {}, u: { archer: .2 }, desc: 'Lukostrelci +20 % životy a útok' },
  vetcav:    { name: 'Veteránska jazda',        b: 'stable',   age: 2, cost: { f: 250, g: 150 }, time: 45, eff: {}, u: { cav: .2 },    desc: 'Jazdci +20 % životy a útok' }
};
// Trh: cena za 100 kusov v zlate. Nákup zdraží, predaj zlacní, ceny sa pomaly vracajú k 100.
const MARKET = { base: 100, step: 5, sell: .7, min: 30, max: 400, back: .5 };
const LOS = { vil: 6, tc: 10, bld: 5 };   // dohľad (hmla vojny) v dlaždiciach
const PEN_FAT = 5;         // pri ohrade priberajú 5× rýchlejšie
const HUNT = { range: 3, dmg: 12, rof: 1.5 };   // osadník strieľa na zver (útok 3 × 4 proti zveri)

// Osadník
const VIL = { cost: { f: 100 }, time: 25, hp: 150, speed: 1.6, name: 'Osadník', icon: 'ic_vil' };
const POP_MAX = 100;
const START_VIL = 5;  // osadníci na začiatku

// Vojenské jednotky (v0.6). b = budova, pop = koľko miesta zaberá, speed = políčka/s, los = dohľad
// dmg / range / rof / bonus = boj (časť C): bonus násobí útok proti druhu (vil = osadník, bld = budova)
// h = výška postavy v bodoch; pose: [koľko z výšky obrázka je postava, kde sú nohy zľava 0–1] – obrázky majú rôznu mierku
// dead = šírka ležiaceho tela v bodoch
const UNIT = {
  pike:   { name: 'Pešiak', b: 'barracks', icon: 'ic_pike', cost: { f: 50, w: 30, i: 20 }, time: 20, pop: 1, hp: 130, speed: 1.5, los: 7,
            dmg: 10, range: 1, rof: 1.5, bonus: { cav: 3, bld: 2 }, h: 44, dead: 64,
            pose: { stand: [.65, .28], walk: [.85, .33], attack: [1, .22] }, desc: 'Silný proti jazde a budovám.' },
  archer: { name: 'Lukostrelec', b: 'barracks', icon: 'ic_archer', cost: { f: 50, w: 40, i: 10 }, time: 20, pop: 1, hp: 90, speed: 1.5, los: 8,
            dmg: 12, range: 6, rof: 2, bonus: { pike: 2, bld: .5 }, h: 42, dead: 58,
            pose: { stand: [.92, .33], walk: [.92, .42], attack: [.71, .4] }, desc: 'Strieľa zďaleka, silný proti pešiakom.' },
  cav:    { name: 'Jazdec', b: 'stable', icon: 'ic_cav', cost: { f: 100, g: 50, i: 40 }, time: 30, pop: 2, hp: 280, speed: 2.6, los: 8,
            dmg: 18, range: 1.2, rof: 1.5, bonus: { archer: 2, vil: 2 }, h: 62, dead: 84,
            pose: { stand: [1, .55], walk: [1, .6], attack: [.9, .6] }, desc: 'Rýchly, silný proti lukostrelcom a osadníkom.' }
};
// obrana (v0.6d): budovy s „arrows“ strieľajú šípy (každý 8 poškodenia raz za 2 s) na nepriateľov v dostrele „range“
const ARROW = { dmg: 8, rof: 2 };
// zvon: osadníci do 40 políčok bežia do centra, v centre najviac 10, každý pridá 1 šíp
const BELL = { max: 10, r: 40 };
const HEAL = { r: 10, rate: 1.5 };   // v0.6f: vojaci v pokoji pri vlastnom centre mesta sa liečia
const REPAIR = 2;   // oprava trvá 2× dlhšie ako stavba, je zadarmo
const UQ_MAX = 5;   // rad v kasárňach a stajniach
const isVil = u => !u.k;                       // osadník nemá druh
const isMil = u => !!(u.k && UNIT[u.k]);       // vojenská jednotka

// Šľachtické tituly (každý I–III)
const TITLES = ['Sedliak', 'Panoš', 'Rytier', 'Barón', 'Gróf', 'Vojvoda', 'Kráľ', 'Cisár'];
const LEVELS = TITLES.length * 3;            // 24 úrovní
const xpNeed = l => 100 + 60 * l;            // XP potrebné z úrovne l na l+1
const titleOf = l => TITLES[Math.min(TITLES.length - 1, Math.floor(l / 3))] + ' ' + ['I', 'II', 'III'][l % 3];

// XP za činy
const CORPSE = 30;   // padlý osadník leží 30 s (posledné 4 s mizne)

const XP = { res: 0.1, build: 10, vil: 5, win: 200, treasure: 25, guard: 5, kill: 2, raze: 10 };

// Zoznam všetkých obrázkov v assets/
const ASSETS = [
  'oak1', 'oak2', 'oak3', 'pine1', 'pine2', 'pine3', 'stone1', 'stone2', 'stone3',
  'gold1', 'gold2', 'gold3', 'berry1', 'berry2', 'berry3', 'grass1', 'grass2', 'grass3', 'grass4',
  'towncenter', 'house1', 'house2', 'farm', 'barracks', 'market', 'tower_wood', 'tower_stone',
  'vil_stand', 'vil_walk', 'vil_chop', 'vil_carry',
  'ic_food', 'ic_wood', 'ic_stone', 'ic_gold', 'ic_house', 'ic_farm', 'ic_tc', 'ic_vil',
  'deer_stand', 'deer_walk', 'deer_dead', 'cow_stand', 'cow_walk', 'cow_dead', 'sheep_stand', 'sheep_walk', 'sheep_dead',
  'pen', 'ic_pen', 'ic_meat',
  'wolf_stand', 'wolf_walk', 'wolf_attack', 'wolf_dead', 'bear_stand', 'bear_walk', 'bear_attack', 'bear_dead',
  'exp_stand', 'exp_walk', 'exp_attack', 'ic_exp', 'treasure1', 'treasure2', 'treasure3', 'treasure4',
  'mill', 'ic_mill',
  // v0.6 Koloniálny vek
  'stable', 'iron1', 'iron2', 'iron3', 'ic_iron', 'ic_pike', 'ic_archer', 'ic_cav', 'ic_bell', 'vil_dead',
  'pike_stand', 'pike_walk', 'pike_attack', 'pike_dead', 'archer_stand', 'archer_walk', 'archer_attack', 'archer_dead',
  'cav_stand', 'cav_walk', 'cav_attack', 'cav_dead'
];

// pomocné funkcie
const R = (a, b) => a + Math.random() * (b - a);
const RI = (a, b) => Math.floor(R(a, b + 1));
const D = (a, b, c, d) => Math.hypot(a - c, b - d);
const CL = (v, a, b) => Math.max(a, Math.min(b, v));
const PICK = a => a[Math.floor(Math.random() * a.length)];
const costTxt = c => Object.keys(c).map(k => c[k] + ' ' + RES[k].name).join(', ');
