// Pelin sisältö: alkuaineet, yhdisteet, reaktiot, luvut ja musiikki.

export const ATOMS = {
  H:  { name: 'vety',     z: 1,  m: 1.008 },
  C:  { name: 'hiili',    z: 6,  m: 12.011 },
  N:  { name: 'typpi',    z: 7,  m: 14.007 },
  O:  { name: 'happi',    z: 8,  m: 15.999 },
  F:  { name: 'fluori',   z: 9,  m: 18.998 },
  Na: { name: 'natrium',  z: 11, m: 22.990 },
  Mg: { name: 'magnesium',z: 12, m: 24.305 },
  Al: { name: 'alumiini', z: 13, m: 26.982 },
  Si: { name: 'pii',      z: 14, m: 28.085 },
  P:  { name: 'fosfori',  z: 15, m: 30.974 },
  S:  { name: 'rikki',    z: 16, m: 32.06 },
  Cl: { name: 'kloori',   z: 17, m: 35.45 },
  K:  { name: 'kalium',   z: 19, m: 39.098 },
  Ca: { name: 'kalsium',  z: 20, m: 40.078 },
  Mn: { name: 'mangaani', z: 25, m: 54.938 },
  Fe: { name: 'rauta',    z: 26, m: 55.845 },
  Cu: { name: 'kupari',   z: 29, m: 63.546 },
  Zn: { name: 'sinkki',   z: 30, m: 65.38 },
  Ag: { name: 'hopea',    z: 47, m: 107.868 },
  Ba: { name: 'barium',   z: 56, m: 137.327 }
};

// [tunnus, nimi, arkinimi, kaava, tyyppi M/I/V, varoitusmerkki, tietoisku]
const RAW = [
  ['A1','vesi','','H2O','M','','Noin kaksi kolmasosaa ihmisen massasta on vettä.'],
  ['A2','hiilidioksidi','','CO2','M','','Kuplat limsassa ovat hiilidioksidia.'],
  ['A3','ammoniakki','','NH3','M','corrosive','Ammoniakista valmistetaan suurin osa typpilannoitteista.'],
  ['A4','metaani','','CH4','M','flame','Maakaasu ja biokaasu ovat pääosin metaania.'],
  ['A5','vetykloridi','vedessä suolahappo','HCl','M','corrosive','Mahalaukun neste sisältää suolahappoa.'],
  ['A6','hiilimonoksidi','häkä','CO','M','toxic','Häkä on hajutonta. Siksi kodeissa käytetään häkävaroitinta.'],
  ['A7','rikkidioksidi','','SO2','M','toxic','Rikkidioksidia käytetään viinin säilöntään.'],
  ['A8','vetyperoksidi','','H2O2','M','oxidizer','Laimealla vetyperoksidilla on vaalennettu hiuksia.'],
  ['A9','natriumkloridi','ruokasuola','NaCl','I','','Meriveden suolasta suurin osa on natriumkloridia.'],
  ['A10','kaliumkloridi','','KCl','I','','Mineraalisuolassa osa ruokasuolasta on vaihdettu kaliumkloridiin.'],
  ['A11','natriumfluoridi','','NaF','I','toxic','Hammastahnassa on pieni määrä fluoridia suojaamassa kiillettä.'],
  ['A12','magnesiumoksidi','','MgO','I','','Palava magnesium jättää jälkeensä valkoista magnesiumoksidia.'],
  ['A13','kalsiumoksidi','poltettu kalkki','CaO','I','corrosive','Poltettua kalkkia saadaan kuumentamalla kalkkikiveä.'],
  ['A14','piidioksidi','kvartsi','SiO2','V','','Hiekka on suureksi osaksi kvartsia, ja siitä tehdään lasia.'],
  ['B15','kalsiumkloridi','','CaCl2','I','irritant','Kalsiumkloridi sitoo pölyä sorateillä.'],
  ['B16','magnesiumkloridi','','MgCl2','I','','Magnesiumkloridia saadaan merivedestä.'],
  ['B17','sinkkikloridi','','ZnCl2','I','corrosive','Sinkkikloridia käytetään juotosnesteissä.'],
  ['B18','alumiinikloridi','','AlCl3','I','corrosive','Alumiinikloridi auttaa kemistejä monen reaktion käynnistämisessä.'],
  ['B19','rauta(III)kloridi','','FeCl3','I','corrosive','Rauta(III)kloridilla syövytetään piirilevyjä.'],
  ['B20','hopeakloridi','','AgCl','I','','Hopeakloridi tummuu valossa. Siihen perustui vanha valokuvaus.'],
  ['B21','kupari(II)oksidi','','CuO','I','irritant','Musta kupari(II)oksidi värjää keramiikkalasitteita.'],
  ['B22','sinkkioksidi','','ZnO','I','','Sinkkioksidia on monissa aurinkovoiteissa.'],
  ['B23','rauta(III)oksidi','','Fe2O3','I','','Punamultamaalin punainen väri tulee rautaoksidista.'],
  ['B24','alumiinioksidi','','Al2O3','I','','Rubiini ja safiiri ovat alumiinioksidikiteitä.'],
  ['B25','natriumhydroksidi','','NaOH','I','corrosive','Saippuaa keitetään natriumhydroksidin avulla.'],
  ['B26','kaliumhydroksidi','','KOH','I','corrosive','Pehmeät suovat valmistetaan kaliumhydroksidista.'],
  ['B27','eteeni','','C2H4','M','flame','Eteeni saa banaanit kypsymään.'],
  ['B28','etaani','','C2H6','M','flame','Etaania on pieni määrä maakaasussa.'],
  ['B29','propaani','','C3H8','M','flame','Retkikeittimen kaasu on usein propaania.'],
  ['C30','natriumvetykarbonaatti','ruokasooda','NaHCO3','I','','Ruokasooda kohottaa taikinaa vapauttamalla hiilidioksidia.'],
  ['C31','natriumkarbonaatti','sooda','Na2CO3','I','irritant','Soodaa käytetään lasin valmistuksessa.'],
  ['C32','kalsiumkarbonaatti','kalkkikivi, liitu','CaCO3','I','','Simpukankuoret ovat pääosin kalsiumkarbonaattia.'],
  ['C33','natriumsulfaatti','','Na2SO4','I','','Natriumsulfaattia käytetään pesuaineissa ja selluteollisuudessa.'],
  ['C34','kupari(II)sulfaatti','','CuSO4','I','irritant','Vedetön kuparisulfaatti on vaaleaa. Vesi muuttaa sen siniseksi.'],
  ['C35','bariumsulfaatti','','BaSO4','I','','Niukkaliukoista bariumsulfaattia käytetään röntgenkuvauksessa.'],
  ['C36','bariumkloridi','','BaCl2','I','toxic','Bariumkloridiliuoksella tutkitaan, onko näytteessä sulfaatteja.'],
  ['C37','kaliumnitraatti','salpietari','KNO3','I','oxidizer','Salpietari on tärkeä lannoite.'],
  ['C38','hopeanitraatti','','AgNO3','I','corrosive','Hopeanitraatti paljastaa kloridit valkoisena sakkana.'],
  ['C39','kaliumpermanganaatti','','KMnO4','I','oxidizer','Muutama kide värjää veden syvän violetiksi.'],
  ['C40','ammoniumkloridi','salmiakki','NH4Cl','I','irritant','Salmiakkikarkin maku tulee ammoniumkloridista.'],
  ['C41','typpihappo','','HNO3','M','corrosive','Typpihappoa tarvitaan lannoitteiden valmistuksessa.'],
  ['C42','rikkihappo','','H2SO4','M','corrosive','Auton lyijyakussa on laimeaa rikkihappoa.'],
  ['C43','fosforihappo','','H3PO4','M','corrosive','Kolajuomien kirpeys tulee osin fosforihaposta.'],
  ['C44','etanoli','','C2H5OH','M','flame','Etanolia syntyy, kun hiiva käyttää sokeria.'],
  ['C45','etikkahappo','etaanihappo','CH3COOH','M','corrosive','Ruokaetikka on laimeaa etikkahappoa.'],
  ['C46','glukoosi','rypälesokeri','C6H12O6','M','','Aivot saavat energiaa ennen kaikkea glukoosista.'],
  ['C47','sakkaroosi','ruokosokeri','C12H22O11','M','','Tavallinen pöytäsokeri on sakkaroosia.'],
  ['D48','kalsiumhydroksidi','sammutettu kalkki','Ca(OH)2','I','corrosive','Kalkkivesi samenee, kun siihen puhaltaa.'],
  ['D49','magnesiumhydroksidi','','Mg(OH)2','I','','Magnesiumhydroksidia on närästyslääkkeissä.'],
  ['D50','alumiinihydroksidi','','Al(OH)3','I','','Alumiinihydroksidista valmistetaan alumiinioksidia.'],
  ['D51','kupari(II)hydroksidi','','Cu(OH)2','I','irritant','Kupari(II)hydroksidi saostuu sinisenä hyytelönä.'],
  ['D52','kalsiumnitraatti','','Ca(NO3)2','I','oxidizer','Kasvihuoneissa kalsiumnitraatti antaa sekä kalsiumia että typpeä.'],
  ['D53','ammoniumsulfaatti','','(NH4)2SO4','I','','Ammoniumsulfaatti on yleinen lannoite.'],
  ['D54','alumiinisulfaatti','','Al2(SO4)3','I','irritant','Vesilaitoksilla alumiinisulfaatti saa lian painumaan pohjaan.'],
  ['D55','kalsiumfosfaatti','','Ca3(PO4)2','I','','Luiden ja hampaiden kova aine on sukua kalsiumfosfaatille.'],
  ['D56','sitruunahappo','','C6H8O7','M','irritant','Sitruunan happamuus tulee sitruunahaposta.'],
  ['D57','asetyylisalisyylihappo','','C9H8O4','M','irritant','Tunnettu särkylääkeaine. Lääkkeet ottaa vain aikuisen ohjeella.'],
  ['D58','kipsi','kalsiumsulfaattidihydraatti','CaSO4.2H2O','I','','Kipsilevyn sisällä on kipsiä, johon on sitoutunut vettä.'],
  ['D59','kuparisulfaattipentahydraatti','sininen vihtrilli','CuSO4.5H2O','I','irritant','Siniset kiteet sisältävät viisi vesimolekyyliä kaavayksikköä kohti.'],
  ['D60','magnesiumsulfaattiheptahydraatti','karvassuola','MgSO4.7H2O','I','','Karvassuolaa lisätään joskus kylpyveteen.'],
  ['D61','natriumkarbonaattidekahydraatti','kidesooda','Na2CO3.10H2O','I','irritant','Kidesoodan massasta yli puolet on kidevettä.']
];

export const COMPOUNDS = RAW.map(([id, name, alias, formula, type, hazard, fact]) =>
  ({ id, group: id[0], name, alias, formula, type, hazard, fact }));
export const byFormula = Object.fromEntries(COMPOUNDS.map(c => [c.formula, c]));

export const GROUPS = { A: 'Helppo', B: 'Perus', C: 'Keskitaso', D: 'Vaikea' };

// Reaktiot 1–23. Kertoimet ovat pienimmät kokonaisluvut.
export const REACTIONS = [
  '2 H2 + O2 > 2 H2O', '2 Mg + O2 > 2 MgO', '2 CO + O2 > 2 CO2', 'N2 + 3 H2 > 2 NH3', '2 H2O2 > 2 H2O + O2',
  'CH4 + 2 O2 > CO2 + 2 H2O', 'Zn + 2 HCl > ZnCl2 + H2', '4 Al + 3 O2 > 2 Al2O3', '4 Fe + 3 O2 > 2 Fe2O3',
  'C2H4 + 3 O2 > 2 CO2 + 2 H2O', 'C3H8 + 5 O2 > 3 CO2 + 4 H2O', 'C2H5OH + 3 O2 > 2 CO2 + 3 H2O',
  '2 NaHCO3 > Na2CO3 + H2O + CO2', 'CaCO3 + 2 HCl > CaCl2 + H2O + CO2', 'Mg(OH)2 + 2 HCl > MgCl2 + 2 H2O',
  'Al(OH)3 + 3 HCl > AlCl3 + 3 H2O', '2 NaOH + H2SO4 > Na2SO4 + 2 H2O', 'CuSO4 + 2 NaOH > Cu(OH)2 + Na2SO4',
  'BaCl2 + Na2SO4 > BaSO4 + 2 NaCl', 'Fe2O3 + 3 CO > 2 Fe + 3 CO2', 'C6H12O6 > 2 C2H5OH + 2 CO2',
  'C6H12O6 + 6 O2 > 6 CO2 + 6 H2O', '2 C2H6 + 7 O2 > 4 CO2 + 6 H2O'
].map((s, i) => {
  const side = t => t.split(' + ').map(x => {
    const m = x.trim().match(/^(\d+) (.+)$/);
    return m ? { k: +m[1], f: m[2] } : { k: 1, f: x.trim() };
  });
  const [l, r] = s.split(' > ');
  return { n: i + 1, left: side(l), right: side(r), level: i < 7 ? 1 : i < 16 ? 2 : 3,
    note: i === 8 ? 'Yksinkertaistettu malli ruostumisesta.' : '' };
});

export const TYPES = {
  T0: { name: 'Kaavan lukeminen', short: 'Atomit kaavassa', title: 'Kaavat' },
  T1: { name: 'Moolimassa', short: 'M', title: 'Moolimassa' },
  T2: { name: 'Reaktioyhtälön tasapainotus', short: 'Kertoimet', title: 'Tasapainotus' },
  T3: { name: 'Ainemäärä massasta', short: 'n = m / M', title: 'Ainemäärä' },
  T4: { name: 'Massa ainemäärästä', short: 'm = n · M', title: 'Massa' },
  T5a:{ name: 'Konsentraatio', short: 'c = n / V', title: 'Konsentraatio' },
  T5b:{ name: 'Punnittava massa liuokseen', short: 'm = c · V · M', title: 'Liuoksen massa' },
  T6: { name: 'Massaprosentti', short: 'osuus / koko', title: 'Massaprosentti' },
  T7: { name: 'Stoikiometria', short: 'massasta massaan', title: 'Stoikiometria' }
};
export const LEVELS = ['', 'Helppo', 'Keskitaso', 'Vaikea'];

// only rajaa tehtävän tarinaan sopivat aineet (f), alkuaineet (el) tai reaktiot (rx).
const q = (title, type, level, prof, only) => ({ title, type, level, prof, only });

// Näistä piirretään massaprosenttitehtävään lannoitesäkki, muista purkki.
export const FERTILIZERS = ['KCl', 'KNO3', 'NH4Cl', '(NH4)2SO4', 'Ca(NO3)2', 'Ca3(PO4)2', 'MgSO4.7H2O', 'CaSO4.2H2O', 'CaCO3', 'CaO', 'MgO', 'CuO', 'ZnO', 'CuSO4', 'CuSO4.5H2O'];
const BRACKETS = ['Ca(OH)2', 'Mg(OH)2', 'Al(OH)3', 'Cu(OH)2', 'Ca(NO3)2', '(NH4)2SO4', 'Al2(SO4)3', 'Ca3(PO4)2'];
const HYDRATES = ['CaSO4.2H2O', 'CuSO4.5H2O', 'MgSO4.7H2O', 'Na2CO3.10H2O'];
const METAL_SHELF = ['NaCl', 'KCl', 'NaF', 'MgO', 'CaO', 'CaCl2', 'MgCl2', 'ZnCl2', 'AlCl3', 'FeCl3', 'AgCl', 'CuO', 'ZnO', 'Fe2O3', 'Al2O3', 'NaOH', 'KOH'];
const lab = (title, labId, prof) => ({ title, lab: labId, prof });

export const CHAPTERS = [
  { name: 'Ensimmäinen työpäivä', deep: false, needs: [], tasks: [
    lab('Professorin seonnut näyte', 'M05', 'Tarvitsen tuon näytteen osat erilleen. Vettäkin taisi olla jossakin.'),
    lab('Suola takaisin', 'M06', 'Niin, tarvitsenkin siitä nimenomaan suolan talteen.'),
    q('Atomit etiketissä', 'T0', 1, 'Laskin atomeja. Sitten unohdin, missä olin.'),
    q('Pienet numerot', 'T0', 2, 'Kaavoissa on pieniä numeroita. Ne lienevät tärkeitä.'),
    q('Sulut kaavassa', 'T0', 3, 'Joku on piirtänyt sulkuja etiketteihin. Ehkä minä.', { f: BRACKETS })] },
  { name: 'Irronneet etiketit', deep: false, needs: [1], tasks: [
    q('Ensimmäinen etiketti', 'T1', 1, 'Liima ei pitänyt. Tai sitten unohdin liiman.'),
    q('Metallihylly', 'T1', 1, 'Tämä purkki on painava. Kuinka painava mooli on?', { f: METAL_SHELF }),
    q('Haalistunut etiketti', 'T1', 2, 'Aurinko on haalistanut tämän. Vain kaava näkyy.'),
    q('Sulut ja kidevesi', 'T1', 3, 'Nämä ovat hankalia. Siksi jätin ne viimeiseksi.', { f: [...BRACKETS, ...HYDRATES] }),
    lab('Kolme ainetta sekaisin', 'RAUTA', 'Pudotin rautajauheen hiekan ja suolan sekaan. Vahingossa, tietysti.')] },
  { name: 'Kastuneet reseptit', deep: false, needs: [2], tasks: [
    q('Märkä lappu', 'T2', 1, 'Kertoimet olivat tässä vielä aamulla.'),
    q('Toinen lappu', 'T2', 1, 'Tämäkin kastui. Kahvia, luulen.'),
    q('Happoa ja emästä', 'T2', 2, 'Tässä reseptissä on kaksi vaihetta. Vai oliko niitä neljä ainetta?', { rx: [14, 15, 16] }),
    q('Palamisreseptit', 'T2', 2, 'Poltin vahingossa reunat. Sopii aiheeseen.', { rx: [8, 10, 11, 12] }),
    q('Vaikein resepti', 'T2', 3, 'Tämän kirjoitin vasemmalla kädellä.')] },
  { name: 'Moolikellari', deep: true, needs: [3], tasks: [
    q('Punnitut purkit', 'T3', 1, 'Punnitsin kaiken. En vain muista, kuinka monta moolia se oli.'),
    q('Vaaka valmiina', 'T4', 1, 'Tarvitsen tietyn ainemäärän. Vaaka näyttää vain grammoja.'),
    q('Kellarin keskihylly', 'T3', 2, 'Täällä on pimeää. Onneksi vaaka näkyy.'),
    q('Tarkka punnitus', 'T4', 2, 'Punnitse huolella. Viimeksi aivastin vaa’alle.'),
    q('Kellarin perimmäinen nurkka', 'T3', 3, 'Nämä purkit ovat olleet täällä kauemmin kuin minä.')] },
  { name: 'Liuoshylly', deep: true, needs: [4], tasks: [
    q('Laimea vai väkevä', 'T5a', 1, 'Laimea, väkevä… jompikumpi se oli.'),
    q('Pullojen merkinnät', 'T5a', 2, 'Kirjoitin pulloihin vain ”liuos”. Se oli optimistista.'),
    q('Uusi liuos', 'T5b', 1, 'Tarvitsen liuosta. Aine on kuivaa, ja vettä on hanassa.'),
    q('Mittapullon aika', 'T5b', 2, 'Mittapullossa on viiva. Se on kuulemma tärkeä.'),
    lab('Valmista sininen liuos', 'LIUOS', 'Tarvitsen 250 ml sinistä liuosta, 0,200 mol/l. Ihan täsmälleen.')] },
  { name: 'Lannoitepussin arvoitus', deep: false, needs: [3], tasks: [
    q('Ensimmäinen pussi', 'T6', 1, 'Kasvit haluavat typpeä. Mutta kuinka paljon?', { f: ['KNO3', 'NH4Cl', '(NH4)2SO4', 'Ca(NO3)2'], el: ['N'] }),
    q('Mineraalien osuudet', 'T6', 1, 'Pussin kyljessä lukee prosentteja. Ne ovat kuluneet pois.', { f: ['KCl', 'CaO', 'MgO', 'CaCO3', 'CuO', 'ZnO'], el: ['K', 'Ca', 'Mg', 'Cu', 'Zn'] }),
    q('Kasvihuoneen aineet', 'T6', 2, 'Tomaatit katsovat minua vaativasti.', { f: ['KNO3', 'NH4Cl', 'Ca(NO3)2', '(NH4)2SO4', 'CaCO3'], el: ['N', 'K', 'Ca'] }),
    q('Kidevesi mukana', 'T6', 3, 'Osa massasta on vettä. Vaikka aine näyttää kuivalta.', { f: HYDRATES }),
    q('Paras lannoite', 'T6', 3, 'Vertailen pusseja. Laskukone on hukassa, sinä et.', { f: ['(NH4)2SO4', 'Ca(NO3)2', 'Ca3(PO4)2', 'KNO3', 'NH4Cl'], el: ['N', 'P', 'K'] })] },
  { name: 'Professorin suuri koe', deep: true, needs: [5, 6], tasks: [
    q('Harjoituspoltto', 'T7', 1, 'Nyt ei saa mennä mikään vikaan.', { rx: [1, 2, 3, 6] }),
    q('Toinen vaihe', 'T7', 2, 'Kuinka paljon tuotetta saamme? Ennustetaan ensin.'),
    q('Vaativa vaihe', 'T7', 3, 'Tämä vaihe on se, jota pelkäsin.'),
    q('Kertaus ennen koetta', 'MIX', 2, 'Kerrataan kaikki. Minäkin kuuntelen.'),
    lab('Sinisten kiteiden koe', 'FINAALI', 'Suuri koe: puhtaita sinisiä kiteitä. Näytteessä on valitettavasti hiekkaa.')] }
];

export const TRACKS = [
  ['fs876602', 'Respectable Chartered Accountancy', 'DontCallMeTwinky', 'CC0 1.0'],
  ['fs840648', 'Joyful Game Loop - Kitty Yarn Play', 'Venus17', 'CC0 1.0'],
  ['fs744849', 'Classical Victorian Violin Waltz', 'humanoide9000', 'CC BY 4.0'],
  ['fs607233', 'Hard Choice (String Pizzicato)', 'younoise', 'CC0 1.0'],
  ['fs735624', 'Sierra Serenade', 'city11', 'CC0 1.0'],
  ['fs859607', 'Sleepy Upright Piano Seamless Loop', 'blankie.rest', 'CC0 1.0'],
  ['fs639933', 'Blue Sky', 'Sergmusic', 'CC0 1.0']
].map(([id, title, author, licence]) => ({ id, title, author, licence,
  licenceUrl: licence === 'CC0 1.0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : 'https://creativecommons.org/licenses/by/4.0/',
  source: 'https://freesound.org/s/' + id.slice(2) + '/', file: '../soundtrack/' + id + '.mp3' }));
