'use strict';
/* Little Helper: content. Positions live in world.js (made by art/world.py); this file says who, what and why. */
(function () {
  const LH = window.LH = window.LH || {};
  LH.VERSION = '1.0.0';
  LH.PRODUCT = 'com.veijofiskaali.littlehelper.fullunlock';

  /* villagers: cell = [sheet, column] */
  LH.PEOPLE = {
    rosa: { cell: ['people1', 0], region: 'village', voice: 'af_bella', thanks: 'Oh, thank you, thank you! You are a wonderful helper!' },
    otis: { cell: ['people1', 1], region: 'village', voice: 'bm_george', thanks: 'Ho ho! Thank you, my little friend!' },
    pia: { cell: ['people1', 2], region: 'village', voice: 'af_sky', thanks: 'Yay! Thank you so much!' },
    bo: { cell: ['people1', 3], region: 'village', voice: 'am_michael', thanks: 'Great work! Thank you!' },
    mina: { cell: ['people2', 0], region: 'village', voice: 'bf_emma', thanks: 'How lovely! Thank you, dear!' },
    bea: { cell: ['people2', 1], region: 'meadow', voice: 'af_sarah', thanks: 'Buzz, buzz, hooray! Thank you!' },
    sami: { cell: ['people2', 2], region: 'meadow', voice: 'am_puck', thanks: 'You did it! Thank you!' },
    finn: { cell: ['people2', 3], region: 'river', voice: 'bm_lewis', thanks: 'Splendid! Thank you, little sailor!' },
    molly: { cell: ['people3', 0], region: 'river', voice: 'bf_isabella', thanks: 'Oh, how kind you are! Thank you!' },
    ravi: { cell: ['people3', 1], region: 'forest', voice: 'am_fenrir', thanks: 'Well done, little ranger! Thank you!' },
    juniper: { cell: ['people3', 2], region: 'forest', voice: 'bf_alice', thanks: 'Bless you, sweet child! Thank you!' },
    greta: { cell: ['people3', 3], region: 'farm', voice: 'af_kore', thanks: 'Yee-haw! Thank you, helper!' },
    tom: { cell: ['people4', 0], region: 'farm', voice: 'am_liam', thanks: 'Wow, awesome! Thanks a lot!' },
    lumi: { cell: ['people4', 1], region: 'islands', voice: 'bf_lily', thanks: 'You shine like my lighthouse! Thank you!' },
    coral: { cell: ['people4', 2], region: 'islands', voice: 'af_aoede', thanks: 'Ahoy! Thank you, brave helper!' },
    kai: { cell: ['people4', 3], region: 'islands', voice: 'am_eric', thanks: 'Super cool! Thank you, friend!' }
  };

  /* baby animals: cell = [sheet, column], size in world units, sound = own voice */
  LH.ANIMALS = {
    kitten: { cell: ['animals1', 0], name: 'kitten', size: 74 }, puppy: { cell: ['animals1', 1], name: 'puppy', size: 82 },
    bunny: { cell: ['animals1', 2], name: 'bunny', size: 78 }, lamb: { cell: ['animals1', 3], name: 'lamb', size: 86 },
    hedgehog: { cell: ['animals1', 4], name: 'hedgehog', size: 64 }, duckling: { cell: ['animals1', 5], name: 'duckling', size: 64 },
    otter: { cell: ['animals2', 0], name: 'otter', size: 78 }, beaver: { cell: ['animals2', 1], name: 'beaver', size: 76 },
    owlet: { cell: ['animals2', 2], name: 'little owl', size: 68 }, fawn: { cell: ['animals2', 3], name: 'fawn', size: 96 },
    fox: { cell: ['animals2', 4], name: 'fox cub', size: 82 }, bear: { cell: ['animals2', 5], name: 'bear cub', size: 92 },
    chick: { cell: ['animals3', 0], name: 'chick', size: 58 }, foal: { cell: ['animals3', 1], name: 'foal', size: 104 },
    piglet: { cell: ['animals3', 2], name: 'piglet', size: 76 }, turtle: { cell: ['animals3', 3], name: 'baby turtle', size: 72 },
    puffin: { cell: ['animals3', 4], name: 'puffin', size: 70 }, seal: { cell: ['animals3', 5], name: 'baby seal', size: 84 }
  };

  /* things to carry; index in the items sheet, `say` = "Let's get ..." */
  const it = function (i, say) { return { i: i, say: say }; };
  LH.ITEMS = {
    apple: it(0, 'an apple'), carrot: it(1, 'a carrot'), fish: it(2, 'a fish'), milk: it(3, 'some milk'), biscuit: it(4, 'a biscuit'), hay: it(5, 'some hay'),
    bread: it(6, 'some bread'), berries: it(7, 'some berries'), honey: it(8, 'some honey'), twig: it(9, 'a leafy twig'), corn: it(10, 'some corn'), seaweed: it(11, 'some seaweed'),
    poppy: it(12, 'red flowers'), cornflower: it(13, 'blue flowers'), lily: it(14, 'water lilies'), mushroom: it(15, 'mushrooms'), shell: it(16, 'sea shells'), egg: it(17, 'eggs'),
    parcel: it(18, 'the parcel'), wool: it(19, 'the wool'), flour: it(20, 'the flour'), jam: it(21, 'the jam'), milkcan: it(22, 'the milk can'), bottle: it(23, 'the bottle letter')
  };

  LH.REGIONS = ['village', 'meadow', 'river', 'forest', 'farm', 'islands'];

  /* upgrades in the shop, in the recommended order. i = index in the shop sheet */
  LH.UPGRADES = [
    { id: 'boots', i: 0, price: 8, opens: 'meadow', say: 'Red boots! Now you run fast, and you can splash through the mud!' },
    { id: 'kit', i: 3, price: 20, opens: 'river', needs: 'boots', say: 'A bridge kit! Now you can mend the big bridge!' },
    { id: 'basket', i: 1, price: 15, say: 'A big basket! Now you can carry lots and lots!' },
    { id: 'lantern', i: 2, price: 25, opens: 'forest', needs: 'boots', say: 'A lantern! Now the dark forest will be bright and cosy!' },
    { id: 'tractor', i: 4, price: 35, opens: 'farm', needs: 'boots', say: 'A tractor! Brum, brum! It can pull heavy logs!' },
    { id: 'boat', i: 5, price: 42, opens: 'islands', needs: 'kit', say: 'A boat! Now you can sail to the islands!' }
  ];
  /* gates: need = upgrade, act = something the child does there once */
  LH.GATES = {
    meadow: { need: 'boots', paid: true, say: 'Oh, so much mud! We need boots.' },
    river: { need: 'kit', act: 'hammer', paid: true, say: 'The bridge is broken! We need a bridge kit.' },
    forest: { need: 'lantern', paid: true, say: 'It is very dark in there! We need a lantern.' },
    farm: { need: 'tractor', act: 'pull', paid: true, say: 'Heavy logs! We need a tractor.' },
    islands: { need: 'boat', paid: true, say: 'Look, islands! We need a boat.' }
  };

  /* jobs. Rescue: at = hiding place, food. Collect: item, n. Deliver: from giver to `to`. Fix: thing. */
  const J = LH.JOBS = [];
  const rescue = function (id, who, animal, food, coins, say) { J.push({ id: id, type: 'rescue', who: who, animal: animal, item: food, n: 1, coins: coins, say: say }); };
  const collect = function (id, who, item, n, coins, say) { J.push({ id: id, type: 'collect', who: who, item: item, n: n, coins: coins, big: n > 3, say: say }); };
  const deliver = function (id, who, to, item, coins, say) { J.push({ id: id, type: 'deliver', who: who, to: to, item: item, n: 1, coins: coins, say: say }); };
  const fix = function (id, who, thing, coins, say) { J.push({ id: id, type: 'fix', who: who, thing: thing, coins: coins, say: say }); };

  rescue('v1', 'rosa', 'kitten', 'milk', 4, 'Oh dear! The wind blew my kitten away. Please bring some milk and find my kitten!');
  collect('v2', 'rosa', 'apple', 3, 3, 'I am baking an apple pie. Can you pick three apples?');
  deliver('v3', 'pia', 'otis', 'parcel', 3, 'I have a parcel for Grandpa Otis. Can you take it to him?');
  fix('v4', 'otis', 'swing', 4, 'My old swing is broken. Can you fix it?');
  rescue('v5', 'otis', 'puppy', 'biscuit', 4, 'My puppy is lost! Puppies love biscuits. Can you find him?');
  collect('v6', 'mina', 'poppy', 3, 3, 'My shop needs some colour. Can you pick three red flowers?');
  fix('v7', 'pia', 'mailbox', 4, 'Oh no, the mailbox fell over! Can you fix it?');
  deliver('v8', 'rosa', 'bo', 'bread', 3, 'Bo the builder is hungry. Can you bring him this bread?');
  fix('v9', 'bo', 'fence', 4, 'My fence is broken. Can you fix it with a hammer?');

  collect('m1', 'bea', 'cornflower', 3, 4, 'My bees love blue flowers. Can you pick three?');
  rescue('m2', 'sami', 'lamb', 'hay', 4, 'Baa! My little lamb is lost. Bring some hay and find my lamb!');
  fix('m3', 'bea', 'beehive', 4, 'The wind broke the house of my bees. Can you fix it?');
  rescue('m4', 'bea', 'bunny', 'carrot', 4, 'A little bunny is lost. Bunnies love carrots! Can you find her?');
  deliver('m5', 'bea', 'rosa', 'honey', 4, 'Rosa needs honey for her cakes. Can you take it to the bakery?');
  rescue('m6', 'sami', 'hedgehog', 'apple', 4, 'A tiny hedgehog is lost. Hedgehogs like apples. Can you find him?');
  deliver('m7', 'sami', 'mina', 'wool', 4, 'This soft wool is for Mina at the shop. Can you bring it to her?');

  rescue('r1', 'molly', 'duckling', 'bread', 4, 'Quack, quack! My duckling is lost. Bring some bread and find her!');
  collect('r2', 'molly', 'lily', 3, 4, 'Water lilies are so pretty! Can you pick three for me?');
  fix('r3', 'finn', 'rowboat', 5, 'There is a hole in my little boat! Can you fix it?');
  rescue('r4', 'finn', 'otter', 'fish', 5, 'The baby otter is lost. Otters love fish! Can you find him?');
  rescue('r5', 'molly', 'beaver', 'twig', 5, 'The little beaver is lost. Beavers munch on twigs. Can you find her?');
  deliver('r6', 'molly', 'rosa', 'flour', 4, 'Rosa needs flour for her bread. Can you take it to the bakery?');

  collect('f1', 'juniper', 'mushroom', 3, 4, 'I am cooking mushroom soup. Can you pick three mushrooms?');
  rescue('f2', 'ravi', 'owlet', 'berries', 5, 'Hoo, hoo! A little owl is lost. Bring some berries and find her!');
  fix('f3', 'ravi', 'birdhouse', 4, 'The birds have lost their home. Can you fix the birdhouse?');
  rescue('f4', 'ravi', 'fawn', 'apple', 5, 'The little fawn is lost in the forest. Fawns like apples. Can you find him?');
  rescue('f5', 'juniper', 'fox', 'berries', 5, 'My fox cub is lost! He loves berries. Can you find him?');
  deliver('f6', 'juniper', 'otis', 'jam', 4, 'I made jam for Otis. Can you take it to him?');
  rescue('f7', 'ravi', 'bear', 'honey', 5, 'A bear cub is lost! Bears love honey. Can you find her?');

  rescue('a1', 'greta', 'chick', 'corn', 5, 'Cheep, cheep! My little chick is lost. Bring some corn and find her!');
  collect('a2', 'greta', 'egg', 3, 4, 'The hens have laid eggs! Can you collect three?');
  fix('a3', 'tom', 'scarecrow', 5, 'My scarecrow fell over! Can you fix him?');
  rescue('a4', 'greta', 'foal', 'carrot', 5, 'My baby horse is lost. She loves carrots! Can you find her?');
  rescue('a5', 'tom', 'piglet', 'corn', 5, 'Oink, oink! My piglet is lost. He loves corn. Can you find him?');
  collect('a6', 'tom', 'carrot', 5, 5, 'The carrots are ready! Can you pick five? You need a big basket!');
  deliver('a7', 'greta', 'mina', 'milkcan', 4, 'Fresh milk for the shop! Can you bring it to Mina?');

  rescue('i1', 'coral', 'turtle', 'seaweed', 5, 'Ahoy! A baby turtle is lost. Turtles love seaweed. Can you find him?');
  collect('i2', 'coral', 'shell', 5, 5, 'I love sea shells! Can you find five? You need a big basket!');
  fix('i3', 'lumi', 'lighthouse', 5, 'My lighthouse is dark! Can you fix the lamp?');
  rescue('i4', 'lumi', 'puffin', 'fish', 5, 'A little puffin is lost. Puffins love fish. Can you find her?');
  rescue('i5', 'kai', 'seal', 'fish', 5, 'A baby seal is lost! Seals love fish. Can you find him?');
  fix('i6', 'kai', 'parasol', 5, 'The wind broke my beach umbrella. Can you fix it?');
  deliver('i7', 'lumi', 'pia', 'bottle', 5, 'I found a letter in a bottle! Can you take it to Pia at the post office?');
  J.forEach(function (j) { j.region = LH.PEOPLE[j.who].region; });

  /* narrator */
  LH.SAY = {
    welcome: 'Hello, little helper! Come and play!', choose: 'Who do you want to be?',
    intro1: 'This is our happy village. So many baby animals live here!', intro2: 'Whoosh! One day, a big wind blew the baby animals away!', intro3: 'Let\'s find them, and bring them home!',
    arrow: 'Follow the golden arrow!', talk: 'Say hello! Tap the big button.', follow: 'Yummy! Now it follows you. Let\'s go home!', bring: 'Let\'s bring it over!',
    toolbox: 'First, get the toolbox!', hammer: 'Tap, tap, tap with the hammer!', fixed: 'Hooray! It is as good as new!', all: 'You have them all! Let\'s bring them back!',
    shop: 'Welcome to my shop! What would you like?', more: 'We need more coins. Let\'s help our friends!', canbuy: 'You have lots of coins! Let\'s go to the shop!', basket: 'We need a big basket for that. Let\'s visit the shop!',
    star: 'You got a star!', home: 'Back to the village!', bridge: 'The bridge is fixed! Let\'s explore!', logs: 'Brum! The road is open!', sail: 'Splash! Let\'s sail!', forest: 'The lantern shines so bright!', mud: 'Splish, splash!',
    gate: 'There is so much more to explore! Ask a grown-up.', freeend: 'You helped everyone in the village! Great job!', unlocked: 'Hooray! The whole world is open!',
    parade: 'You found all the baby animals! Let\'s have a big parade!', theend: 'Thank you, little helper! You are our hero!', bonus: 'Can you help me again?', hello: 'Hello! Nice to see you!'
  };
  LH.animalLine = function (a) { return 'Let\'s find the ' + LH.ANIMALS[a].name + '!'; };
  LH.itemLine = function (k) { return 'Let\'s get ' + LH.ITEMS[k].say + '!'; };
})();
