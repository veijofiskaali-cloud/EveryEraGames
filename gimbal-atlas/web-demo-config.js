/* Gimbal Atlas web build flag.
   WEB_DEMO = true  -> browser / GitHub Pages / itch.io build: only World 1 is playable
                       (12 main groups + 24 bonus challenges, Survey Trial I, Free Roll).
                       Worlds 2-10 and Survey Trials II-X show a lock screen.
   WEB_DEMO = false -> no change (the iOS app keeps its own StoreKit / IAP lock).
   The iOS app bundle must NOT load this file (or must set WEB_DEMO = false).
   ES5, iOS 12 Safari compatible. */
(function () {
  'use strict';
  window.GIMBAL_ATLAS_CONFIG = {
    WEB_DEMO: true,
    APP_STORE_URL: 'https://apps.apple.com/app/gimbal-atlas/id6854082513',
    ITCH_URL: 'https://llorakh.itch.io/gimbal-atlas',
    // Highest world playable in the web demo.
    WEB_DEMO_FREE_WORLDS: 1
  };
})();
