const version = "cotr-dfb57e0d00d613a2cd6e24c4992d136433cf836934dbb0e511a33b41bc5c37d7";
const files = [
  "./",
  "index.html",
  "game.js",
  "space.js",
  "ledger.js",
  "shell.css",
  "assets/fonts/inter.woff",
  "assets/fonts/exo-2.woff",
  "assets/fonts/jetbrains-mono.woff",
  "assets/sprites/every_era.png",
  "assets/audio/stingers/every_era_splash.m4a",
  "assets/audio/stingers/every_era_splash.mp3",
  "data/intro_captions_en.json",
  "data/frontier_notes.json",
  "data/perks.json",
  "data/codex.json",
  "data/companion_quests_24.json",
  "data/lounge.json",
  "assets/video/intro_en.vtt",
  "assets/audio/intro_master.m4a",
  "assets/sprites/reach_atlas.png",
  "assets/sprites/hulls_atlas_0.png",
  "assets/sprites/hulls_atlas_1.png",
  "assets/sprites/hulls_atlas_2.png",
  "assets/sprites/hulls_atlas_3.png",
  "assets/sprites/portraits_atlas.jpg",
  "assets/nebulae/sector_01_meridian.jpg",
  "assets/nebulae/sector_01_fg.png",
  "assets/nebulae/sector_05_choir.jpg",
  "assets/nebulae/sector_05_fg.png",
  "assets/nebulae/sector_02_bastion.jpg",
  "assets/nebulae/sector_02_fg.png",
  "assets/nebulae/sector_03_crucible.jpg",
  "assets/nebulae/sector_03_fg.png",
  "assets/nebulae/sector_04_shoals.jpg",
  "assets/nebulae/sector_04_fg.png",
  "assets/nebulae/sector_06_marches.jpg",
  "assets/nebulae/sector_06_fg.png",
  "assets/nebulae/sector_07_vaults.jpg",
  "assets/nebulae/sector_07_fg.png",
  "assets/nebulae/sector_08_drift.jpg",
  "assets/nebulae/sector_08_fg.png",
  "data/seeds/StarSystem.json",
  "data/seeds/SaveGameV1.json",
  "data/seeds/StationGovernance.json",
  "data/seeds/OfficerCompanion.json",
  "assets/sprites/breach.png",
  "assets/sprites/isometric_deck_1.png",
  "assets/sprites/isometric_deck_0.png",
  "assets/sprites/isometric_deck_2.png",
  "assets/sprites/ui_hud_atlas.png",
  "assets/sprites/stations_atlas.png",
  "assets/sprites/compartments_atlas.png",
  "assets/sprites/defenders_atlas.png",
  "assets/sprites/orbital_atlas.png",
  "assets/sprites/portraits_expr.jpg",
  "assets/sprites/isometric_deck_3.png",
  "assets/sprites/rivals.jpg",
  ...Array.from(
    { length: 18 },
    (_, i) => "assets/sprites/voices_" + i + ".jpg",
  ),
  "assets/sprites/hulk.jpg",
  "assets/sprites/sanctum.jpg",
  "assets/sprites/witness.jpg",
  "assets/sprites/glacier.jpg",
  "assets/sprites/beasts_atlas.png",
  "assets/sprites/wardens_atlas.png",
  "assets/sprites/company_atlas.png",
  ...[0, 1, 2, 3].map((i) => "assets/sprites/shell" + i + ".jpg"),
  ...Array.from({ length: 9 }, (_, i) => "assets/sprites/hall" + i + ".jpg"),
  ...Array.from(
    { length: 14 },
    (_, i) => "assets/sprites/rooms" + (i < 10 ? "0" : "") + i + ".jpg",
  ),
  "assets/sprites/cargo_atlas.png",
  "assets/sprites/fx_atlas.png",
  "assets/sprites/turrets_atlas.png",
  "assets/sprites/gear_atlas.jpg",
  "assets/sprites/goods_atlas.jpg",
  "assets/sprites/modules_atlas.jpg",
  "assets/sprites/squad_0.jpg",
  "assets/sprites/squad_1.jpg",
  "assets/sprites/clues_atlas.jpg",
  "assets/sprites/film_atlas.jpg",
  "assets/audio/foley.mp3",
  "assets/audio/menu.mp3",
  "assets/audio/combat.mp3",
  "assets/audio/boarding.mp3",
  ...Array.from(
    { length: 8 },
    (_, i) => "assets/audio/sector_" + (i + 1) + ".mp3",
  ),
  "data/stories/S001-S010.json",
  "data/stories/S011-S020.json",
  "data/stories/S021-S030.json",
  "data/stories/S031-S040.json",
  "data/stories/S041-S050.json",
  "data/stories/S051-S060.json",
  "data/stories/S061-S070.json",
  "data/stories/S071-S080.json",
  "data/stories/S081-S090.json",
  "data/stories/S091-S100.json",
];
for (const file of files.slice()) {
  if (file.endsWith(".mp3") && !file.includes("stingers/"))
    files.push(file.replace(".mp3", ".m4a"));
}
files.push("assets/audio/intro_master.mp3");
const address = (path) => new URL(path, self.registration.scope).href;
const urls = files.map(address);
// The page, its scripts and its styles belong to one release. They enter the
// cache together at installation and never one by one.
const shell = files.slice(0, 6);
// Past the HTTP cache, which may still hold the previous release.
const fresh = (url) => new Request(url, { cache: "reload" });
const storage = () => caches.open(version).catch(() => null);
self.addEventListener("install", (event) =>
  // A failed download leaves the working release in charge.
  event.waitUntil(
    storage().then(
      (cache) => cache && cache.addAll(shell.map((f) => fresh(address(f)))),
    ),
  ),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("cotr-") && k !== version)
            .map((k) => caches.delete(k)),
        ),
      )
      .catch(() => {}),
  ),
);
// The menu asks for the remaining files in batches of four. The answer is the
// number still missing, or -1 when a download or the storage fails.
self.addEventListener("message", (event) => {
  const port = event.ports[0];
  if (event.data !== "stow" || !port) return;
  event.waitUntil(
    caches
      .open(version)
      .then(async (cache) => {
        const held = (await cache.keys()).map((r) => r.url);
        const missing = urls.filter((url) => !held.includes(url));
        const batch = missing.slice(0, 4);
        await cache.addAll(batch.map(fresh));
        port.postMessage(missing.length - batch.length);
      })
      .catch(() => port.postMessage(-1)),
  );
});
// Safari plays media through byte ranges, which a cached file cannot answer
// by itself. Cut the range out while there is no connection to ask.
async function slice(request) {
  const cache = await storage();
  const whole = cache && (await cache.match(request.url));
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get("range"));
  if (!whole || !range) return fetch(request);
  const body = await whole.blob();
  const from = Number(range[1]);
  const to = Math.min(body.size - 1, range[2] ? Number(range[2]) : Infinity);
  return new Response(body.slice(from, to + 1), {
    status: 206,
    headers: {
      "Content-Type": whole.headers.get("Content-Type") || "",
      "Content-Range": "bytes " + from + "-" + to + "/" + body.size,
      "Content-Length": String(to + 1 - from),
      "Accept-Ranges": "bytes",
    },
  });
}
self.addEventListener("fetch", (event) => {
  const request = event.request;
  // Every address in scope opens the cached page, whatever its query says, so
  // the page always matches the script it was released with.
  const url = request.mode === "navigate" ? address("index.html") : request.url;
  if (request.method !== "GET" || !urls.includes(url)) return;
  if (request.headers.has("range")) {
    if (self.navigator && self.navigator.onLine === false)
      event.respondWith(slice(request));
    return;
  }
  event.respondWith(
    storage()
      .then(async (cache) => {
        const cached = cache && (await cache.match(url));
        if (cached) return cached;
        if (!cache || shell.some((f) => address(f) === url))
          return fetch(request);
        const response = await fetch(fresh(url));
        if (response.status === 200)
          await cache.put(url, response.clone()).catch(() => {});
        return response;
      })
      .catch(() => fetch(request)),
  );
});
