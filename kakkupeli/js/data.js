'use strict';
/* Pelin sisältö: kakut, koristeet, värit, tilaukset ja kauppa. */
var KK = window.KK = {};

KK.TYPES = [
  { key: 'ring', name: 'Kuivakakku', desc: 'Sekoita, paista ja kumoa', bg: '#f4dfbb', icon: '#cake0', color: 0 },
  { key: 'tiers', name: 'Hääkakku', desc: 'Kokoa juhlan kerrokset', bg: '#eadfef', icon: '#cake1', color: 0 },
  { key: 'ruusu', name: 'Ruusukakku', desc: 'Pursota kukkia kakulle', bg: '#f4d8d3', icon: '#cake2', color: 1 },
  { key: 'ranta', name: 'Rantakakku', desc: 'Tee oma syötävä saari', bg: '#d5e7e7', icon: '#cake3', color: 2 }
];
/* v2: erikoiskakut. cost = kolikkohinta, pack = täysversion paketti, into = muotoilunapin teksti,
   groups = sopivat koristeet, arc = kynttilöiden kaari kakun päällä [x0, x1, y keskellä, y reunoilla] */
[
  ['nalle', 'Nallekakku', 'Pörröinen ystävä', '#f3dcc4', 4, 'nalle', [4, 9], [225, 375, 146, 156], { cost: 12 }],
  ['kuppi', 'Jättimuffini', 'Maailman suurin muffini', '#f8dbe0', 1, 'jättimuffini', [8, 10], [205, 395, 152, 176], { cost: 15 }],
  ['pupu', 'Pupukakku', 'Pitkät korvat ja porkkana', '#dff0dc', 0, 'pupu', [4, 0], [215, 385, 344, 336], { pack: 'elain' }],
  ['kissa', 'Kissakakku', 'Kehräävä kisu', '#f9ecc4', 8, 'kissa', [4, 10], [330, 440, 178, 206], { pack: 'elain' }],
  ['siili', 'Siilikakku', 'Piikikäs pikku siili', '#eadfcb', 4, 'siili', [9, 0], [250, 420, 156, 190], { pack: 'elain' }],
  ['leppis', 'Leppäkerttukakku', 'Seitsemän pilkun onni', '#dcefd2', 7, 'leppäkerttu', [0, 9], [205, 395, 166, 200], { pack: 'elain' }],
  ['prinsessa', 'Prinsessakakku', 'Röyhelömekko ja kruunu', '#f7dbe8', 1, 'prinsessa', [2, 0], [180, 420, 340, 312], { pack: 'satu' }],
  ['yksis', 'Yksisarviskakku', 'Kultainen sarvi', '#eadff6', 0, 'yksisarvinen', [12, 2], [215, 380, 164, 156], { pack: 'satu' }],
  ['kaari', 'Sateenkaarikakku', 'Kuusi väriä taivaalla', '#d8ecf7', 2, 'sateenkaari', [12, 8], [190, 410, 276, 262], { pack: 'satu' }],
  ['linna', 'Linnakakku', 'Tornit ja iso portti', '#e6def4', 5, 'linna', [2, 12], [205, 395, 268, 262], { pack: 'satu' }],
  ['palikka', 'Palikkakakku', 'Rakenna korkea torni', '#fbe6b8', 3, 'palikkatorni', [1, 5], [208, 385, 214, 210], { pack: 'seikkailu' }],
  ['dino', 'Dinokakku', 'Iloinen sauruskaveri', '#dcefcf', 3, 'dino', [3, 9], [190, 410, 380, 352], { pack: 'seikkailu' }],
  ['raketti', 'Rakettikakku', 'Matka tähtiin', '#d9dcf3', 0, 'raketti', [5, 1], [185, 415, 322, 296], { pack: 'seikkailu' }],
  ['laiva', 'Merirosvolaiva', 'Aarre odottaa', '#d2eaf3', 4, 'laiva', [6, 7], [170, 430, 352, 326], { pack: 'seikkailu' }]
].forEach(function (q) { KK.TYPES.push(Object.assign({ key: q[0], name: q[1], desc: q[2], bg: q[3], icon: '#sp_' + q[0], color: q[4], special: true, into: q[5], groups: q[6], arc: q[7] }, q[8])); });
KK.PACKS = [['elain', 'Eläinkakut'], ['satu', 'Satukakut'], ['seikkailu', 'Seikkailukakut']];
KK.typeIndex = function (key) { for (let i = 0; i < KK.TYPES.length; i++) if (KK.TYPES[i].key === key) return i; return -1; };
KK.GROUPS = [
  ['🌸', 'Kukat', '🌹 🌼 🌷 🌻 🍃 🦋', 'Ruusu Päivänkakkara Tulppaani Auringonkukka Lehti Perhonen'],
  ['🚜', 'Ajoneuvot', '🚗 🚜 🚂 🚒 ✈️ 🚧', 'Auto Traktori Juna Paloauto Lentokone Työmaa'],
  ['👑', 'Sadut', '👸 🤴 👑 🐉 🧚 🏰', 'Prinsessa Prinssi Kruunu Lohikäärme Keiju Linna'],
  ['🦕', 'Dinosaurukset', '🦕 🦖 🥚 🌿 🐾 🪨', 'Pitkäkaula Tyrannosaurus Muna Saniainen Jalanjälki Kivi'],
  ['🐱', 'Lemmikit', '🐱 🐶 🐰 🐴 🐹 🐢', 'Kissa Koira Kani Hevonen Hamsteri Kilpikonna'],
  ['🚀', 'Avaruus', '🚀 🤖 🪐 ⭐ 🧑‍🚀 🌙', 'Raketti Robotti Planeetta Tähti Astronautti Kuu'],
  ['🏴‍☠️', 'Merirosvot', '⛵ 🦜 💎 🏴‍☠️ ⚓ 🧭', 'Laiva Papukaija Jalokivi Merirosvolippu Ankkuri Kompassi'],
  ['🐚', 'Ranta', '🐚 🌴 🐬 🐠 🦀 ☀️', 'Simpukka Palmu Delfiini Kala Rapu Aurinko'],
  ['🎈', 'Juhlat', '🎈 🎀 ❤️ 🍓 🫐 🍒', 'Ilmapallo Rusetti Sydän Mansikka Mustikka Kirsikka'],
  ['🦊', 'Metsä', '🦊 🐿️ 🦔 🍄 🌲 🦉', 'Kettu Orava Siili Sieni Kuusi Pöllö'],
  ['🍭', 'Herkut', '🍭 🍩 🍪 🍦 🍬 🍉', 'Tikkari Donitsi Keksi Jäätelö Karkki Vesimeloni'],
  ['⛄', 'Talvi', '❄️ ⛄ 🎄 🐧 🦌 🔔', 'Lumihiutale Lumiukko Joulukuusi Pingviini Poro Kello'],
  ['🦄', 'Taika', '🦄 🪄 🔮 🌈 🐸 🍀', 'Yksisarvinen Taikasauva Kristallipallo Sateenkaari Sammakko Onnenapila']
];
KK.DECOS = [];
KK.GROUPS.forEach(function (g, group) {
  const names = g[3].split(' ');
  g[2].split(' ').forEach(function (emoji, i) { KK.DECOS.push({ id: group * 6 + i, emoji: emoji, name: names[i], group: group }); });
});
KK.COLORS = [['#fff2dc', 'Vanilja'], ['#eea7b2', 'Vaaleanpunainen'], ['#9acfdc', 'Sininen'], ['#a9cf9b', 'Vihreä'], ['#8d5943', 'Suklaa'], ['#c2a9db', 'Liila'],
  ['#f7d87a', 'Keltainen'], ['#d8606a', 'Punainen'], ['#f6b78c', 'Persikka'], ['#5a5263', 'Lakritsi'], ['#f3bfd0', 'Sateenkaari'], ['#7a72c4', 'Avaruus']];
/* Kaksi viimeistä ovat kuviollisia: napissa näkyy liukuväri */
KK.COLORCSS = { '#f3bfd0': 'linear-gradient(135deg,#f59aa8,#f9c08a,#f8e28e,#a9dcae,#9ccbf0,#c7abe6)', '#7a72c4': 'linear-gradient(135deg,#4c4a9c,#7a6fd0 45%,#d58ac9)' };
KK.colorCss = function (hex) { return KK.COLORCSS[hex] || hex; };
KK.CANDLECOLORS = KK.COLORS.slice(0, 6);
KK.APRONS = ['#4d7868', '#bd657a', '#6c8ca9', '#b98b4e'];
KK.LOGOS = ['🍓', '🐱', '🚜', '👑', '🦕'];
KK.PARTIES = [['🎉', 'Avajaiset'], ['🐱', 'Eläinten syntymäpäivät'], ['🌼', 'Puutarhajuhlat'], ['🏝️', 'Rantajuhlat'], ['🚀', 'Seikkailujuhlat'], ['💒', 'Hääjuhlat'],
  ['🎂', 'Synttärijuhlat'], ['🐾', 'Eläinystävät'], ['🏰', 'Satujuhlat'], ['🧭', 'Suuri seikkailu']];
/* Uusien juhlien kakut (juhlat 7-10): syntymäpäivät ilmaisilla kakuilla, muut täysversion kakuilla */
KK.PARTYTYPES = { 6: ['ruusu', 'ring', 'tiers', 'ranta', 'ruusu'], 7: ['pupu', 'kissa', 'siili', 'leppis', 'pupu'], 8: ['prinsessa', 'yksis', 'kaari', 'linna', 'prinsessa'], 9: ['palikka', 'dino', 'raketti', 'laiva', 'dino'] };
KK.CUSTOMERS = ['Aino', 'Onni', 'Noora', 'Eeli', 'Mila', 'Leo', 'Sanni', 'Oskari', 'Mummo Helmi', 'Pappa Eino', 'Kapteeni Roope', 'Prinsessa Lumi', 'Astronautti Taika', 'Palomies Veikko', 'Velho Viljo', 'Robotti Ropo', 'Kettu Kaapo', 'Karhu Otso', 'Pupu Pipsa', 'Pöllö Olga', 'Siili Simo', 'Kissa Miina', 'Koira Rekku', 'Sammakko Sulo'];
/* Jokaisella asiakkaalla on omat lempikakut, lempikoristeet ja kiitos. Järjestys = kuvien cust_N järjestys. */
KK.WHO = [
  ['kuppi ruusu yksis', [0, 10], 'Vau, miten kaunis kakku!'], ['palikka ring raketti', [1, 5], 'Tämä on maailman paras kakku!'], ['kaari ruusu prinsessa', [2, 12], 'Ihana! Kiitos sinulle!'], ['dino palikka ranta', [3, 1], 'Rooaar! Mahtava kakku!'],
  ['kissa tiers kuppi', [4, 8], 'Katsokaa, kuinka hieno!'], ['raketti ring kuppi', [5, 1], 'Siistiä! Juuri tällaisen halusin!'], ['yksis kaari ruusu', [0, 12], 'Tästä tulee ihanat juhlat!'], ['laiva palikka ranta', [6, 7], 'Aarre! Tämä on aarre!'],
  ['ruusu tiers siili', [0, 8], 'Voi kultaseni, miten taitava olet!'], ['ring ranta siili', [9, 8], 'No jopas! Tuoksuu taivaalliselta.'], ['laiva ranta nalle', [6, 7], 'Ohoi! Tästä miehistö tykkää!'], ['prinsessa linna tiers', [2, 11], 'Kuninkaallisen hieno kakku!'],
  ['raketti kaari ring', [5, 10], 'Tämä kakku lentää kuuhun asti!'], ['palikka kuppi ring', [1, 8], 'Hälytys! Liian herkullinen kakku!'], ['linna yksis ruusu', [12, 5], 'Simsalabim! Täydellinen kakku!'], ['palikka raketti kuppi', [5, 1], 'Piip piip! Kakku on täydellinen!'],
  ['siili nalle ring', [9, 0], 'Oi, mikä herkku! Kiitos!'], ['nalle siili ring', [9, 8], 'Mmm! Hunajaisen hyvä!'], ['pupu ruusu kuppi', [0, 4], 'Hop hop! Ihana kakku!'], ['leppis tiers siili', [9, 11], 'Huhuu! Viisas valinta!'],
  ['siili leppis ranta', [9, 0], 'Tuhisen ihan onnesta!'], ['kissa ruusu kuppi', [4, 7], 'Kurr! Miau, miten hyvä!'], ['nalle kissa ring', [4, 8], 'Hau hau! Paras kakku ikinä!'], ['dino leppis ranta', [12, 7], 'Kvaak! Loikkaan ilosta!']
].map(function (q, i) { return { name: KK.CUSTOMERS[i], likes: q[0].split(' ').map(KK.typeIndex), groups: q[1], thanks: q[2] }; });
/* Isot koristeet: yksi kakulle istutettava kuva. Kaksi ensimmäistä ovat ilmaisia. */
KK.TOPPERS = [['viiri', 'Juhlaviiri'], ['sydan', 'Sydän'], ['tahti', 'Tähti'], ['kruunu', 'Kultakruunu'], ['pallot', 'Ilmapallot'], ['tikkari', 'Jättitikkari'], ['kaari', 'Sateenkaari'], ['pipari', 'Piparkakku'], ['macaron', 'Leivokset'], ['mansikat', 'Mansikat']];
KK.CANDLES = [['raita', 'Raitakynttilä'], ['kierre', 'Kierrekynttilä'], ['tahti', 'Tähtikynttilä'], ['sydan', 'Sydänkynttilä']];
/* Pursotukset ja ripotukset: [avain, kuvake, nimi, tuote (tyhjä = ilmainen), yksivärinen] */
KK.SPRINKLES = [['sprinkle', '#sprinkle', 'Strösselit', ''], ['mix', '#mix', 'Värisade', 'mk_mix', 1], ['pearl', '#pearl', 'Helmet', 'mk_pearl'], ['heart', '#sheart', 'Sokerisydämet', 'mk_heart'], ['gold', '#gold', 'Kultatähdet', 'mk_gold', 1]];
KK.CREAMS = [['rose', '#rose', 'Ruusu', ''], ['star', '#nozzle', 'Tähtisuutin', 'nozzle'], ['paint', '🖌️', 'Maali', '']];
KK.INITIAL = [0, 4, 6, 12, 18, 24, 30, 33, 36, 42, 43, 44, 50, 51, 54];
KK.STAGES = ['🥚', '🥣', '🧈', '🔥', '🍓', '🎨', '✨'];
KK.STAGETEXT = ['Lisää ainekset kulhoon', 'Sekoita taikina', 'Valitse ja voitele vuoka', 'Paista kakku', 'Kokoa kakku', 'Valitse kuorrutus', 'Koristele kakku'];
KK.STAGEHINT = [
  'Napauta jokaista ainesta. Kananmuna avataan kahdella napautuksella.',
  'Liikuta vispilää kulhossa tai paina sekoituspainiketta.',
  'Valitse vuoka. Voitele se ja kaada taikina.',
  'Paina uunin painiketta. Kakun valmistuttua kuulet kilahduksen.',
  'Kuivakakku kumotaan. Muut kakut täytetään ja kootaan.',
  'Valitse kuorrutuksen väri. Levitä se napauttamalla kakkua.'
];
KK.MODEHINT = {
  picture: 'Etsi kuvassa oleva koriste.', color: 'Valitse väri ja koriste.', count: 'Laske koristeet yhdessä.', pair: 'Tee koristepari.',
  sequence: 'Jatka järjestystä vasemmalta oikealle.', repair: 'Korjaa kakku juhlakuntoon.', surprise: 'Asiakas antaa sinulle vapaat kädet!', banquet: 'Kaksi kakkua samaan juhlaan.',
  birthday: 'Synttärit! Laske kynttilät kakulle.', topper: 'Laita iso koriste kakulle.', sprinkle: 'Ripottele kakku täyteen!'
};
KK.EQUIPMENT = [['heart', '#panheart', 'Sydänvuoka'], ['star', '#panstar', 'Tähtivuoka'], ['tiers', '#tiers', 'Kolmas kerros'], ['nozzle', '#nozzle', 'Tähtisuutin'], ['wall1', '🪻', 'Liila leipomo'], ['wall2', '🍑', 'Persikkaleipomo']];
/* Kaupan kolikkotuotteet osastoittain: [tunnus, kuvake, nimi, hinta]. Koristeet (KK.DECOS) myydään omalla osastollaan. */
KK.SHOP = [
  { id: 'cakes', icon: '🎂', name: 'Kakut', goods: [['cake_nalle', '#sp_nalle', 'Nallekakku', 12], ['cake_kuppi', '#sp_kuppi', 'Jättimuffini', 15], ['heart', '#panheart', 'Sydänvuoka', 9], ['star', '#panstar', 'Tähtivuoka', 9], ['tiers', '#tiers', 'Kolmas kerros', 9]] },
  { id: 'colors', icon: '🎨', name: 'Kuorrutukset', goods: KK.COLORS.slice(6).map(function (c, i) { return ['c_' + (i + 6), 'color:' + c[0], c[1], i < 4 ? 5 : 10]; }) },
  { id: 'decos', icon: '🍓', name: 'Koristeet', goods: [] },
  { id: 'toppers', icon: '👑', name: 'Isot koristeet', goods: KK.TOPPERS.slice(2).map(function (t, i) { return ['top_' + t[0], '#top_' + t[0], t[1], i < 4 ? 5 : 6]; }) },
  { id: 'candles', icon: '🕯️', name: 'Kynttilät ja ripotteet', goods: KK.CANDLES.slice(1).map(function (t) { return ['can_' + t[0], '#can_' + t[0], t[1], 4]; }).concat([['mk_mix', '#mix', 'Värisade', 4], ['mk_pearl', '#pearl', 'Helmet', 4], ['mk_heart', '#sheart', 'Sokerisydämet', 4], ['mk_gold', '#gold', 'Kultatähdet', 6], ['nozzle', '#nozzle', 'Tähtisuutin', 9]]) },
  { id: 'bakery', icon: '🏠', name: 'Leipomo', goods: [['mixer', '#mixer', 'Sähkövatkain', 12, 'Taikina on valmis puolet nopeammin.'], ['oven', '#oven', 'Pikauuni', 15, 'Kakku paistuu puolet nopeammin.'], ['tip', 'img:tip', 'Tippipurkki', 18, 'Jokainen asiakas antaa yhden kolikon lisää.'], ['wall1', 'room:1', 'Liila leipomo', 9], ['wall2', 'room:2', 'Persikkaleipomo', 9], ['wall3', 'room:3', 'Satuleipomo', 20], ['wall4', 'room:4', 'Avaruusleipomo', 20], ['wall5', 'room:5', 'Merileipomo', 20]] }
];
KK.good = function (id) { for (let i = 0; i < KK.SHOP.length; i++) { const l = KK.SHOP[i].goods; for (let j = 0; j < l.length; j++) if (l[j][0] === id) return l[j]; } return null; };
KK.INGREDIENTS = [['🌾', 'Jauhot'], ['🥚', 'Kananmuna'], ['🧈', 'Voi'], ['🥛', 'Maito']];
KK.FLAVORS = [['🍋', 'Sitruuna'], ['🍫', 'Suklaa'], ['🐯', 'Tiikeri'], ['🫐', 'Marja']];
KK.FILLINGS = [['🍓', 'Mansikka'], ['🫐', 'Mustikka'], ['🍫', 'Suklaa']];
KK.MOLDS = [['⭕', 'Pyöreä'], ['❤️', 'Sydän'], ['⭐', 'Tähti']];
KK.BAKE_MS = 3000;
KK.ALBUM_MAX = 40;

/* Juhlakirjan tehtävän kakkutyyppi */
KK.missionType = function (id) { const p = Math.floor(id / 5); return KK.PARTYTYPES[p] ? KK.typeIndex(KK.PARTYTYPES[p][id % 5]) : p === 2 ? 2 : p === 3 ? 3 : p === 5 ? 1 : id % 4; };
KK.defaultColor = function (type) { return KK.COLORS[KK.TYPES[type].color][0]; };
KK.colorIndex = function (hex) { for (let i = 0; i < KK.COLORS.length; i++) if (KK.COLORS[i][0] === hex) return i; return 0; };
KK.colorName = function (hex) { return KK.COLORS[KK.colorIndex(hex)][1]; };
KK.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
