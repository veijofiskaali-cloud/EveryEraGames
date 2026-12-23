'use strict';
/* Pelin sisältö: kakut, koristeet, värit, tilaukset ja kauppa. */
var KK = window.KK = {};

KK.TYPES = [
  { name: 'Kuivakakku', desc: 'Sekoita, paista ja kumoa', bg: '#f4dfbb', icon: '#cake0' },
  { name: 'Hääkakku', desc: 'Kokoa juhlan kerrokset', bg: '#eadfef', icon: '#cake1' },
  { name: 'Ruusukakku', desc: 'Pursota kukkia kakulle', bg: '#f4d8d3', icon: '#cake2' },
  { name: 'Rantakakku', desc: 'Tee oma syötävä saari', bg: '#d5e7e7', icon: '#cake3' }
];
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
  ['🦊', 'Metsä', '🦊 🐿️ 🦔 🍄 🌲 🦉', 'Kettu Orava Siili Sieni Kuusi Pöllö']
];
KK.DECOS = [];
KK.GROUPS.forEach(function (g, group) {
  const names = g[3].split(' ');
  g[2].split(' ').forEach(function (emoji, i) { KK.DECOS.push({ id: group * 6 + i, emoji: emoji, name: names[i], group: group }); });
});
KK.COLORS = [['#fff2dc', 'Vanilja'], ['#eea7b2', 'Vaaleanpunainen'], ['#9acfdc', 'Sininen'], ['#a9cf9b', 'Vihreä'], ['#8d5943', 'Suklaa'], ['#c2a9db', 'Liila']];
KK.APRONS = ['#4d7868', '#bd657a', '#6c8ca9', '#b98b4e'];
KK.LOGOS = ['🍓', '🐱', '🚜', '👑', '🦕'];
KK.PARTIES = [['🎉', 'Avajaiset'], ['🐱', 'Eläinten syntymäpäivät'], ['🌼', 'Puutarhajuhlat'], ['🏝️', 'Rantajuhlat'], ['🚀', 'Seikkailujuhlat'], ['💒', 'Hääjuhlat']];
KK.CUSTOMERS = ['Aino', 'Onni', 'Noora', 'Eeli', 'Mila', 'Leo', 'Sanni', 'Oskari'];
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
  sequence: 'Jatka järjestystä vasemmalta oikealle.', repair: 'Korjaa kakku juhlakuntoon.', surprise: 'Asiakas antaa sinulle vapaat kädet!', banquet: 'Kaksi kakkua samaan juhlaan.'
};
KK.EQUIPMENT = [['heart', '#panheart', 'Sydänvuoka'], ['star', '#panstar', 'Tähtivuoka'], ['tiers', '#tiers', 'Kolmas kerros'], ['nozzle', '#nozzle', 'Tähtisuutin'], ['wall1', '🪻', 'Liila leipomo'], ['wall2', '🍑', 'Persikkaleipomo']];
KK.INGREDIENTS = [['🌾', 'Jauhot'], ['🥚', 'Kananmuna'], ['🧈', 'Voi'], ['🥛', 'Maito']];
KK.FLAVORS = [['🍋', 'Sitruuna'], ['🍫', 'Suklaa'], ['🐯', 'Tiikeri'], ['🫐', 'Marja']];
KK.FILLINGS = [['🍓', 'Mansikka'], ['🫐', 'Mustikka'], ['🍫', 'Suklaa']];
KK.MOLDS = [['⭕', 'Pyöreä'], ['❤️', 'Sydän'], ['⭐', 'Tähti']];
KK.BAKE_MS = 3000;

/* Juhlakirjan tehtävän kakkutyyppi */
KK.missionType = function (id) { const p = Math.floor(id / 5); return p === 2 ? 2 : p === 3 ? 3 : p === 5 ? 1 : id % 4; };
KK.defaultColor = function (type) { return KK.COLORS[type === 3 ? 2 : type === 2 ? 1 : 0][0]; };
KK.colorIndex = function (hex) { for (let i = 0; i < KK.COLORS.length; i++) if (KK.COLORS[i][0] === hex) return i; return 0; };
KK.colorName = function (hex) { return KK.COLORS[KK.colorIndex(hex)][1]; };
KK.pick = function (a) { return a[Math.floor(Math.random() * a.length)]; };
