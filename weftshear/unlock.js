/* Weftshear itch.io pilot: full-game unlock (levels 19-72).
   iOS 12 Safari compatible (ES5). Codes are checked in the browser against salted
   SHA-256 hashes; the plain codes are never stored in the game. */
(function () {
  'use strict';
  /* Placeholder until the Payhip product exists. Replace with the Payhip product URL. */
  /* ==== PURCHASE LINK (change here only) =========================================
     The unlock code is sold as a paid extra on the game's itch.io page. */
  var PURCHASE_URL = 'https://llorakh.itch.io/weftshear';
  /* ============================================================================== */
  var FREE_LAST = 18;
  var STORE_KEY = 'weftshear_full_unlock_v1';
  var SALT = 'weftshear-itch-v1:4d49df8c6f1162b40d6e1295f5fd4842';
  var HASHES = ["0318a7713dc6f64cb461f064689fa2f2e6152b359fe493fc25675811a3e2b731", "034e54e8b85907e7bc817c388e9c351ba1b510c7a0f28df59b5065b64c840bdd", "054d6f07837366fc2efba3988b753f5e71b577f1478347c5612c779a71f66c21", "06cc6180f89747bc2dcab8542d4e294d7bc9e28d3637f93ee3227288bfe82578", "085c7a69a9c44bb9b33ece6f375ab1d76c3e40127b43ff6d8153619e1f02dd93", "09c5355ded3de548bd11cc07b2a423e463d1ca9930efd8c42cdb2cd4b9a5e51a", "0f15764696ad1f731dadd28efd7ec96b942e3f288b043a32d9c90abf73a7764b", "10380c4d7c43b10c9f823e79f6cb706665898c6afa5c50c1564420b2bc3d676d", "1076cd665c6869a3fb7355cce5979e571b4a5874ad0f97b6a1314776cd4dd4f0", "1292be88495583bbd34532ee8b86b6eb9cc71092a18ca47fca968bb729f4612d", "133385aa38a134aacf89a23b3f831ede2961df3c2a8422131924d68ba0f96c0e", "1344dfca69bf77ae64628ff633bc98e9097003593c1f93f4229504ecf14f9ca7", "13bb44404ddc09531fecbe5a27ca20d32d779b86fd45eee33ce80d8321cf7074", "1741940c11bb612af81e5226e36c862de63123128d5d7d439a17e06455b1bcbd", "180ac1d5858e93b77cbe377c1052219274d9246468149f56b3dfbb8dd7c04955", "19d53b23b7955f5313500e1dcc22f4980bb6e8505a7f43a74031f34d274e8ffc", "1a71686939f2a5789ed210116f1b1329754e94b9f0d1f8bbfc246a294c6df963", "1d3e59b9c9c57678d0f3988e30364fd98af0f61ac80962f9437d3161dd236c10", "1f6077d6748fcdc91fb57acf839af58f412c273b0740ff32bf8d3a8efa963898", "2103a0762d33c6abdbf2bd7c6cd317f249c5c1bfd6fe11c1c39b46983d2b6091", "21e7473be91b46f54242501aaa317e14d5c92784b4423a3bdec8f9c57fa9ecdf", "26d87e456d9fd807bcb88a2587ca526e462b63f5b2dc4a22f442c6acdd5ffa97", "27870f4a58ecced1e03c3c62e48d44090b93e24c58fdc5dd6d4cfc43f980d644", "27cf66d3cbd699576364b5b040bc3e47db81da1e350e432d94f5a087acfd59ca", "293a98fb23a36d6cbf9318232f84a301d461a3adf221e26f81fc790470747e93", "2e7619e406f2cc8cec1149d8e159abfdee5336222f4479499e3cdc1fa2230be5", "2ec8369a8181cdaa66ac84373e343a7d1883e1dc56a537b4c79b6378938e51b1", "2f39feb9bb24aa3c11258d7461603851ca2902c6a208f83725ef5946caf7ed03", "2fd51aaea14211ffef49cef9a550dbd632fa2ac7a946eb50e09fba33857e64c6", "3073ca172e095ae5d6c976931bf421f97fa723ad0baacf9f81b7b553ab414a28", "328d25d6536b0ed8d56ed6694ca594247f641636e68ab270f378c9492031b56c", "32d72e41bf58d73a77f88826e54b860e0695a44ac10269a7657ba9a75e57351c", "34283c68eb8795a3c539a8ec1f8c65bfb074d560780bc67ca2c5007a56581d44", "345ff8b76d5a62c3e63fa21960a6b10a1d14aa691272ed79b4d26555b71a70a9", "3595f4e786d4db29f35372788304a429034f17fbfbf5e2b87c01da6cd89e743c", "3894755ded404fc896b6c65faea2fe27d408f08c3ffd12ce6a8d391c672e008b", "3b3a91eb320db3fb5ff76abb918ec27d341c5d4b291fbe75924b152783983e04", "3bbd5995f7bf31a035d3797934aa1b41d2c1f5cb4c9d2e99a048a50671b1f5bb", "3cfe9742e9c7bb2e9a59166a3b1b51cdf291e04befd160110b413fea47ae97bb", "3e7b80ac2d31f0213d9e6523959596c372cba5b37cc972f766f72f0551555b8c", "3ebd6186cf936e4abc3e909cc120af5c816e0b677cc19609cf354b251086ab55", "41b2837889e39730326516ccb7df6ba2c8549ab37add3ac71c7a661bb1c140b3", "42121457f4ab75ac931de38f8a63cd44416bc0e852ecd1f9f2de4b7fa7b30447", "42ae5ef67d73b671ac0348e76a106f992578ad415721775b6b52c1b721e75a33", "43620f40ef639c8497af96f7d88a4c42f63467c51e4da3f6eaa90c12ed055fe9", "43622848dbc311f164eae99fdd77d0852e28ce1140056b1b503d4b793df2dc88", "441a8d40707f016fb10968ab0958097a1d985bf1ec48652b48e9bac456841c3e", "4432a6c280b1cf1f8b4c3eef538c0d5fe90e121c6874f5f88349bba696997b1d", "4438d380dd81aaa3a422b30a467242ccc5f53ab48a653e69cf714cd91bb99454", "45c1e929f9f80c0eca3914ba5352bbef867402c275d3ab77ca855b64fcb7594b", "479a43a6d6eb4be4c6ed178cabae883d3d8308b1064a5db0a389e959eda574c0", "4a1b43d463a026253225ab79f2374dc961cfb8583e4eea86036049b10548275b", "4b3862ff1398a5e2c7c3a888682434060cdf5341f923434bc49fb5ef3e9a03c4", "4c81624049186867e5fdd9e83c98cc4ea5904e0ab20e66f1f37d3a6ec304f509", "4edcc6703dfcface024cdd88029d4ab65b16d1254fd8bd56169fa079386e3fcc", "4f24440443174665ff7f4b38fe3bd14b11f4a893ed89d12444cafbc29cb39c7d", "500478809ebf2a52275ca7d871a29e0bce3e3a3ea02ad96580b312b52116702f", "5018404c9f557164d1cd80de105fa425c8d22debd0f561fd940730410a3b37f3", "51a2ab1305653395d68a8e151286830e523b17b9cdb236bd3d65a02e2032fb3a", "524924c3166f89b1a5aa5151b9d294690316485ff30bb3ddd35ba8530d50187d", "53ee8658da4f19a8fddbad05b42bb9f42a591691a6ff95634222fbc18172b75a", "5401d2843c87980c0130d4c2bf5d728638600e306b10e834d1ea9958f445ec48", "54fd09cee6bce8d3310103cfc577fe96b84d944b24f3877c8a35cdc980b4002d", "5590844d2f1079a4f8e4b65f5c6eb41f8c3c695efed4f2751e77fee45b8bf0f2", "58ad33d34c7ec640837d7dd817dfe8773d2a69885a168c7b5bb473ff535ea83d", "58f0073e4c10f2b61a6d287d72c2e3880b6018c995e6530f6fc04a38f748ef45", "5b8fc9571e334138e91a36e0332fbef2e284e0a2f2fe15a69a2e1317025943a3", "5cf49698a67238cab0da1a747a02141dbcdd0c82ee1522d30b6308472e252684", "5d02bc1b2517da0bb60463b1088370a8ea1be9fac391f0789772efe0e02708f5", "5de380e3c252f16e3f39c38d52f0e24a3b7f77c6dfbf9fe834582971d8bad7c8", "5dfb45cb3587ae26dd4f8ccc973ef018529afd62415a9b65764adca506e37c35", "5e8d558fe0f8444fe2805c6962eff7eee12c66a1d48f5c5386353624af21a005", "6011193085804d3b54f8ded4868d91bf8831c299d1896363dc46cb99d5518267", "60cff1859326c5ff1141efda6ce2db9b656d61edb12cfd70c97842e29c9261dd", "610ffc74f883fdf69e5f48499d4dbec4706188c20ed19d5e98f769bc41101a40", "611caa3625ec94532840eb8e7fdd0e931536ff6da5cb19637475528a48aafa7e", "612192587023057d224d641f66a8c21a987c91046f383f72d59c21692e6ea70d", "618b45a098c4c5e7ab7db4420bea72bb622f17410544041ecb0d12658e351965", "633793a01e70dc44d5b06f19b264b798c642693e877cf398072e2e057aaba4e3", "63aefc632976b45097d82e6a3c9c00cf34e6e658345d9a15d86a0525b1a8fe55", "6484fe8c65e699dc2c5da5d1abdb0e2c8e11a1593e0fbca955fad8b6e0f5f369", "64ece1a4e1bd76e7134901a4d67040d0c21be19d91b975866145deb8eb5a8d9e", "651a85d1811f21155ef24d956403e6ca060ac6f20af929c1affd82d5b209d441", "691eadc9ea20d0f7dcda1f914cf88024de932ea3b8b61e725b44d3b86b7e47c2", "6a8dfcef07356b54e302fce15cc92492e6a95daad6794767d1fc6fd79098a344", "6cf7340d49db3f217fd652c2e0fd16e0fe73410aecd82523e569673a8a7b3db7", "6f3bed88191ee543425e8e2606371b11ab38053c424d596f3f49ed3442e81b7b", "6fe499d7160c8278b004a41270dd3de8bc997372329125ab091813e65328d967", "73d0beaaa91c5abc29f617f33e1ffe13149aa13e73004b4b69d514516001acdb", "7409e11de1b96f7d62ee12384d46e17eab13c4bfa0ef25065ed330622f7cfd5b", "747f48c5c2e2600349a6e603e88672d97ea13d96e52170c7bc91e314e5ee5a65", "75bf1f6f0c6b1f02ba7fa5e09409b15fd09919669c3733ac36c2ae74957e8ad0", "760c851a81e6c5417624f7cf21f6a481fa4f9104d85927c67a9234f997152f6e", "77c7f26cec5611febaf0efa99ba343353937fdf846df62fa8e7e3b79eb0e5118", "78f9e64be7d02c4368cc2b6c7c1b8fb89019af006a605a7b569bacd72be64f85", "7932fd31f5c529d7877bfc2c5b6f1d446140f4e76d9c75cbedff95a306db3cae", "79f9d6d6c37189fd99e1ae036740aa8d62e2ef7a7e5811fd83af7a52ce9650c8", "7bf8f5103346790f01ae4f249108361233771c0f4979284e9f64dac4ebc68249", "7eb155838831b2684187c333ab95baa8c0c0a375814e325becda6e3a3951bc5c", "80c13cd8f30567f6b29db41009b3fd4c04f55b492823d30aee2812f088bdd963", "839966b2057d00343463a92e1cf6ca0d06c153bb0c1f2080eadf06bdbe5ce0d1", "848f2d1869fec50dc2d91ceb96a1b5860f9505b8b0b9c7e077c8c2453f86c7ef", "85be92cdae44def9923b5631df8667b1f8498675511153b779ded31a53effe2a", "863ebc055807f1c5349c10b7c0f9b9aa90ec89c5d430515c3ddac28b042585f9", "86c6835bf8715660f05e75aac34c87d5a4671dc1eb4142141962ea720572c0de", "876ccba4f92557426b25a32207bef5cc1acfb1eaaf9537f16e6593d516bd7820", "88011be928fd7abcc6f9bdb8958d3b9e66436a799178e511450cafbeddff3c26", "880a36b63cd04f18455094f8c7e3f3f19ea830a353996a5ec2ee13775b959600", "88790cee7ab51bf73816b2281c4ac857631df25923453f1aa06a975388ba226d", "8d271a8fe5378203a4184af1ed8d428a7f29a65da448e8252ea2fd82bdd2496f", "8d8ec3a9cd24450ec0e49c094a8d034ad55c3a15908e03d2e2c016e1595999a5", "8d962f3756368ba9196f2dbf08043a6bd8fa02775dd0c6cf0fd1a5d8c264575d", "8fa52c69381a17b371c4a692849916099f79dd2666b41050f68698c82e043674", "90148d9e03ccf4753fe39495c89b442f236f84c7622c5234407d5150d254d3eb", "9087c455589bd3fa4d94806c5d2077c512131977ac0ff6e65bb6c85f494a21f0", "92547391d12ad9d073aa99b1eeb56b88ceb31dd96ca3ccc76718f5fdbd0efa8a", "928cc151264efb733a273a4d45df848b0535fee361377f579f77dd1b719cd859", "92dde252f76cbda00339d3baa33e90bed741fd68ca4f7dea7487b19c0e310c5a", "94486243e82001ce31048843d92383537c1396caa70852ca2f6b6d59b5d6d9c5", "98f896120b194c1206d90b034cd9affa5fea60b8d5797cc0eb24374d10dd682d", "990243f5a8f01eb0695268fbbee4c72e21e684dc3e4f80f0746a78d735342dd1", "99b6d9d576a89b24fdd5841901d2cae23bb45a53d8fb593a2d81efae87fce34c", "9dc755bb12a11e11cef324c89cf3a5129c1f82ab4111ce3268436012bf99bb8c", "a329e4fe54b93e90d4112169c6248a0d474dd06083d376d82a1382fe309bb5ca", "a3ec8ead85feb8163bab6c7fec986ed6939eeb0349db1c109e4f25e80504e9b7", "a52a55a2be2057c850dd1142ab133c2c195996c36aceaff2ddcae260942af94e", "a5cf3856379e7810edc2d1d5cdf9f120eccd0bff7b3862ff445390505dcdd023", "a5da8e7196e385973b3cfc13cd04f087938a00ffe69f873ddfd33c5cef5aa315", "a62d57bf044e4a6991be1a0fe57d3256e3ac61e5d7ef519a1a4fa4bcbd6363d7", "a75f730267273445f21223793ea3bc0f242c0948c688946684d8a566257e4a00", "a7acf625de69eaafb7bdd08163007273525a0416e42b0366e529c37d183fa0d1", "a8dfb90de8c9922499b93574fd782bde676381fad24b9961ae137175fac07a95", "a9076cb7827a99d4e4b2b5868ac12a44019ecb80f6aff6f7994c22d3820c5683", "a97dfb481fba0696f9211e73b368088dfbccdfe381d24d4d700a041049454963", "ac9422f1c9a2ca4ec8a668edf4853d8f4a2ae02b35be7bffdcc1d4dbd7ccc306", "ac97df0660f4ed127a586a52d32eb9d99b05e2214f5d5202e70ec13f057f5245", "ad5805338889a3546356abb561446ac7481be83c80fcc3443e09f08bcd833e24", "afa042b4455e46ce75e2d21a16549b67f9fab6a78f90af048b05ca6c3eaa7081", "b1d9abd61bf697e1bee7347fcb816a152f45f93323bc2c1f62d0b0cdec0d16cb", "b290c89c5d6682a1c9d738ff0988ecd737cf6e091205dc0ce23b7edfce331f75", "b2d505752fa64d0782ef7fc2445800da207394305b6b08e32fab6a89c8faf87a", "b497cfe06ab53062eb1a9d370f066aacd8d5daaf9a9ac54757ef0cd512f58872", "b55d5ee92b336b6ae0cca25892a68176d6f2f24fd16b9ef5d738b48d031ee4e9", "b5e8fd6a8f24c5582a5b3737668858408a75abbaf87ae4d5456da3676d743d1e", "b5edd2305b38713fc229366cd48c780a64bbbfafb2685f0093e6d38279e91d4b", "b716d05789dc8b0a5021325db6502bf8e219a2e3d9b89c86ecc9c714a402cb03", "b881142204c95f839c00fe5e5d39d65080c7f9359110da01373b01ff51901494", "b8dbe43e32ed8b52e776c5ea43f618ba72ae6bfb7c6361b64182079ecbe06c77", "bd0e7aac51988595e32e33b29195f3704236a83c3fb60c55e2b308867e02969e", "bd92eb508682ce1d8a7db145bc632c1e66c63813968de88fef60255b0e39db5f", "bdb630cf0cd14abab73eac130fa9077c2b19e951afb74ef52498b96b2ec38353", "bea6253a5bba0900a39c2b32b7237603c5fef9f759c7fefd74056d764c470c91", "bfa184635ebc8802917f21840589a49f457103a772bf16ce29cc3e4577d3f57c", "bfbed3fb6203fe77736eab826fbe7390163e1ff2f5028613df6324bdc64b95ca", "c49cbc958a09dc398847abbee7287223ed6b500ba8fb43eb698b76b737776a9f", "c5a0a16fb4d9bc3e0e10a30aae4f7c439e327e9ccc1a703da07faa6c3e9af2c2", "c82c8317d912f33f533d0e7eb009c6f9d5e2f097bba58a7099451ff235a5db21", "c8415d6f6a7765888b42c3d81c5d6504df130e9254f1e394d2febb218fc0d5f6", "c9ee3e0912563989d2e8ea0a0c23fff14db845a53f245627769c3afaf69d8c0c", "ca32294369cb652ec4635c0944127c00371cbf9dd41096dd8456e33ea699ce9f", "ccdc209becdd322999633d6217506dd0803d719c9bb130f675b368e35c330ff0", "cf7d9f6a2743c40a79820b656595920bf3ecfba55768921f1aba0108c6066c73", "d064d6cdd7086fbf0a08f1b1add02c9febf0d878de61484434f2ab8d5458a01e", "d2798d1dcedc631b9db8d816938c4e0da8036dd26a6cbe3dfcbcc307d27b7622", "d33f9fe3196b5d82a105741df2a4e61708a8bf26cddb82aca4d99ff40addfb78", "d3db281c35e0754ed6e3eadd47109d989dec1d2cc6c53ee7db5e70c7b17e503d", "d4d55f54d30afdfaf3937d8b7427fa71071ae7d238bbe90a335ef57515133229", "d56ee3dd25e35d835434bc5b0b8f05a2dc2ef6378631af3a9ca461cc92c5fe6b", "d6d963bea0d38e80d8dc831b082cdad814da72e6c02130e43204c35a31a2577c", "d83ba7a882c753cb4002aaa9105be1cde558f2e509796801c7930207d1af669a", "da5f6041be8397c0a0fe893a248c5e2bb8611bf7df54bda107cd92440b99035e", "daa6e6b24c19cca9a1db20870ea991e546de9ad52f07c5ca0d8ec9602dde78d2", "dae6a9ff514d087bccf2479cbcd3e06c61a2f22eb3a797ce936a8501a96ca6a4", "dc3a5367e8758addf3b90b59d9eb7b15a5b0a3040aec87c65d7f0976e86f2e83", "dcb75e75584e3b58b839c11cf09e484df30b4d44438e221ae65fc501478035b0", "dcbb471b50af32a1e5ca7a96d4d15cd5c013688abc8e162e6d12f92d43da6766", "deea0de8b5d8106ba58566d29c716ebab340409fa4abb88f83a5d508f8a0c774", "df5c9a02b81b93ff790af3d382cf9ad22699f605d537188d8a1d5755df13046c", "e1adfe7aef0e78bb9f348bed17b11a2cb734cccc73da94fde97c3ba02462a086", "e1c03e398b1fbb4284174fd493be28f18510f451aeec34fe373415d681543f05", "e25c1550ad52d0c3d7db45135871342e3e5dd3b0162e6da6471b04312f61c557", "e474e980c97204a55e17342ad467527e5bccd5498de7034e845c9d205061b658", "e4781f4dc10e46da9a96a57af1f21d719838864ca69c7b5adce59ce4ba83937c", "e4b94d15e4ead9e796c9a834081c75470e8f60d9460d602e6b5f23bc85a0c862", "ea68291c4e2d49e1a063caed419ecdf392a30bc4b9d271834159cc968220d404", "eaff9b35201b5a045cd35c84420c42498ac0462a3bbd837b2473aa855fb14303", "ec2d9ff2a3d339abc509a9d78ede2022bc66ed474c7465229c1d21287606a16a", "ed331600b018f3b18babe05a38a7b9f2046e32c1baa90c44302df662b31af25a", "edb6ec7e4d4cf52dd51dc7526b920533373e66a46bb9ddcb43d80f66a90a691f", "f211eefb5ce6546a973922437140e15567c864795821080ea76f1f0bf1ecb5fa", "f222b8daec2b44ec9fdd6acef89a3e03c73152e8f525cd3a59659ccbb1fe1c99", "f49fe22db99d2092038ef28d073dccaf1c517f1c438653495332338002db43d6", "f5620d7633336d9f54119d7379b880a3290d7539c6cb73069368d72e2633d0be", "f7df874c17954954a22c3c0a8246af14a0310204574bb25edde165de54e92403", "f91472f20993e79b8ae6df72063d4897ba9d0cd45af6a4752220a9b4263c6528", "fad37c4a5bbf6b6bd50eaf492c58c264f40f00186fdc5ff39c39ba9963e1c301", "fae69430eb6523245b7f30a4f6f24b6493fdbfa2474c3a29e764cc96b9a47280", "fcf8880052fb31f70139726dec96090403e13915a995894a4df5dbb25f1ce7e7", "fd8b00db498c19c35d5ba15f204a66c3430ae4146051f2d1a411539f1cada824", "ff8f62805298ebfc1b97e1061aedeffe9ffa712fe49efd3c06e0d94cc8affec1"];

  /* ---------- pure-JS SHA-256 (works on file:// and old iOS, no crypto.subtle) ---------- */
  var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
  function utf8(str) {
    var out = [], i, c;
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c >= 0xd800 && c < 0xdc00 && i + 1 < str.length) {
        var c2 = str.charCodeAt(i + 1);
        c = 0x10000 + ((c & 0x3ff) << 10) + (c2 & 0x3ff); i++;
        out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }
  function sha256(str) {
    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    var b = utf8(str), bitLen = b.length * 8, i;
    b.push(0x80);
    while (b.length % 64 !== 56) b.push(0);
    var hi = Math.floor(bitLen / 0x100000000), lo = bitLen >>> 0;
    b.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255, (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    var W = new Array(64);
    for (i = 0; i < b.length; i += 64) {
      var t;
      for (t = 0; t < 16; t++) W[t] = ((b[i + t * 4] << 24) | (b[i + t * 4 + 1] << 16) | (b[i + t * 4 + 2] << 8) | b[i + t * 4 + 3]) | 0;
      for (t = 16; t < 64; t++) {
        var s0 = rotr(W[t - 15], 7) ^ rotr(W[t - 15], 18) ^ (W[t - 15] >>> 3);
        var s1 = rotr(W[t - 2], 17) ^ rotr(W[t - 2], 19) ^ (W[t - 2] >>> 10);
        W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0;
      }
      var a = H[0], bb = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[t] + W[t]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var mj = (a & bb) ^ (a & c) ^ (bb & c);
        var t2 = (S0 + mj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = bb; bb = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + bb) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var hex = '';
    for (i = 0; i < 8; i++) hex += ('00000000' + (H[i] >>> 0).toString(16)).slice(-8);
    return hex;
  }

  function normalize(code) {
    return String(code == null ? '' : code).toUpperCase().replace(/^\s+|\s+$/g, '').replace(/-/g, '').replace(/\s+/g, '');
  }
  function hashCode(code) { return sha256(SALT + normalize(code)); }
  function codeValid(code) {
    var n = normalize(code);
    if (!n) return false;
    var h = sha256(SALT + n);
    for (var i = 0; i < HASHES.length; i++) if (HASHES[i] === h) return true;
    return false;
  }

  var unlocked = false;
  try { unlocked = window.localStorage.getItem(STORE_KEY) === '1'; } catch (e0) { unlocked = false; }

  function isUnlocked() { return unlocked; }
  function isPaidLocked(id) { id = Number(id); return !unlocked && id > FREE_LAST && id <= 72; }

  /* ---------- UI ---------- */
  var overlay = null, pending = null, lastApp = null;
  function el(tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function onTap(node, fn) {
    var lastTouch = 0;
    node.addEventListener('touchend', function (e) {
      lastTouch = Date.now();
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
      fn(e);
    }, false);
    node.addEventListener('click', function (e) {
      e.stopPropagation();
      if (Date.now() - lastTouch < 800) return;
      fn(e);
    }, false);
  }
  function stop(e) { e.stopPropagation(); }
  function addCSS() {
    if (document.getElementById('wf-unlock-css')) return;
    var s = document.createElement('style');
    s.id = 'wf-unlock-css';
    s.appendChild(document.createTextNode(
      '#wf-lock{position:fixed;left:0;top:0;right:0;bottom:0;z-index:2147482000;background:rgba(12,8,6,.82);' +
      'display:-webkit-box;display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;-webkit-justify-content:center;justify-content:center;' +
      'padding:12px 64px 12px 12px;box-sizing:border-box;font-family:"Plus Jakarta Sans","Helvetica Neue",Arial,sans-serif;color:#F8F4E8;}' +
      '#wf-lock .wf-box{box-sizing:border-box;width:100%;max-width:560px;max-height:100%;overflow-y:auto;-webkit-overflow-scrolling:touch;' +
      'background:#2E2017;border:3px solid #D9A441;border-radius:18px;padding:18px 22px 16px;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.6);}' +
      '#wf-lock .wf-lockicon{width:64px;height:64px;display:block;margin:0 auto 6px;}' +
      '#wf-lock h2{font-family:Cinzel,"Cormorant Garamond",serif;color:#F7DE9A;font-size:1.6rem;margin:0 0 6px;letter-spacing:.03em;}' +
      '#wf-lock p{margin:.35rem 0;font-size:1.02rem;line-height:1.35;}' +
      '#wf-lock .wf-muted{opacity:.8;font-size:.92rem;}' +
      '#wf-lock button,#wf-lock a.wf-btn{display:block;box-sizing:border-box;width:100%;min-height:50px;margin:10px 0 0;padding:12px 14px;border-radius:12px;' +
      'font:700 1.08rem/1.25 "Plus Jakarta Sans","Helvetica Neue",Arial,sans-serif;text-align:center;cursor:pointer;text-decoration:none;-webkit-appearance:none;' +
      'border:2px solid #D9A441;background:linear-gradient(#5A4232,#33221A);color:#F8F4E8;touch-action:manipulation;}' +
      '#wf-lock .wf-pri{background:linear-gradient(#2E8A7E,#0F4D46);border-color:#7FD8C8;color:#FFF8E0;font-size:1.2rem;}' +
      '#wf-lock .wf-gold{background:linear-gradient(#C8922E,#8A5E12);border-color:#FFD166;color:#FFF8E0;}' +
      '#wf-lock .wf-entry{display:none;margin-top:12px;padding-top:10px;border-top:1px solid rgba(217,164,65,.45);text-align:left;}' +
      '#wf-lock.wf-show-entry .wf-entry{display:block;}' +
      '#wf-lock label{display:block;font-weight:700;margin-bottom:6px;}' +
      '#wf-lock input{display:block;box-sizing:border-box;width:100%;min-height:48px;padding:8px 12px;border-radius:10px;border:2px solid #D9A441;' +
      'background:#F8F4E8;color:#2A1C12;font:600 1.2rem/1.2 "JetBrains Mono",Menlo,monospace;text-align:center;letter-spacing:.08em;-webkit-user-select:text;user-select:text;}' +
      '#wf-lock .wf-msg{min-height:1.3em;margin-top:8px;font-weight:700;text-align:center;}' +
      '#wf-lock .wf-msg.bad{color:#FF8A7A;}#wf-lock .wf-msg.ok{color:#9BE7A8;}' +
      '#wf-lock .wf-buy{font-size:1rem;white-space:normal;}' +
      '#wf-lock .wf-row{display:-webkit-box;display:-webkit-flex;display:flex;}' +
      '#wf-lock .wf-row button{margin-right:8px;}#wf-lock .wf-row button:last-child{margin-right:0;}' +
      '.card.wf-paid .pic .lock{opacity:1;}' +
      '@media (max-height:620px){#wf-lock .wf-box{padding:10px 16px 10px;}#wf-lock .wf-lockicon{width:40px;height:40px;margin-bottom:2px;}#wf-lock h2{font-size:1.3rem;margin-bottom:2px;}#wf-lock p{margin:.15rem 0;font-size:.95rem;}#wf-lock button,#wf-lock a.wf-btn{min-height:42px;margin-top:7px;padding:8px 12px;}#wf-lock input{min-height:40px;}#wf-lock .wf-entry{margin-top:8px;padding-top:6px;}}' +
      '@media (max-height:400px){#wf-lock .wf-lockicon{display:none;}#wf-lock h2{font-size:1.15rem;}}' +
      '.card.wf-paid .bs{color:#FFD166;}'
    ));
    document.head.appendChild(s);
  }
  function hide() {
    if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
    overlay = null;
  }
  function goHalls(app) {
    hide();
    try { if (app && app.game && app.game.stopAll) app.game.stopAll(); } catch (e1) {}
    try { if (app && app.show) app.show('halls'); } catch (e2) {}
  }
  var backTarget = 'halls';
  function showLock(app, stageId, resume, back) {
    backTarget = back === 'title' ? 'title' : 'halls';
    lastApp = app || lastApp;
    if (resume) pending = resume;
    addCSS();
    hide();
    var o = el('div', '', document.body);
    o.id = 'wf-lock';
    o.setAttribute('role', 'dialog');
    o.setAttribute('aria-label', 'Full game locked');
    var evs = ['touchstart', 'mousedown', 'pointerdown'];
    for (var i = 0; i < evs.length; i++) o.addEventListener(evs[i], stop, false);
    var box = el('div', 'wf-box', o);
    var img = el('img', 'wf-lockicon', box);
    img.src = 'assets/ui/icon_lock.png';
    img.alt = '';
    var h = el('h2', '', box);
    h.textContent = 'Full game locked';
    var p = el('p', '', box);
    var sid = Number(stageId);
    p.textContent = (sid >= 1 && sid <= 72 ? 'Stage ' + sid + ' is part of the full game. ' : '') +
      'The first ' + FREE_LAST + ' stages are free. Unlock all 72 stages with a one-time purchase.';
    var ub = el('button', 'wf-pri', box);
    ub.type = 'button';
    ub.id = 'wf-unlock-btn';
    ub.textContent = 'Unlock full game';
    var entry = el('div', 'wf-entry', box);
    var lab = el('label', '', entry);
    lab.textContent = 'Enter your unlock code';
    lab.setAttribute('for', 'wf-code');
    var inp = el('input', '', entry);
    inp.type = 'text';
    inp.id = 'wf-code';
    inp.setAttribute('autocomplete', 'off');
    inp.setAttribute('autocapitalize', 'characters');
    inp.setAttribute('autocorrect', 'off');
    inp.setAttribute('spellcheck', 'false');
    inp.placeholder = 'WEFT-XXXX-XXXX';
    var row = el('div', 'wf-row', entry);
    var sb = el('button', 'wf-gold', row);
    sb.type = 'button';
    sb.id = 'wf-submit';
    sb.textContent = 'Unlock';
    var msg = el('div', 'wf-msg', entry);
    msg.id = 'wf-msg';
    var buy = el('a', 'wf-btn wf-buy', entry);
    buy.id = 'wf-buy';
    buy.href = PURCHASE_URL;
    if (PURCHASE_URL.indexOf('#') !== 0) { buy.target = '_blank'; buy.rel = 'noopener'; }
    buy.textContent = 'Buy the unlock code on this game\u2019s itch.io page (1,99\u00A0\u20AC)';
    var back = el('button', '', box);
    back.type = 'button';
    back.id = 'wf-back';
    back.textContent = backTarget === 'title' ? 'Back to Main Menu' : 'Back to Hall Select';
    overlay = o;

    onTap(ub, function () {
      o.className = 'wf-show-entry';
      try { inp.focus(); } catch (e3) {}
    });
    function submit() {
      if (codeValid(inp.value)) {
        unlocked = true;
        try { window.localStorage.setItem(STORE_KEY, '1'); } catch (e4) {}
        msg.className = 'wf-msg ok';
        msg.textContent = 'Thank you! All 72 stages are unlocked.';
        var run = pending;
        pending = null;
        setTimeout(function () {
          hide();
          if (run) { try { run(); return; } catch (e5) {} }
          try { if (lastApp && lastApp.show) lastApp.show(backTarget === 'title' ? 'title' : 'halls'); } catch (e6) {}
        }, 900);
      } else {
        msg.className = 'wf-msg bad';
        msg.textContent = 'That code is not valid. Please check it and try again.';
      }
    }
    onTap(sb, submit);
    inp.addEventListener('keydown', function (e) {
      var k = e.keyCode || e.which;
      if (k === 13) { if (e.preventDefault) e.preventDefault(); submit(); }
      e.stopPropagation();
    }, false);
    inp.addEventListener('keyup', stop, false);
    inp.addEventListener('keypress', stop, false);
    onTap(back, function () {
      pending = null;
      hide();
      try { if (lastApp && lastApp.game && lastApp.game.stopAll) lastApp.game.stopAll(); } catch (e7) {}
      try { if (lastApp && lastApp.show) lastApp.show(backTarget); } catch (e8) {}
    });
  }

  /* Gate used by the game: returns true if the stage may start. */
  function gate(app, stageId, resume) {
    lastApp = app || lastApp;
    if (!isPaidLocked(stageId)) return true;
    showLock(app, stageId, resume);
    return false;
  }

  window.WEFT_UNLOCK = {
    PURCHASE_URL: PURCHASE_URL,
    freeLast: FREE_LAST,
    isUnlocked: isUnlocked,
    isPaidLocked: isPaidLocked,
    gate: gate,
    showLock: showLock,
    openFromMenu: function (app) { showLock(app, 0, null, 'title'); },
    hide: hide,
    normalize: normalize,
    sha256: sha256,
    hashCode: hashCode,
    codeValid: codeValid
  };
})();
