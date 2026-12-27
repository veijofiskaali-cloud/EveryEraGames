"use strict";
(() => {
  var _b, _c, _d;
  const C = Cleric, $ = (s) => document.querySelector(s), esc = (s) => String(s != null ? s : "").replace(
    /[&<>"']/g,
    (x) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[x]
  );
  let game = null, renderer = null, sound = new C.Sound(), started = false, keys = /* @__PURE__ */ new Set(), mouseDown = false, worldPointer = null, mouseButtons = 0, guardPulse = 0, touchAttack = false, touchGuard = false, joy = { x: 0, y: 0 }, dropStick = () => {
  }, fingers = false, recordKey = null, ui = { kind: null, speaker: null }, lastAsked = null, lastFrame = 0, lastRender = 0, frozenFrame = false, hudTimer = 0, accumulator = 0;
  function readSettings() {
    try {
      const src = JSON.parse(localStorage.getItem(C.SAVE_KEY + "-settings"));
      if (!src || typeof src !== "object" || Array.isArray(src)) return {};
      const settings2 = {};
      for (const id of ["master", "music", "effects", "ambient", "voices", "shake", "brightness", "uiScale"]) {
        if (!Number.isFinite(src[id])) continue;
        const [min, max] = id === "brightness" ? [0.6, 1.8] : id === "uiScale" ? [0.8, 1.3] : [0, 1];
        settings2[id] = Math.max(min, Math.min(max, src[id]));
      }
      for (const id of ["captions", "clickMove", "hints", "questFolded"])
        if (typeof src[id] === "boolean") settings2[id] = src[id];
      if (Object.hasOwn(C.QUALITY, src.quality)) settings2.quality = src.quality;
      if (Object.hasOwn(C.BAG_SORTS, src.bagSort)) settings2.bagSort = src.bagSort;
      if (src.lootFilter && typeof src.lootFilter === "object")
        settings2.lootFilter = C.normalizeLootFilter(src.lootFilter);
      if (src.keys && typeof src.keys === "object" && !Array.isArray(src.keys))
        settings2.keys = Object.fromEntries(Object.entries(src.keys).filter(([id, key]) => Object.hasOwn(C.DEFAULT_KEYS, id) && typeof key === "string" && key));
      return settings2;
    } catch {
      return {};
    }
  }
  const globalSettings = readSettings();
  let settingsDirty = false;
  function flushSettings() {
    if (!settingsDirty) return;
    try {
      localStorage.setItem(C.SAVE_KEY + "-settings", JSON.stringify(globalSettings));
      settingsDirty = false;
    } catch {
    }
  }
  const previousKey = C.SAVE_KEY + "-previous", recoveryKey = C.SAVE_KEY + "-last-good";
  let expectedPrimary, conflict = false, importRequest = 0;
  const protectedKey = C.SAVE_KEY + "-unsupported", migrationKey = C.SAVE_KEY + "-original";
  let header;
  function inspect(raw) {
    if (header && header.raw === raw) return header;
    header = { raw, kind: raw === null ? "missing" : "malformed", storage: {} };
    try {
      const data = JSON.parse(raw);
      if ((data == null ? void 0 : data.version) > C.VERSION || (data == null ? void 0 : data.worldRevision) > C.WORLD_REVISION) header.kind = "unsupported";
      else if ((data == null ? void 0 : data.version) === C.VERSION)
        header.kind = (data.worldRevision || 0) < C.WORLD_REVISION ? "migration" : "current";
      header.storage = (data == null ? void 0 : data.storage) || {};
    } catch {
    }
    return header;
  }
  const uniqueId = () => {
    var _a, _b2;
    return ((_b2 = (_a = window.crypto) == null ? void 0 : _a.randomUUID) == null ? void 0 : _b2.call(_a)) || Date.now() + "-" + Math.random();
  };
  function previousSlot(raw) {
    const slot = inspect(raw).storage.previous;
    return typeof slot === "string" && slot.startsWith(previousKey + "-") ? slot : previousKey;
  }
  const alternateKey = previousKey + "-b";
  function previousSlots(primary) {
    const out = [previousSlot(primary), previousKey, alternateKey];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (typeof k === "string" && k.startsWith(previousKey + "-")) out.push(k);
      }
    } catch {
    }
    return [...new Set(out)];
  }
  function previousRaw(primary) {
    for (const k of previousSlots(primary)) {
      const raw = localStorage.getItem(k);
      if (raw && (k === previousSlot(primary) || trial(raw))) return raw;
    }
    return null;
  }
  function writer(action2) {
    var _a;
    const locks = (_a = window.navigator) == null ? void 0 : _a.locks;
    if (locks) return locks.request(C.SAVE_KEY, action2).catch(() => reportSave(false));
    const direct = () => {
      try {
        return action2();
      } catch {
        return reportSave(false);
      }
    };
    if (window.indexedDB) return new Promise((resolve) => {
      let settled = false;
      const done = (ok) => {
        if (!settled) {
          settled = true;
          resolve(ok);
        }
      };
      const fallback = () => done(direct());
      let open;
      try {
        open = window.indexedDB.open(C.SAVE_KEY + "-writer", 1);
      } catch {
        return fallback();
      }
      open.onupgradeneeded = () => {
        try {
          open.result.createObjectStore("writers");
        } catch {
        }
      };
      open.onerror = fallback;
      open.onblocked = fallback;
      open.onsuccess = () => {
        const db = open.result;
        try {
          const tx = db.transaction("writers", "readwrite");
          tx.oncomplete = () => {
            try {
              db.close();
            } catch {
            }
          };
          tx.onabort = () => {
            try {
              db.close();
            } catch {
            }
            fallback();
          };
          tx.onerror = () => {
            try {
              db.close();
            } catch {
            }
            fallback();
          };
          tx.objectStore("writers").get(0).onsuccess = () => done(direct());
        } catch {
          try {
            db.close();
          } catch {
          }
          fallback();
        }
      };
    });
    return direct();
  }
  let pendingBackup = false, nextBackup = 0, saveWarning, titleSaveSettings;
  function trial(raw) {
    const registry = C.ITEMS;
    try {
      C.ITEMS = Object.fromEntries(Object.entries(registry).filter(([id]) => !id.startsWith("gear_")));
      const candidate = new C.Game();
      if (raw !== void 0 && !candidate.load(JSON.parse(raw))) return null;
      const p = candidate.player;
      if (![p.x, p.y, p.hp, p.faith, candidate.maxHP(), candidate.maxFaith(), candidate.damage(), candidate.armor()].every(Number.isFinite) || !C.validateSave(C.saveData(candidate))) return null;
      return { candidate, items: C.ITEMS, raw };
    } catch (err) {
      C.lastStartError = err;
      return null;
    } finally {
      C.ITEMS = registry;
    }
  }
  function readSave() {
    try {
      const primary = localStorage.getItem(C.SAVE_KEY);
      for (const key of [C.SAVE_KEY, recoveryKey, ...previousSlots(primary), C.SAVE_KEY + "-before-v06"]) {
        const raw = key === C.SAVE_KEY ? primary : localStorage.getItem(key), result = raw && trial(raw);
        if (result) return { ...result, primary, recovered: key !== C.SAVE_KEY };
      }
    } catch {
    }
    return null;
  }
  function updateContinue(result) {
    var _a;
    const el = $("#continue");
    el.hidden = !result;
    el.textContent = (result == null ? void 0 : result.recovered) ? "Recover last working journey \u2192" : "Continue your journey \u2192";
    const line = $("#title-save");
    if (line) {
      let lost = false;
      try {
        lost = !result && localStorage.getItem(C.SAVE_KEY) !== null;
      } catch {
      }
      line.textContent = result ? C.saveSummary(C.saveData(result.candidate)) : lost ? "The saved journey on this device could not be read. Its file is kept until a new journey begins." : "";
      line.hidden = !line.textContent;
      (_a = line.classList) == null ? void 0 : _a.toggle("warning", lost);
    }
    titleSaveSettings = result == null ? void 0 : result.candidate.settings;
    return !!result;
  }
  function exportSave() {
    try {
      downloadSave(JSON.stringify(snapshot(), null, 2), "The_Cleric_save.json");
    } catch {
      tell("This journey could not be validated. Your stored saves are unchanged.");
    }
  }
  function notice(text, answers) {
    const box = document.createElement("dialog");
    if (typeof box.showModal !== "function") return false;
    box.className = "notice";
    const p = document.createElement("p");
    p.textContent = text;
    const row = document.createElement("div");
    row.className = "actions";
    box.append(p, row);
    for (const [label, fn, primary] of answers)
      button(row, label, () => {
        box.close();
        fn == null ? void 0 : fn();
      }, { className: primary ? "primary" : "" });
    box.addEventListener("close", () => box.remove());
    document.body.append(box);
    box.showModal();
    return true;
  }
  function tell(text) {
    if (!notice(text, [["Close", null, true]])) alert(text);
  }
  function ask(text, yes, go) {
    if (!notice(text, [["Keep", null], [yes, go, true]]) && window.confirm(text)) go();
  }
  function downloadSave(raw, filename) {
    var _a;
    const share = ((_a = C.touching) == null ? void 0 : _a.call(C)) && typeof File === "function" && window.navigator;
    if (share && share.canShare) {
      const file = new File([raw], filename, { type: "application/json" });
      if (share.canShare({ files: [file] })) {
        share.share({ files: [file] }).catch((e) => {
          if ((e == null ? void 0 : e.name) !== "AbortError") downloadFile(raw, filename);
        });
        return;
      }
    }
    downloadFile(raw, filename);
  }
  function downloadFile(raw, filename) {
    const blob = new Blob([raw], { type: "application/json" }), a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1e3);
  }
  function reportSave(ok) {
    const message = conflict ? "Another tab saved this journey. Export your copy or reload before continuing." : ok ? "Journey saved \xB7 " + (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Journey not saved. Export a copy before leaving.";
    $("#save-status").textContent = message;
    if (ui.kind === "pause") $(".modal-top p").textContent = message;
    if (!ok && !saveWarning) {
      saveWarning = document.createElement("div");
      saveWarning.id = "save-warning";
      saveWarning.setAttribute("role", "alert");
      saveWarning.textContent = message;
      button(saveWarning, "Export save", exportSave);
      document.body.append(saveWarning);
    }
    if (conflict && saveWarning && !saveWarning.dataset.conflict) {
      saveWarning.dataset.conflict = "true";
      button(saveWarning, "Reload saved journey", () => window.location.reload());
    }
    if (saveWarning) saveWarning.hidden = ok;
    return ok;
  }
  function snapshot() {
    const data = C.saveData(game);
    if (!C.validateSave(data)) throw Error("Invalid journey");
    return data;
  }
  function writeSave(data) {
    const current = localStorage.getItem(C.SAVE_KEY);
    if (current !== expectedPrimary) {
      conflict = true;
      throw Error("Stale journey");
    }
    const { kind, storage: last } = inspect(current), oldSlot = previousSlot(current), rotate = pendingBackup && current !== null, previous = rotate && localStorage.getItem(oldSlot) !== null ? oldSlot === previousKey ? alternateKey : previousKey : oldSlot, continuing = !pendingBackup && typeof last.journey === "string" && Number.isSafeInteger(last.revision) && last.revision >= 0 && last.revision < Number.MAX_SAFE_INTEGER;
    data.storage = {
      journey: continuing ? last.journey : uniqueId(),
      revision: continuing ? last.revision + 1 : 1,
      previous
    };
    const raw = JSON.stringify(data);
    const protect = kind === "unsupported" ? protectedKey : kind === "migration" && !pendingBackup ? migrationKey : null;
    const original = protect && localStorage.getItem(protect);
    let protectedWritten = false;
    if (rotate) localStorage.setItem(previous, current);
    try {
      if (protect && original !== current) {
        localStorage.setItem(protect, current);
        protectedWritten = true;
      }
      localStorage.setItem(C.SAVE_KEY, raw);
    } catch (error) {
      if (rotate) localStorage.removeItem(previous);
      if (protectedWritten) {
        if (original === null) localStorage.removeItem(protect);
        else localStorage.setItem(protect, original);
      }
      throw error;
    }
    header = { raw, kind: "current", storage: data.storage };
    expectedPrimary = raw;
    pendingBackup = false;
    if (previous !== oldSlot) {
      try {
        localStorage.removeItem(oldSlot);
      } catch {
      }
    }
    if (Date.now() >= nextBackup) {
      nextBackup = Date.now() + 6e4;
      try {
        if (trial(raw)) localStorage.setItem(recoveryKey, raw);
      } catch {
      }
    }
  }
  function save() {
    if (!started || !game || game.player.hp <= 0 && ui.kind !== "death") return false;
    if (conflict) return reportSave(false);
    const owner = game;
    return writer(() => {
      if (!started || owner !== game) return false;
      try {
        writeSave(snapshot());
      } catch {
        return reportSave(false);
      }
      return reportSave(true);
    });
  }
  function saveNow() {
    if (!started || !game || conflict || game.player.hp <= 0 && ui.kind !== "death") return false;
    try {
      writeSave(snapshot());
    } catch {
      return false;
    }
    return reportSave(true);
  }
  function keepSetting(key) {
    if (!game) return;
    globalSettings[key] = game.settings[key];
    try {
      const shared = readSettings();
      shared[key] = game.settings[key];
      localStorage.setItem(C.SAVE_KEY + "-settings", JSON.stringify(shared));
    } catch {
    }
    save();
  }
  function toast(title, text = "", error = false) {
    var _a, _b2, _c2;
    text = (_c2 = (_b2 = (_a = globalThis.Cleric) == null ? void 0 : _a.say) == null ? void 0 : _b2.call(_a, text)) != null ? _c2 : text;
    if (error) sound.play("cancel");
    const key = title + "\n" + text, again = Array.from($("#toast-stack").children || []).find((e) => e.toastKey === key);
    if (again) {
      clearTimeout(again.timer);
      again.times++;
      again.querySelector("strong").innerHTML = esc(title) + '<span class="toast-times">\xD7' + again.times + "</span>";
      again.classList.remove("bump");
      void again.offsetWidth;
      again.classList.add("bump");
      again.timer = setTimeout(() => again.remove(), 4500);
      return;
    }
    const el = document.createElement("div");
    el.className = "toast" + (error ? " error" : "");
    el.toastKey = key;
    el.times = 1;
    el.innerHTML = "<strong>" + esc(title) + '</strong><span class="toast-body">' + esc(text) + "</span>";
    const stack = $("#toast-stack"), previous = stack.lastElementChild;
    stack.append(el);
    if (previous) setTimeout(() => previous.classList.add("toast-older"), 1500);
    el.timer = setTimeout(() => el.remove(), 4500);
  }
  function openJudgement() {
    var _a;
    if (!started || ui.kind || !game.flags.corvenDefeated || game.flags.corvenFate) return;
    if ((_a = game.map.objects) == null ? void 0 : _a.some((o) => o.type === "corven")) talk("corven-fate");
  }
  function onEvent(type, d) {
    var _a, _b2;
    if (!game) return;
    if (type === "toast") {
      toast(d.title, d.text, d.error);
      if (!d.error) teachRing(d.title + ". " + ((_b2 = (_a = C.say) == null ? void 0 : _a.call(C, d.text)) != null ? _b2 : d.text), 6e3);
    }
    if (type === "save") save();
    if (type === "changed" || type === "area") {
      frozenFrame = false;
      refresh();
    }
    if (type === "area") openJudgement();
    if (type === "dialog") talk(d.id);
    if (type === "screen") {
      if (d.id === "training") callingTraining();
      else if (d.id === "shop") shop();
      else if (d.id === "identify") C.IdentifyView.openMara(game, { openModal, folio, button });
      else if (d.id === "shrine") shrine();
      else if (d.id === "prepare") prepare();
      else if (d.id === "ending") ending();
      else if (d.id === "ab_stash") pilgrimStash();
      else if (d.id === "ab_shrine") roadShrine();
      else closeModal();
    }
    if (type === "shrine") shrine(!!d.rest);
    if (type === "text") textModal(d.title, d.text);
    if (type === "choice") choiceModal(d);
    if (type === "locked") lockedGate(d.object, d.message);
    if (type === "unlock") unlockWindow(d);
    if (type === "death") death();
    if (type === "ending") ending();
    if (type === "caption" && game.settings.captions) {
      $("#captions").textContent = d.text;
      setTimeout(() => {
        if ($("#captions").textContent === d.text) $("#captions").textContent = "";
      }, C.captionTime(d.text));
    }
  }
  function resetInput() {
    if (game == null ? void 0 : game.clearAttackTarget) game.clearAttackTarget();
    keys.clear();
    mouseDown = false;
    worldPointer = null;
    mouseButtons = 0;
    guardPulse = 0;
    touchAttack = false;
    touchGuard = false;
    joy = { x: 0, y: 0 };
    dropStick();
    if (game) game.guard(false);
  }
  let equipmentConnectorCleanup = () => {
  };
  let closingTimer = 0, modalOpener = null;
  const reducedMotion = () => {
    var _a;
    return !!((_a = globalThis.matchMedia) == null ? void 0 : _a.call(globalThis, "(prefers-reduced-motion: reduce)").matches);
  };
  function hideModalLayer() {
    var _a, _b2;
    const layer = $("#modal-layer"), m = $("#modal");
    clearTimeout(closingTimer);
    $("#hud").inert = false;
    const back = modalOpener;
    modalOpener = null;
    if (back && back.isConnected && !((_a = back.closest) == null ? void 0 : _a.call(back, "[hidden]"))) (_b2 = back.focus) == null ? void 0 : _b2.call(back);
    if (!m.classList.contains("folio") || reducedMotion()) {
      layer.hidden = true;
      return;
    }
    layer.classList.add("closing");
    m.classList.add("folio-out");
    closingTimer = setTimeout(() => {
      layer.hidden = true;
      layer.classList.remove("closing");
      m.classList.remove("folio-out");
    }, 200);
  }
  function sigil(initials = "") {
    return '<svg viewBox="0 0 100 112" aria-hidden="true"><defs><radialGradient id="sigil-glow" cx="50%" cy="46%" r="50%"><stop offset="0" stop-color="#e8c47a" stop-opacity=".28"/><stop offset="1" stop-color="#e8c47a" stop-opacity="0"/></radialGradient></defs><circle cx="50" cy="50" r="44" fill="url(#sigil-glow)"/><circle cx="50" cy="50" r="36" fill="none" stroke="#8c6a3e" stroke-width="1" stroke-dasharray="2 4"/><g fill="none" stroke="#d6b06c" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><circle cx="50" cy="20" r="4.5"/><path d="M50 25c-13 0-20 10-20 24v15l-7 10h54l-7-10V49c0-14-7-24-20-24Z"/><path d="M36 66h28" stroke-width="1.4"/></g><circle cx="50" cy="80" r="4.5" fill="#d6b06c"/>' + (initials ? '<text x="50" y="104" text-anchor="middle" font-family="Georgia,serif" font-size="15" letter-spacing="3" fill="#e2c38a">' + esc(initials) + "</text>" : "") + "</svg>";
  }
  function folio(speaker = null) {
    const m = $("#modal");
    m.classList.add("folio");
    const top = m.querySelector(".modal-top");
    if (!top || speaker === false) return;
    const mark = document.createElement("div");
    if (speaker) {
      mark.className = "folio-speaker";
      mark.innerHTML = '<span class="folio-sigil"><canvas role="img" aria-label="Portrait of ' + esc(speaker.name) + '"></canvas></span><span class="folio-nameplate">' + esc(C.shortName(speaker.name)) + "</span>";
      renderer == null ? void 0 : renderer.portrait(mark.querySelector("canvas"), speaker.id);
    } else {
      mark.className = "folio-sigil";
      mark.innerHTML = "<span>" + sigil() + "</span>";
    }
    top.prepend(mark);
  }
  function keepPlace(draw) {
    var _a, _b2, _c2;
    const m = $("#modal"), active = document.activeElement, name = (b) => {
      var _a2;
      return ((_a2 = b.dataset) == null ? void 0 : _a2.focusKey) || b.textContent;
    }, focused = ((_a = m.contains) == null ? void 0 : _a.call(m, active)) && active.tagName === "BUTTON" ? name(active) : null, top = m.scrollTop, bodyTop = ((_b2 = $("#modal-body")) == null ? void 0 : _b2.scrollTop) || 0;
    draw();
    const body = $("#modal-body");
    m.classList.add("settled");
    m.scrollTop = top;
    body.scrollTop = bodyTop;
    if (focused === null) return;
    const buttons = [...body.querySelectorAll("button")].filter((b) => !b.disabled), place = /^(\w+:)(\d+)$/.exec(focused);
    (_c2 = buttons.find((b) => name(b) === focused) || // The row is gone: the one that took its place is the last of its kind.
    place && buttons.filter((b) => name(b).startsWith(place[1])).pop()) == null ? void 0 : _c2.focus({ preventScroll: true });
  }
  function openModal(kind, title, subtitle = "", wide = false) {
    var _a, _b2;
    frozenFrame = false;
    importRequest++;
    equipmentConnectorCleanup();
    ui = { kind, speaker: null };
    resetInput();
    if ($("#modal-layer").hidden || $("#modal-layer").classList.contains("closing")) sound.play("ui");
    if ($("#modal-layer").hidden && !modalOpener) {
      const from = document.activeElement;
      modalOpener = from && from !== document.body && !$("#modal-layer").contains(from) ? from : null;
    }
    clearTimeout(closingTimer);
    $("#modal-layer").classList.remove("closing");
    $("#modal-layer").hidden = false;
    $("#hud").inert = true;
    const m = $("#modal");
    m.className = wide ? "wide" : "";
    m.innerHTML = '<div class="modal-top"><div><span class="eyebrow">THE CLERIC</span><h2>' + esc(title) + "</h2>" + (subtitle ? "<p>" + esc(subtitle) + "</p>" : "") + '</div><button class="close" aria-label="Close">\xD7</button></div><div id="modal-body"></div>';
    $(".close").onclick = closeModal;
    if (game) game.paused = true;
    sound.pause(true);
    m.focus();
    (_b2 = (_a = C.VestryView) == null ? void 0 : _a.watchScroll) == null ? void 0 : _b2.call(_a, document);
    return $("#modal-body");
  }
  function closeModal(persist = true) {
    var _a, _b2;
    if (ui.kind === "death" || ui.kind === "fate") return;
    frozenFrame = false;
    flushSettings();
    importRequest++;
    if (ui.kind) sound.play("ui");
    equipmentConnectorCleanup();
    (_a = C.VestryView) == null ? void 0 : _a.hideTooltip();
    ui = { kind: null, speaker: null };
    hideModalLayer();
    if (game) game.paused = !started;
    recordKey = null;
    resetInput();
    (_b2 = sound.scene) == null ? void 0 : _b2.call(sound, started ? null : "title");
    sound.pause(!started);
    if (persist) save();
  }
  function button(parent, label, fn, options = {}) {
    const b = document.createElement("button");
    b.textContent = label;
    if (options.className) b.className = options.className;
    if (options.disabled) b.disabled = true;
    b.onclick = () => {
      sound.play("ui");
      fn();
    };
    parent.append(b);
    return b;
  }
  function textModal(title, text) {
    var _a, _b2;
    const b = openModal("text", title);
    folio();
    b.innerHTML = '<div class="dialogue-text">' + esc((_b2 = (_a = C.say) == null ? void 0 : _a.call(C, text)) != null ? _b2 : text).replace(/\n/g, "<br>") + '</div><div class="actions"></div>';
    button(b.querySelector(".actions"), "Continue", closeModal, { className: "primary" });
  }
  function choiceModal(d) {
    var _a;
    const b = openModal("text", d.title);
    folio();
    $("#modal").classList.add("choice-window");
    if (d.music) (_a = sound.scene) == null ? void 0 : _a.call(sound, d.music);
    b.innerHTML = '<div class="dialogue-text">' + esc(d.text).replace(/\n/g, "<br>") + '</div><div class="choice-options"></div>';
    for (const o of d.options) {
      const bt = button(
        b.querySelector(".choice-options"),
        "",
        () => {
          const out = game.choose(o.id);
          if (typeof out === "string") textModal(d.title, out);
          else if (!game.pendingChoice) closeModal();
        },
        { disabled: o.disabled, className: "technique-choice choice-option" }
      );
      bt.innerHTML = "<span>" + esc(o.label) + "</span>" + (o.detail ? "<small>" + esc(o.detail) + "</small>" : "");
    }
  }
  function start(load = false, imported, choice) {
    var _a, _b2, _c2, _d2, _e, _f, _g, _h, _i, _j;
    const result = imported != null ? imported : load ? readSave() : trial();
    if (!result) {
      if (!C.lastStartError) C.lastStartError = new Error("The new journey could not be prepared.");
      updateContinue(null);
      return false;
    }
    const primary = imported || !load ? expectedPrimary : result.primary;
    if (inspect(primary).kind === "unsupported" && !window.confirm(
      "A newer build saved this journey. Replace it and keep the original in Settings for export?"
    )) {
      if (!started) $("#title-screen").hidden = false;
      return false;
    }
    C.lastStartError = null;
    const old = { game, renderer, items: C.ITEMS, pendingBackup, nextBackup, expectedPrimary, conflict };
    try {
      C.ITEMS = result.items;
      game = result.candidate;
      Object.assign(game.settings, {
        ...globalSettings,
        keys: C.mergeKeys({ ...game.settings.keys, ...globalSettings.keys })
      });
      if (choice) game.createPilgrim(choice);
      renderer = new C.Renderer($("#world"), game);
      refresh();
      try {
        sound.init();
        sound.apply(game.settings);
        (_a = sound.prepare) == null ? void 0 : _a.call(sound, game);
      } catch (soundErr) {
        C.lastSoundError = soundErr;
      }
      pendingBackup = !load || !!imported;
      nextBackup = 0;
      if (imported) writeSave(snapshot());
      else if (load) {
        expectedPrimary = result.primary;
        conflict = false;
      }
    } catch (err) {
      C.lastStartError = err;
      if (renderer !== old.renderer) (_b2 = renderer == null ? void 0 : renderer.disposeTerrain) == null ? void 0 : _b2.call(renderer);
      const stale = conflict;
      ({ game, renderer, items: C.ITEMS, pendingBackup, nextBackup, expectedPrimary, conflict } = old);
      if (stale && started) {
        conflict = true;
        reportSave(false);
      }
      if (started) {
        sound.apply(game.settings);
        (_c2 = sound.prepare) == null ? void 0 : _c2.call(sound, game);
        refresh();
      } else sound.apply(titleSettings());
      return false;
    }
    (_e = (_d2 = old.renderer) == null ? void 0 : _d2.disposeTerrain) == null ? void 0 : _e.call(_d2);
    game.onEvent = onEvent;
    game.audio = sound;
    started = true;
    $("#title-screen").hidden = true;
    $("#hud").hidden = false;
    $("#loading").hidden = true;
    closeModal(false);
    awaitArt();
    if (imported) reportSave(true);
    else save();
    if (result.recovered) toast("Journey recovered", "The last working copy was loaded.");
    if (!load && !(choice == null ? void 0 : choice.prologue))
      toast(
        "Bellhollow needs you",
        "The village looks quiet. Explore, speak to the villagers, and visit Mara when you are ready."
      );
    openJudgement();
    try {
      (_j = (_i = (_h = (_g = (_f = window.navigator) == null ? void 0 : _f.storage) == null ? void 0 : _g.persist) == null ? void 0 : _h.call(_g)) == null ? void 0 : _i.catch) == null ? void 0 : _j.call(_i, () => {
      });
    } catch {
    }
    return true;
  }
  function awaitArt() {
    var _a;
    const art = (_a = window.ClericBoot) == null ? void 0 : _a.background;
    if (!(art == null ? void 0 : art.complete) || art.complete()) return;
    const owner = game, since = Date.now(), veil = document.createElement("div");
    veil.id = "art-veil";
    veil.setAttribute("role", "status");
    veil.innerHTML = sigil() + "<p>Lighting the lanterns\u2026</p><i><b></b></i>";
    $("#game-root").append(veil);
    game.paused = true;
    const watch = setInterval(() => {
      veil.querySelector("b").style.width = art.progress() * 100 + "%";
      if (!art.complete() && Date.now() - since < 3e4) return;
      clearInterval(watch);
      if (game === owner && started && !ui.kind) game.paused = false;
      frozenFrame = false;
      veil.classList.add("lifting");
      setTimeout(() => veil.remove(), 450);
    }, 60);
  }
  function rememberPrimary() {
    try {
      expectedPrimary = localStorage.getItem(C.SAVE_KEY);
    } catch {
      expectedPrimary = void 0;
    }
    conflict = false;
  }
  function newGame() {
    rememberPrimary();
    if (readSave() || inspect(expectedPrimary).kind === "unsupported") {
      const b = openModal(
        "new",
        "Begin a new pilgrimage",
        "Your existing journey will be replaced when you begin."
      );
      b.innerHTML = '<p class="dialogue-text">Another cleric takes the road to Bellhollow. A new pilgrimage creates new dungeon layouts. Continuing a saved journey keeps its explored halls, fallen enemies and opened chests.</p><div class="actions"></div>';
      button(b.querySelector(".actions"), "Keep my journey", closeModal);
      button(b.querySelector(".actions"), "Begin a new journey", beginNew, {
        className: "primary"
      });
    } else beginNew();
  }
  function beginNew() {
    var _a;
    closeModal();
    if (!((_a = C.VestryView) == null ? void 0 : _a.creation)) return start(false);
    $("#title-screen").hidden = true;
    if (!started) {
      if (sound.scene) sound.scene("title");
      kickTitleTrack();
    }
    C.VestryView.creation({
      button,
      sound,
      done(choice, after) {
        if (!C.Prologue || !C.prologueWanted("new")) return start(false, void 0, choice);
        C.Prologue.play({
          pilgrim: choice,
          sound,
          onDone(result) {
            var _a2, _b2;
            if (start(false, void 0, { ...choice, prologue: true })) {
              (_a2 = after == null ? void 0 : after.ok) == null ? void 0 : _a2.call(after);
              (_b2 = game.prologueHandoff) == null ? void 0 : _b2.call(game, result);
            } else if (after == null ? void 0 : after.fail) after.fail();
            else $("#title-screen").hidden = false;
          }
        });
        return "pending";
      },
      cancel() {
        $("#title-screen").hidden = false;
      }
    });
  }
  let guideShown = "";
  function refresh() {
    var _a, _b2, _c2, _d2, _e, _f, _g, _h, _i, _j, _k, _l, _m, _n;
    if (!game) return;
    const p = game.player, f = game.flags;
    $("#area-name").textContent = game.map.name;
    const region = (_a = game.map.landmarks) == null ? void 0 : _a.filter((o) => Math.hypot(o.x - p.x, o.y - p.y) < 16).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    $("#region-label").textContent = (region == null ? void 0 : region.name) || (game.safe() ? "Bellhollow" : game.area === "village" ? "Village outskirts" : game.map.name);
    let chapter = f.saintDefeated ? "DAWN RETURNS" : f.finalOpen ? "ACT IV \xB7 THE LAST TOLL" : f.archiveOpen ? "ACT III \xB7 THE PRIOR\u2019S LIES" : f.confession ? "ACT II \xB7 THE FOREST AND THE MILL" : "ACT I \xB7 THE SILENT CHAPEL";
    $("#chapter").textContent = ((_b2 = game.storyChapter) == null ? void 0 : _b2.call(game)) || chapter;
    let q = C.activeQuest(f);
    if (/^mill/.test(game.area) && !f.millDone && f.millOpen) q = C.QUESTS[5];
    if (/^forest/.test(game.area) && !f.forestDone && f.forestOpen) q = C.QUESTS[4];
    if (game.area === "inn")
      q = {
        title: "The Wayfarer\u2019s Rest",
        hint: () => "Speak to Ivo, rest by the hearth, or return to the village."
      };
    if (game.area === "quarry")
      q = {
        title: "The stonebound keeper",
        hint: () => f.quarryWardenDefeated ? "Recover the survey folio and take it to Elian." : "Break the burial seals and free the keeper."
      };
    if (game.area === "marshvault")
      q = {
        title: "The lost survey maps",
        hint: () => f.surveyMarsh ? "Return the recovered folio to Elian." : "Find the survey folio in the sunken archive."
      };
    if (game.areaQuest) {
      const local = game.areaQuest();
      if (local)
        q = {
          title: local.title,
          hint: () => typeof local.hint === "function" ? local.hint(f) : local.hint
        };
    }
    const peacefulEnding = f.ending && game.area === "village" && !game.flags.trackedAdventure && (f.ab_started || !f.saintDefeated);
    $("#quest-name").textContent = peacefulEnding ? ((_d2 = (_c2 = game.storyEnding) == null ? void 0 : _c2.call(game)) == null ? void 0 : _d2.title) || "Bellhollow is free" : q.title;
    $("#quest-hint").textContent = peacefulEnding ? "Explore what remains. Your choices have become the village\u2019s future." : q.hint(f);
    teachRing($("#quest-hint").textContent);
    $("#hp-fill").style.height = 100 * p.hp / game.maxHP() + "%";
    $("#hp-number").textContent = Math.ceil(p.hp);
    $("#hp-max").textContent = Math.ceil(p.hp) + " / " + game.maxHP();
    $("#faith-fill").style.height = 100 * p.faith / game.maxFaith() + "%";
    $("#faith-number").textContent = Math.floor(p.faith);
    $("#faith-max").textContent = Math.floor(p.faith) + " / " + game.maxFaith();
    (_e = C.VestryView) == null ? void 0 : _e.updateHud(game);
    for (const count of document.querySelectorAll(".phial-count")) {
      const level = Number(count.textContent) / C.PHIAL_TUNING.cap;
      count.parentElement.style.setProperty("--phial-level", level);
    }
    const d = C.DOMAINS[p.domain];
    $("#loadout-name").textContent = d.god.toUpperCase() + (p.secondary ? " + " + C.DOMAINS[p.secondary].god.toUpperCase() : "") + " \xB7 " + C.CALLINGS[p.calling].name.toUpperCase();
    $("#skill1-icon").dataset.domain = p.domain;
    $("#skill2-icon").dataset.domain = p.secondary || "consecrate";
    $("#skill1-name").textContent = ((_f = game.skillName) == null ? void 0 : _f.call(game, 1)) || d.skill1;
    $("#skill2-name").textContent = ((_g = game.skillName) == null ? void 0 : _g.call(game, 2)) || d.skill2;
    if ($("#journey-level")) {
      $("#journey-level").textContent = "LEVEL " + p.level;
      $("#journey-gold").textContent = p.gold + " GOLD";
      $("#journey-xp").style.width = Math.min(100, p.xp / (p.level * 65) * 100) + "%";
      $("#journey-progress").title = p.xp + " / " + p.level * 65 + " experience";
    }
    for (const [id, key2, total] of [
      ["heal", "healCD", p.mendStyle === "quick" ? 3 : 4],
      ["skill1", "skill1CD", 4.2],
      ["skill2", "skill2CD", p.secondary ? 5.5 : 9]
    ])
      for (const s of ["#cd-", "#tcd-"])
        $(s + id).style.height = Math.min(100, 100 * p[key2] / total) + "%";
    for (const button2 of document.querySelectorAll("[data-melee]")) {
      const kind = button2.dataset.melee, a = game.meleeState(kind), key2 = game.settings.keys[kind];
      button2.querySelector("kbd").textContent = key2.toUpperCase() + (kind === "fast" ? " / LMB" : "");
      button2.title = a.name + " (" + key2.toUpperCase() + ") \xB7 " + a.text + (kind === "fast" ? "" : " Cooldown: " + a.cooldown + "s.");
      button2.setAttribute("aria-label", button2.title);
      button2.disabled = game.paused || p.hp <= 0 || a.remaining > 0.01 || !!p.healCast || p.guard;
      button2.classList.toggle("striking", p.attack > 0 && p.meleeKind === kind);
      button2.querySelector("i").style.height = Math.min(100, 100 * a.remaining / a.cooldown) + "%";
      button2.querySelector(".melee-time").textContent = a.remaining > 0.15 ? a.remaining.toFixed(1) : "";
      if (kind === "fast") continue;
      const thumb = $('[data-touch="' + kind + '"]');
      thumb.classList.toggle("striking", p.attack > 0 && p.meleeKind === kind);
      const rest = ((_h = p.meleeCooldowns) == null ? void 0 : _h[kind]) || 0;
      $("#tcd-" + kind).style.height = Math.min(100, 100 * rest / a.cooldown) + "%";
      thumb.querySelector(".tcd-time").textContent = rest > 0.95 ? Math.ceil(rest) : "";
    }
    for (const id of ["heal", "skill1", "skill2"])
      document.querySelector('[data-action="' + id + '"] kbd').textContent = game.settings.keys[id].toUpperCase();
    for (const button2 of document.querySelectorAll('[data-action="guard"], [data-touch="guard"]'))
      button2.setAttribute("aria-pressed", String(!!p.guard));
    const key = (id) => C.keyLabel(game.settings, id);
    for (const [id, label] of [["journal", "Journal"], ["inventory", "Character"], ["skills", "Skills"], ["map", "Map & routes"]]) {
      const nav = $('[data-action="' + id + '"]');
      nav.querySelector("kbd").textContent = key(id);
      nav.title = label + " (" + key(id) + ")";
    }
    const touch = document.body.classList.contains("touch");
    $("#interact-hint kbd").textContent = touch ? "Use" : key("interact");
    $('[data-touch="interact"]').textContent = "Use";
    for (const id of ["skill1", "skill2"]) {
      const prayer = $('[data-touch="' + id + '"]');
      prayer.dataset.domain = $("#" + id + "-icon").dataset.domain;
      prayer.title = $("#" + id + "-name").textContent;
      prayer.setAttribute("aria-label", prayer.title);
    }
    $(".controls-hint").textContent = "Click or " + ["up", "left", "down", "right"].map(key).join("") + " move \xB7 Hold " + key("fast") + " or LMB to strike \xB7 Space / RMB guard \xB7 " + key("interact") + " interact";
    const progress = (_i = game.progressionState) == null ? void 0 : _i.call(game), growthButton = $("#growth-ready");
    if (growthButton) {
      const available = (progress == null ? void 0 : progress.available) || 0;
      growthButton.hidden = !available && !p.points;
      growthButton.textContent = available ? "Choose a mastery \xB7 " + available + " ready" : "Develop your character \xB7 " + C.count(p.points, "point");
    }
    const arena = game.setpiece, boss = (arena == null ? void 0 : arena.sealed) && arena.enemy.hp > 0 ? arena.enemy : game.enemies.find(
      (e) => e.boss && e.active && e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 12
    );
    const bossbar = $("#bossbar");
    bossbar.hidden = !boss;
    (_k = (_j = document.body) == null ? void 0 : _j.classList) == null ? void 0 : _k.toggle("boss-fight", !!boss);
    const bossLine = boss && (arena == null ? void 0 : arena.enemy) === boss && arena.lineUntil > game.time;
    (_l = C.setpieceLine) == null ? void 0 : _l.call(C, bossbar, bossLine ? arena : null, game.time);
    if (boss) {
      $("#boss-name").textContent = C.bosses[boss.type].name;
      $("#boss-health").style.width = 100 * boss.hp / boss.maxHP + "%";
      $("#boss-hint").textContent = boss.type === "saint" && game.flags.st_plan ? game.storyFinalReady() ? "The binding is broken. Defeat the will inside the bell." : game.flags.st_plan === "release" ? "Protect the three release stations. Mend restores their wards." : game.flags.st_plan === "command" ? "Claim the numbered stations and defeat their resisting echoes." : "Break all covenant seals before the final blow." : C.bosses[boss.type].phaseText;
      $("#boss-hint").hidden = !!bossLine;
    }
    const plate = $("#foe-plate");
    const stacked = !bossbar.hidden && !plate.hidden;
    plate.classList.toggle("under-boss", stacked);
    if (stacked && bossbar.offsetHeight) {
      plate.style.top = bossbar.offsetTop + bossbar.offsetHeight + 6 + "px";
      plate.style.left = bossbar.offsetLeft + "px";
    } else if (plate.style.top) {
      plate.style.top = "";
      plate.style.left = "";
    }
    const target = game.objective();
    const guide = target ? "Follow: " + (target.boss ? C.bosses[target.type].name : target.type === "npc" ? C.NPCS[target.npc].name : target.label || "the marked foe") : "Follow the trail";
    const guideButton = $("#quest-guide"), guideHtml = esc(guide) + (document.body.classList.contains("touch") ? "" : " <kbd>G</kbd>");
    if (guideButton.innerHTML !== guideHtml && guideShown !== guideHtml) guideButton.innerHTML = guideShown = guideHtml;
    $("#village-directory").hidden = game.area !== "village";
    if (renderer && $("#mini-map")) {
      renderer.drawMap($("#mini-map"));
      $("#mini-map").setAttribute(
        "aria-label",
        "Area map with a gold route to the current objective"
      );
    }
    const near = game.nearest();
    $("#interact-hint").hidden = !near || game.paused;
    if (near)
      $("#interact-hint span").textContent = near.type === "npc" ? "Speak to " + C.NPCS[near.npc].name : near.type === "gift" && game.giftHint ? game.giftHint(near) : near.label;
    (_n = (_m = C.VestryView) == null ? void 0 : _m.settleHud) == null ? void 0 : _n.call(_m);
  }
  function talk(id, reply) {
    var _a, _b2, _c2, _d2;
    const judgment = id === "corven-fate";
    const data = judgment ? {
      npc: C.NPCS.corven,
      topicTitle: "The prior\u2019s judgment",
      text: "Corven kneels beside the shattered lectern. \u201CThree winters I kept them breathing,\u201D he says. \u201CRemember that when the fourth one comes.\u201D The imprisoned voices no longer answer him. He waits for your judgment.",
      options: [
        ["Take him back to stand before the village.", "captured", "Answer to the village"],
        ["End his life here.", "killed", "Pass judgment"]
      ].map(([label, val, topic]) => ({
        label,
        topic,
        group: "task",
        action: () => {
          game.flag("corvenFate", val);
          game.addNote(
            "Corven\u2019s fate",
            val === "captured" ? "Corven will answer to the people he bound." : "Corven died beneath the monastery. His altered covenant remains as evidence."
          );
          ui.kind = "";
          closeModal();
        }
      }))
    } : C.dialogue(game, id, reply);
    if (!data) return;
    const { npc, text, options: opts } = data, b = openModal(judgment ? "fate" : "dialog", "Voices of Bellhollow", "", true), modal = $("#modal");
    ui.speaker = id;
    if (judgment) $(".close").hidden = true;
    if (id === "st_council" && ((_a = game.hearingCases) == null ? void 0 : _a.call(game).length)) (_b2 = sound.scene) == null ? void 0 : _b2.call(sound, "hearing");
    modal.classList.add("conversation-screen");
    folio(false);
    modal.querySelector(".modal-top .eyebrow").textContent = judgment ? "THE ALTERED COVENANT" : "A CONVERSATION";
    const portraitId = judgment ? "corven" : id, hasPortrait = !!npc.art || ["mara", "hester", "tomas", "rowan", "nella", "corven"].includes(portraitId);
    const portrait = hasPortrait ? '<canvas class="conversation-portrait" role="img" aria-label="Portrait of ' + esc(npc.name) + '"></canvas>' : '<div class="conversation-monogram" aria-hidden="true">' + sigil(
      npc.name.split(" ").filter((w) => /^[A-Z]/.test(w) && w !== "The").map((w) => w[0]).slice(-2).join("")
    ) + "</div>";
    b.innerHTML = '<div class="conversation-folio"><aside class="conversation-speaker"><div class="conversation-portrait-frame">' + portrait + '</div><span class="conversation-identity-rule" aria-hidden="true">\u2727</span><h3 id="conversation-name">' + esc(npc.name) + '</h3><p class="conversation-role">' + esc(npc.role) + '</p><span class="conversation-place">' + esc(game.map.name) + '</span></aside><div class="conversation-page"><section class="conversation-passage" tabindex="-1" aria-labelledby="conversation-topic"><span class="eyebrow">' + (judgment ? "THE BELLBINDER IS SAFE IN YOUR PACK" : "THEIR WORDS") + '</span><h3 id="conversation-topic">' + esc(
      data.topicTitle || (judgment ? "The prior\u2019s judgment" : reply !== void 0 && lastAsked ? lastAsked : "A word with " + C.shortName(npc.name))
    ) + '</h3><div class="dialogue-text">' + String(text != null ? text : "").split(/\n\s*\n|\n/).map((p) => {
      var _a2, _b3;
      return "<p>" + esc((_b3 = (_a2 = C.say) == null ? void 0 : _a2.call(C, p)) != null ? _b3 : p) + "</p>";
    }).join("") + '</div></section><div class="conversation-choices"></div></div></div><footer class="conversation-footer"><span>Words open roads. Promises carry weight.</span><div class="conversation-farewell"></div></footer>';
    if (hasPortrait) renderer == null ? void 0 : renderer.portrait(b.querySelector("canvas"), portraitId);
    const groups = [
      ["task", "Your response", "Choose your words"],
      ["conversation", "Ask about", "People, memories & beliefs"]
    ];
    for (const [group, title, subtitle] of groups) {
      const choices = opts.filter(
        (o) => (o.group === "conversation" ? "conversation" : "task") === group
      );
      if (!choices.length) continue;
      const section = document.createElement("section");
      section.className = "conversation-choice-group " + (group === "conversation" ? "conversation-subjects" : "conversation-responses");
      section.innerHTML = '<div class="conversation-section-heading"><h4>' + title + "</h4><span>" + subtitle + '</span></div><div class="dialogue-options"></div>';
      b.querySelector(".conversation-choices").append(section);
      const list = section.querySelector(".dialogue-options");
      for (const o of choices) {
        const bt = button(
          list,
          "",
          () => {
            lastAsked = o.topic || o.label.replace(/[.?!]$/, "");
            const answer = o.action();
            if (ui.kind === "dialog" && ui.speaker === id) talk(id, answer || void 0);
          },
          { className: "conversation-option" + (o.heard ? " heard" : ""), disabled: !!o.disabled }
        );
        bt.title = o.label;
        bt.setAttribute("aria-label", o.label + (o.heard ? " \u2014 previously discussed" : ""));
        bt.innerHTML = '<span class="conversation-option-mark" aria-hidden="true">' + (group === "conversation" ? "\u25C7" : "\u203A") + '</span><span class="conversation-option-copy">' + (o.topic ? "<strong>" + esc(o.topic) + "</strong>" : "") + '<span class="conversation-option-label">' + esc(o.label) + "</span>" + (o.hint ? "<small>" + esc((_d2 = (_c2 = C.say) == null ? void 0 : _c2.call(C, o.hint)) != null ? _d2 : o.hint) + "</small>" : "") + "</span>" + (o.heard ? '<span class="conversation-heard">Discussed</span>' : "");
      }
    }
    if (judgment)
      b.querySelector(".conversation-footer>span").textContent = "He will not rise until you have answered.";
    else
      button(b.querySelector(".conversation-farewell"), "Leave conversation", closeModal, {
        className: "conversation-leave"
      });
    modal.scrollTop = 0;
    b.scrollTop = 0;
    b.querySelector(".conversation-passage").focus({ preventScroll: true });
  }
  function callingTraining() {
    const b = openModal(
      "training",
      "Choose your calling",
      "Both paths keep the mace and the power to mend. You can change at a shrine."
    );
    b.innerHTML = '<div class="choice-grid"></div>';
    for (const [id, c] of Object.entries(C.CALLINGS)) {
      const bt = button(
        b.querySelector(".choice-grid"),
        c.name,
        () => {
          game.player.calling = id;
          game.flag("trained");
          game.reward(
            "Your vigil begins",
            game.flags.cryptOpen === false ? "Help Lysa first. Mara will open the crypt." : "The crypt is open. Follow the west burial road to the old cemetery.",
            25
          );
          closeModal();
        },
        { className: "choice" }
      );
      bt.innerHTML = "<strong>" + c.name + "</strong><p>" + c.text + "</p><p>" + c.vow + "</p>";
    }
  }
  function shrine(rest = false) {
    const p = game.player, b = openModal(
      "shrine",
      "A place to renew your vows",
      "Vitality restored. Change divine powers and calling freely."
    );
    game.player.hp = game.maxHP();
    game.player.faith = game.maxFaith();
    let selection = { domain: p.domain, secondary: p.secondary, calling: p.calling };
    function draw() {
      b.innerHTML = '<span class="eyebrow">YOUR PRINCIPAL DEVOTION</span><div class="choice-grid" id="domain-grid"></div><div class="divider"></div><span class="eyebrow">BORROWED POWER</span><div class="tabs" id="secondary-tabs"></div><div class="card" id="combo-preview"></div><div class="tabs" id="calling-tabs"></div><div class="note">' + esc(C.DOMAINS[selection.domain].mace) + "<br>" + esc(C.DOMAINS[selection.domain].heal) + '</div><div class="actions"></div>';
      for (const [id, d] of Object.entries(C.DOMAINS)) {
        let lock = !p.unlocked.includes(id);
        const bt = button(
          b.querySelector("#domain-grid"),
          d.god,
          () => {
            selection.domain = id;
            if (selection.secondary === id) selection.secondary = null;
            draw();
          },
          { className: "choice" + (selection.domain === id ? " active" : ""), disabled: lock }
        );
        bt.innerHTML = '<span class="symbol">' + d.symbol + "</span><strong>" + d.god + "</strong><p>" + d.name + " \xB7 " + (lock ? "Find this god\u2019s altar." : esc(d.about)) + "</p>";
      }
      const tabs = b.querySelector("#secondary-tabs");
      button(
        tabs,
        "Deepen one faith",
        () => {
          selection.secondary = null;
          draw();
        },
        { className: selection.secondary ? "" : "active" }
      );
      for (const id of p.unlocked)
        if (id !== selection.domain)
          button(
            tabs,
            C.DOMAINS[id].name,
            () => {
              selection.secondary = id;
              draw();
            },
            {
              className: selection.secondary === id ? "active" : "",
              disabled: !game.flags.borrowed
            }
          );
      const co = selection.secondary ? C.COMBOS[[selection.domain, selection.secondary].sort().join("+")] : null;
      b.querySelector("#combo-preview").innerHTML = "<h3>" + esc(co ? co.name : "An undivided devotion") + "</h3><p>" + esc(
        co ? co.text : "Your principal power gains 20% more ability damage. Find the broken altar in the crypt to borrow another power."
      ) + "</p>";
      for (const [id, c] of Object.entries(C.CALLINGS))
        button(
          b.querySelector("#calling-tabs"),
          c.name,
          () => {
            selection.calling = id;
            draw();
          },
          { className: selection.calling === id ? "active" : "" }
        );
      button(
        b.querySelector(".actions"),
        "Renew these vows",
        () => {
          game.setLoadout(selection.domain, selection.secondary, selection.calling);
          game.sound("heal");
          closeModal();
        },
        { className: "primary" }
      );
    }
    draw();
  }
  const slotNames = {
    weapon: "Mace",
    offhand: "Shield / focus",
    body: "Vestments",
    head: "Head",
    hands: "Hands",
    legs: "Legs",
    boots: "Boots",
    amulet: "Amulet",
    ring: "First ring",
    ring2: "Second ring"
  };
  const number = (n) => Number.isInteger(n) ? String(n) : Number(n).toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  function itemStats(it) {
    return [
      ["Damage", it.damage],
      ["Attack interval", it.speed, "s"],
      ["Reach", it.range],
      ["Armour", it.armor],
      ["Vitality", it.health],
      ["Devotion", it.faith],
      ["Stagger", it.stagger],
      ["Mend", it.mendBonus],
      ["Ritual power", it.spellPower],
      ["Devotion on hit", it.faithOnHit],
      ["Guard reduction", it.guardBonus ? it.guardBonus * 100 : 0, "%"]
    ].filter(([, v]) => v).map(([name, v, unit]) => name + " " + number(v) + (unit || "")).join(" \xB7 ");
  }
  function costText(cost) {
    return typeof cost === "number" ? cost + " gold" : ((cost == null ? void 0 : cost.gold) || 0) + " gold" + ((cost == null ? void 0 : cost.scrap) ? " + " + C.count(cost.scrap, "fragment") : "");
  }
  function inventory(filter = "all", tab = "equipment", selectedSlot = null, selectedItem = null) {
    var _a, _b2, _c2, _d2;
    const p = game.player, view = C.EquipmentView, vestry = C.VestryView, slotList = (view == null ? void 0 : view.slots) || C.EQUIPMENT_SLOTS || Object.keys(p.equipment), names = (view == null ? void 0 : view.slotNames) || slotNames;
    if (tab === "development") tab = "skills";
    const background = (_a = C.BACKGROUNDS) == null ? void 0 : _a[p.background];
    const b = openModal(
      "inventory",
      ((_b2 = game.pilgrimName) == null ? void 0 : _b2.call(game)) || "The pilgrim",
      C.DOMAINS[p.domain].god + " \xB7 " + C.CALLINGS[p.calling].name + " \xB7 Level " + p.level + (game.flags.st_shrine_done ? " \xB7 " + (((_d2 = (_c2 = C.STORY_LESSONS) == null ? void 0 : _c2[game.flags.st_shrine_domain]) == null ? void 0 : _d2.name) || "Lesson unavailable") : "") + (background ? " \xB7 " + background.name : ""),
      true
    );
    $("#modal").classList.add("character-screen", "vestry-screen");
    let state = {
      filter,
      tab,
      slot: selectedSlot,
      item: selectedItem,
      salvage: false,
      marked: /* @__PURE__ */ new Set(),
      ceiling: "common"
    };
    const fmt = (n, key) => number(key === "guardBonus" ? n * 100 : n) + (key === "guardBonus" ? "%" : key === "speed" || key === "stagger" ? " s" : "");
    const compatible = (it, slot) => {
      var _a2;
      return (_a2 = view == null ? void 0 : view.compatible(it, slot)) != null ? _a2 : slot === "ring2" ? it.slot === "ring" : it.slot === slot;
    };
    const icon = (it) => (view == null ? void 0 : view.icon(it)) || '<span aria-hidden="true">\u25C7</span>';
    const ctx = { sound, button, esc, redraw: () => draw(), toast, number };
    function draw() {
      var _a2, _b3, _c3, _d3;
      equipmentConnectorCleanup();
      equipmentConnectorCleanup = () => {
      };
      vestry == null ? void 0 : vestry.hideTooltip();
      const previousGrid = b.querySelector(".satchel-grid"), scrollTop = (previousGrid == null ? void 0 : previousGrid.scrollTop) || 0, active = document.activeElement, hadFocus = b.contains(active), focusItem = (_a2 = active == null ? void 0 : active.dataset) == null ? void 0 : _a2.itemId, focusSlot = (_b3 = active == null ? void 0 : active.dataset) == null ? void 0 : _b3.slot, focusKey = (_c3 = active == null ? void 0 : active.dataset) == null ? void 0 : _c3.focusKey, focusText = hadFocus && (active == null ? void 0 : active.tagName) === "BUTTON" ? active.textContent : null;
      const restore = () => {
        const grid = b.querySelector(".satchel-grid");
        if (grid) grid.scrollTop = scrollTop;
        if (!hadFocus) return;
        const buttons = Array.from(b.querySelectorAll("button"));
        const target = buttons.find(
          (bt) => focusItem ? bt.dataset.itemId === focusItem : focusSlot ? bt.dataset.slot === focusSlot : focusKey ? bt.dataset.focusKey === focusKey : focusText && bt.textContent === focusText
        ) || buttons.find((bt) => state.slot && bt.dataset.slot === state.slot);
        if (target && !target.disabled) target.focus({ preventScroll: true });
      };
      const progression = (_d3 = game.progressionState) == null ? void 0 : _d3.call(game), available = (progression == null ? void 0 : progression.available) || 0;
      b.innerHTML = '<div class="character-navigation"><div class="character-tabs" role="tablist" aria-label="Character sections"></div><span class="character-currency">' + p.gold + " gold <i>\xB7</i> " + (p.scrap || 0) + " fragments <i>\xB7</i> " + (p.namingTapers || 0) + ((p.namingTapers || 0) === 1 ? " naming taper" : " naming tapers") + '</span></div><div id="character-page"></div>';
      for (const [id, label, key] of [
        ["equipment", "Equipment", game.settings.keys.inventory],
        ["appearance", "Appearance"],
        [
          "skills",
          "Skills" + (p.points || available ? " \xB7 " + (p.points + available) + " ready" : ""),
          game.settings.keys.skills
        ],
        ["stats", "Stats"]
      ]) {
        const bt = button(
          b.querySelector(".character-tabs"),
          label,
          () => {
            state.tab = id;
            draw();
          },
          { className: state.tab === id ? "active" : "" }
        );
        bt.dataset.tab = id;
        bt.setAttribute("role", "tab");
        bt.setAttribute("aria-selected", state.tab === id);
        if (key) bt.title = label + " (" + key.toUpperCase() + ")";
      }
      const page = b.querySelector("#character-page");
      page.dataset.tab = state.tab;
      if (state.tab === "appearance" && vestry) {
        equipmentConnectorCleanup = vestry.appearance(page, game, ctx) || (() => {
        });
        restore();
        return;
      }
      if (state.tab === "skills" && vestry) {
        equipmentConnectorCleanup = vestry.skills(page, game, ctx) || (() => {
        });
        restore();
        return;
      }
      if (state.tab === "stats") {
        drawStats(page);
        restore();
        return;
      }
      drawEquipment(page);
      restore();
    }
    function drawStats(host) {
      var _a2, _b3, _c3;
      vestry == null ? void 0 : vestry.stats(host, game, ctx);
      (_a2 = C.drawBookOfHours) == null ? void 0 : _a2.call(C, host, game);
      (_b3 = C.drawLedger) == null ? void 0 : _b3.call(C, host, game);
      (_c3 = C.drawTolls) == null ? void 0 : _c3.call(C, host, game);
    }
    function cell(it) {
      return '<span class="satchel-icon">' + icon(it) + "</span>" + ((it == null ? void 0 : it.upgradeLevel) ? '<span class="forge-badge">+' + it.upgradeLevel + "</span>" : "");
    }
    function drawEquipment(host) {
      var _a2, _b3, _c3, _d3, _e, _f, _g, _h;
      const cover = (view == null ? void 0 : view.coverage(p)) || [], look = ((_a2 = game.look) == null ? void 0 : _a2.call(game)) || {};
      host.innerHTML = '<div class="equipment-workspace"><section class="worn-panel" aria-label="Equipped items"><div class="equipment-section-heading"><h3>Worn & carried</h3><span>' + C.say("Select a body slot") + '</span></div><div class="paper-doll vestry-lit"><div class="vestry-pedestal" aria-hidden="true"></div><svg class="equipment-connectors" aria-hidden="true"></svg><div class="equipment-figure" data-look="' + esc(JSON.stringify(look)) + '">' + ((view == null ? void 0 : view.figure(p, state.slot, ((_b3 = C.LookArt) == null ? void 0 : _b3.figureHref(look)) || void 0)) || "") + '</div><div class="anatomy-slots"></div></div><div class="coverage-summary" aria-label="Protection by body part"></div><p class="coverage-key"><span class="key-armored"></span>Armour <span class="key-cloth"></span>Cloth <span class="key-empty"></span>Empty slot</p><div class="character-stats"></div></section><section class="carried-panel"><div class="equipment-section-heading"><h3>Bag <small></small></h3><div class="bag-tools"></div></div><div class="satchel-filters" role="group" aria-label="Filter the bag"></div><div class="satchel-context"></div><div class="satchel-grid" aria-label="Your bag"></div><div class="salvage-bar" hidden></div><div class="item-inspector" aria-live="polite"></div></section></div>';
      (_c3 = C.LookArt) == null ? void 0 : _c3.dress(host);
      const slots = host.querySelector(".anatomy-slots");
      for (const slot of slotList) {
        const id = p.equipment[slot], it = view.displayItem(id), slotButton = button(
          slots,
          "",
          () => {
            state.slot = slot;
            state.filter = "all";
            state.item = id || game.bagItems({ slot })[0] || null;
            draw();
          },
          {
            className: "anatomy-slot slot-" + slot + (it ? " filled" : " empty") + (state.slot === slot ? " selected" : "")
          }
        );
        slotButton.dataset.slot = slot;
        slotButton.title = (names[slot] || slot) + ": " + ((it == null ? void 0 : it.name) || "Empty") + " \xB7 choose equipment";
        slotButton.setAttribute("aria-label", slotButton.title);
        slotButton.setAttribute("aria-pressed", state.slot === slot);
        slotButton.innerHTML = '<span class="anatomy-name">' + esc(names[slot] || slot) + '</span><span class="anatomy-icon' + (it ? " item-frame rarity-" + (it.tier || "common") : "") + '">' + icon(it || slot) + "</span>" + ((it == null ? void 0 : it.upgradeLevel) ? '<span class="forge-badge">+' + it.upgradeLevel + "</span>" : "") + '<span class="anatomy-item ' + (it ? "tier-" + it.tier : "") + '">' + esc((it == null ? void 0 : it.name) || "Empty") + "</span>";
        if (it) vestry == null ? void 0 : vestry.attachTooltip(slotButton, () => vestry.itemTooltip(game, id, slot));
      }
      equipmentConnectorCleanup = (view == null ? void 0 : view.connect(host.querySelector(".paper-doll"))) || (() => {
      });
      const coverage = host.querySelector(".coverage-summary");
      for (const part of cover) {
        const e = document.createElement("div");
        e.className = "coverage-part " + part.kind + (state.slot === part.slot ? " selected" : "");
        e.innerHTML = "<span>" + esc(part.name) + "</span><strong>" + esc(part.kind === "empty" ? "Empty" : part.armor ? part.armor + " armour" : "Cloth") + "</strong>";
        coverage.append(e);
      }
      host.querySelector(".character-stats").innerHTML = [
        ["Vitality", game.maxHP()],
        ["Devotion", game.maxFaith()],
        ["Mace damage", number(game.damage())],
        ["Total armour", game.armor()]
      ].map(
        ([label, value]) => "<div><span>" + label + "</span><strong>" + value + "</strong></div>"
      ).join("");
      const tools = host.querySelector(".bag-tools"), sortMode = game.settings.bagSort || "rarity";
      const sortButton = button(
        tools,
        "Sort: " + (((_d3 = C.BAG_SORTS) == null ? void 0 : _d3[sortMode]) || "Rarity"),
        () => {
          game.settings.bagSort = C.nextBagSort(sortMode);
          keepSetting("bagSort");
          draw();
        },
        { className: "bag-sort" }
      );
      sortButton.dataset.focusKey = "bag-sort";
      sortButton.title = "Change how the bag is ordered";
      const salvageButton = button(
        tools,
        state.salvage ? "Done salvaging" : "Salvage\u2026",
        () => {
          state.salvage = !state.salvage;
          state.marked.clear();
          draw();
        },
        { className: "bag-salvage" + (state.salvage ? " active" : "") }
      );
      salvageButton.dataset.focusKey = "bag-salvage";
      salvageButton.setAttribute("aria-pressed", state.salvage);
      if (state.slot) {
        const all = button(tools, "Show all", () => {
          sound.play("ui");
          state.slot = null;
          state.filter = "all";
          state.item = null;
          draw();
        });
        all.className = "show-all-items";
      }
      for (const [id, label] of Object.entries(C.BAG_FILTERS || { all: "All" })) {
        const bt = button(
          host.querySelector(".satchel-filters"),
          label,
          () => {
            state.filter = id;
            state.slot = null;
            state.item = null;
            draw();
          },
          { className: state.filter === id && !state.slot ? "active" : "" }
        );
        bt.setAttribute("aria-pressed", state.filter === id && !state.slot);
        if (id === "better") bt.title = "Pieces that would only improve on what you wear";
      }
      const ids = game.bagItems({ filter: state.filter, slot: state.slot, sort: sortMode });
      host.querySelector(".equipment-section-heading h3 small").textContent = ids.length + " of " + game.bagItems().length + " pieces";
      if (!state.item || !ids.includes(state.item) && !Object.values(p.equipment).includes(state.item))
        state.item = ids[0] || (state.slot ? p.equipment[state.slot] : null) || null;
      for (const id of state.marked)
        if (!ids.includes(id) || !game.canSalvage(id)) state.marked.delete(id);
      host.querySelector(".satchel-context").textContent = state.salvage ? "Only shown pieces can be marked. Changing filters clears hidden marks." : state.slot ? (names[state.slot] || state.slot) + " \xB7 " + ids.length + " piece" + (ids.length === 1 ? "" : "s") + " that fit" : (_f = (_e = C.say) == null ? void 0 : _e.call(C, "Hover or select a piece to compare it with what you wear.")) != null ? _f : "Select a piece to compare it with what you wear.";
      const grid = host.querySelector(".satchel-grid");
      grid.classList.toggle("salvaging", state.salvage);
      for (const id of ids) {
        const it = view.displayItem(id), locked = (_g = game.isLocked) == null ? void 0 : _g.call(game, id), marked = state.marked.has(id), better = (_h = game.isUpgrade) == null ? void 0 : _h.call(game, id), bt = button(
          grid,
          "",
          () => {
            if (state.salvage) {
              if (!game.canSalvage(id)) {
                toast("Kept", locked ? "This piece is locked." : "The forge will not take this piece.");
                return;
              }
              marked ? state.marked.delete(id) : state.marked.add(id);
            } else state.item = id;
            draw();
          },
          {
            className: "satchel-item item-frame rarity-" + (it.tier || "common") + (state.item === id && !state.salvage ? " selected" : "") + (marked ? " marked" : "") + (locked ? " locked" : "")
          }
        );
        bt.dataset.itemId = id;
        bt.title = it.name + (locked ? " \xB7 locked" : "") + (better ? " \xB7 an improvement" : "");
        bt.setAttribute("aria-label", bt.title);
        bt.setAttribute("aria-pressed", state.salvage ? marked : state.item === id);
        bt.innerHTML = cell(it) + '<span class="satchel-item-name">' + esc(it.name) + "</span>" + (locked ? '<span class="lock-mark" aria-hidden="true">\u2666</span>' : "") + (better ? '<span class="better-mark" aria-hidden="true"></span>' : "") + (marked ? '<span class="salvage-mark" aria-hidden="true">\u2715</span>' : "");
        vestry == null ? void 0 : vestry.attachTooltip(bt, () => vestry.itemTooltip(game, id, state.slot));
      }
      const cells = window.innerHeight <= 760 ? ids.length : Math.max(24, Math.ceil(ids.length / 6) * 6);
      for (let i = ids.length; i < cells; i++) {
        const e = document.createElement("span");
        e.className = "satchel-cell-empty";
        e.setAttribute("aria-hidden", "true");
        grid.append(e);
      }
      if (!ids.length) {
        const empty = document.createElement("div");
        empty.className = "satchel-empty";
        const bagEmpty = !game.bagItems().length;
        empty.innerHTML = "<strong>" + (bagEmpty ? "Your bag is empty" : "No " + esc(state.slot ? names[state.slot].toLowerCase() : "matching pieces") + " in the bag") + "</strong><p>Equipment comes from foes, caches, village tasks and Hester\u2019s forge.</p>";
        grid.prepend(empty);
      }
      if (state.salvage) drawSalvageBar(host.querySelector(".salvage-bar"), ids);
      drawInspector(host.querySelector(".item-inspector"), state.item);
    }
    function drawSalvageBar(bar, visible) {
      var _a2;
      bar.hidden = false;
      const marked = [...state.marked].filter((id) => game.canSalvage(id)), gain = marked.reduce((n, id) => n + game.salvageYield(id), 0);
      bar.innerHTML = "<span>" + marked.length + " marked \xB7 +" + gain + " fragments</span>";
      const ceiling = button(
        bar,
        "Mark all " + (((_a2 = C.RARITY_NAMES) == null ? void 0 : _a2[state.ceiling]) || state.ceiling).toLowerCase() + (state.ceiling === "common" ? "" : " and below"),
        () => {
          for (const id of game.salvageCandidates(state.ceiling, visible)) state.marked.add(id);
          draw();
        }
      );
      ceiling.dataset.focusKey = "salvage-ceiling";
      const cycle = button(bar, "\u25BE", () => {
        const order = ["common", "uncommon", "rare"];
        state.ceiling = order[(order.indexOf(state.ceiling) + 1) % order.length];
        draw();
      });
      cycle.title = "Change the rarity to mark";
      cycle.setAttribute("aria-label", cycle.title);
      cycle.dataset.focusKey = "salvage-cycle";
      button(
        bar,
        "Salvage " + marked.length,
        () => {
          confirmDisposal("Salvage", marked, () => {
            const r = game.salvageMany(marked);
            state.marked.clear();
            if (r.count) sound.play("loot");
            draw();
          });
        },
        { className: "primary", disabled: !marked.length }
      ).dataset.focusKey = "salvage-go";
    }
    function drawInspector(host, id) {
      var _a2, _b3, _c3, _d3;
      const it = view.displayItem(id);
      if (!it) {
        host.innerHTML = '<div class="item-empty"><span class="eyebrow">' + esc(state.slot ? names[state.slot] : "YOUR EQUIPMENT") + "</span><h3>" + esc(state.slot ? "This slot is empty" : "Choose an item") + "</h3><p>" + C.say("Select a body slot") + " to see equipment that fits it. Cloth offers only the armour shown in its statistics.</p></div>";
        return;
      }
      let slot = state.slot && compatible(it, state.slot) ? state.slot : it.slot === "ring" || it.slot === "ring2" ? !p.equipment.ring ? "ring" : !p.equipment.ring2 ? "ring2" : "ring" : it.slot;
      const wornSlot = slotList.find((s) => p.equipment[s] === id), comparison = (_a2 = game.compareItem) == null ? void 0 : _a2.call(game, id, slot), isTarget = p.equipment[slot] === id;
      host.innerHTML = '<div class="inspector-heading"><div class="inspector-icon item-frame rarity-' + (it.tier || "common") + '">' + icon(it) + '</div><div><span class="eyebrow">' + esc(it.tier + " \xB7 " + (names[it.slot] || it.slot)) + (it.itemLevel ? " \xB7 item level " + it.itemLevel : "") + '</span><h3 class="tier-' + it.tier + '">' + esc(it.name) + '</h3></div></div><p class="inspector-description">' + esc(C.readableStats(it.desc)) + '</p><div class="ring-targets"></div><div class="inspector-comparison"></div><div class="inspector-actions"></div>';
      if (it.slot === "ring" || it.slot === "ring2") {
        const target = host.querySelector(".ring-targets");
        for (const s of ["ring", "ring2"]) {
          const bt = button(
            target,
            names[s],
            () => {
              state.slot = s;
              draw();
            },
            { className: s === slot ? "active" : "" }
          );
          bt.setAttribute("aria-pressed", s === slot);
        }
      }
      const stats = host.querySelector(".inspector-comparison");
      if (comparison) {
        stats.innerHTML = '<div class="comparison-heading"><span>' + esc(isTarget ? "Equipped in " + names[slot] : "Compared with " + comparison.currentName) + "</span>" + (isTarget ? "" : "<span>Change</span>") + "</div>" + comparison.rows.map((row) => {
          const d = row.delta, better = row.lowerBetter ? d < 0 : d > 0;
          return '<div class="comparison-stat"><span>' + esc(row.label) + "</span><strong>" + fmt(row.value, row.key) + '</strong><span class="' + (isTarget || !d ? "unchanged" : better ? "better" : "worse") + '">' + esc(isTarget ? "" : d ? (d > 0 ? "+" : "") + fmt(d, row.key) : "\u2013") + "</span></div>";
        }).join("");
      } else stats.innerHTML = "<p>" + esc(itemStats(it)) + "</p>";
      const actions = host.querySelector(".inspector-actions");
      (_b3 = C.IdentifyView) == null ? void 0 : _b3.inspector(host, actions, game, id, ctx);
      if (((_c3 = game.canTrade) == null ? void 0 : _c3.call(game, id)) || ((_d3 = game.isLocked) == null ? void 0 : _d3.call(game, id))) {
        const locked = game.isLocked(id), lock = button(actions, locked ? "\u2666 Unlock" : "\u2666 Lock", () => {
          game.toggleLock(id);
          draw();
        });
        lock.dataset.focusKey = "lock-" + id;
        lock.title = locked ? "Allow sale and salvage again" : "Protect this piece from sale and salvage";
      }
      if (!isTarget)
        button(
          actions,
          "Equip " + (slot === "ring2" ? "second ring" : slot === "ring" ? "first ring" : names[slot].toLowerCase()),
          () => {
            if (game.equip(id, slot)) {
              state.slot = slot;
              draw();
            }
          },
          { className: "primary" }
        );
      else if (slot !== "weapon")
        button(actions, "Remove to satchel", () => {
          var _a3;
          if ((_a3 = game.unequip) == null ? void 0 : _a3.call(game, slot)) draw();
        });
      else {
        const fixed = document.createElement("span");
        fixed.className = "equipped-notice";
        fixed.textContent = "Equipped \xB7 your mace stays with you";
        actions.append(fixed);
      }
      if (wornSlot && !isTarget) {
        const note = document.createElement("small");
        note.textContent = "Currently worn: " + names[wornSlot] + ". Moving it leaves that slot empty.";
        actions.append(note);
      }
    }
    draw();
  }
  function confirmDisposal(action2, ids, go) {
    const pieces = ids.map((id) => C.EquipmentView.displayItem(id));
    if (pieces.length === 1 && pieces[0].tier === "common" && !pieces[0].upgradeLevel) return go();
    ask(action2 + " permanently?\n\n" + pieces.map((it) => it.name + " \xB7 " + it.tier + " \xB7 level " + it.itemLevel).join("\n"), action2, go);
  }
  function shopCompare(id) {
    var _a;
    const cmp = (_a = game.compareItem) == null ? void 0 : _a.call(game, id), rows = ((cmp == null ? void 0 : cmp.rows) || []).filter((r) => r.delta);
    if (!cmp || Object.values(game.player.equipment).includes(id)) return "";
    const amount = (r) => (r.delta > 0 ? "+" : "\u2212") + (r.key === "guardBonus" ? Math.round(Math.abs(r.delta) * 100) + "%" : Math.round(Math.abs(r.delta) * 100) / 100 + (r.key === "speed" ? " s" : ""));
    const parts = rows.map((r) => {
      const better = r.lowerBetter ? r.delta < 0 : r.delta > 0;
      return '<span class="' + (better ? "better" : "worse") + '">' + esc(r.label) + " " + amount(r) + "</span>";
    });
    return '<p class="shop-compare">' + (cmp.currentId ? "Against your " + esc(cmp.currentName) : "Slot empty") + (parts.length ? ": " + parts.join(" \xB7 ") : ": no change") + "</p>";
  }
  function shop(tab = "buy") {
    var _a, _b2, _c2, _d2, _e, _f;
    const b = openModal(
      "shop",
      "Hester\u2019s forge",
      game.player.gold + " gold \xB7 " + C.count(game.player.scrap || 0, "fragment"),
      true
    );
    folio(C.NPCS.hester ? { id: "hester", name: C.NPCS.hester.name } : null);
    b.className = "shop-" + tab;
    b.innerHTML = '<div class="tabs"></div><p class="note shop-note"></p><div class="equipment-grid"></div>';
    for (const [id, name] of [
      ["buy", "Buy equipment"],
      ["sell", "Sell & salvage"],
      ["forge", "Improve equipment"]
    ])
      button(b.querySelector(".tabs"), name, () => shop(id), {
        className: tab === id ? "active" : ""
      });
    b.querySelector(".shop-note").textContent = tab === "buy" ? "Hester\u2019s stock changes as your pilgrimage advances." : tab === "sell" ? "Worn, locked and named quest pieces stay with you. Salvage finds to recover forge fragments." : "Improve a found item up to its limit, or replace its enchantment. Costs are shown before each action.";
    const ids = tab === "buy" ? ((_a = game.shopStock) == null ? void 0 : _a.call(game)) || Object.keys(C.ITEMS).filter((id) => C.ITEMS[id].price) : game.inventory.filter(
      (id) => {
        var _a2, _b3;
        return tab === "sell" ? (_a2 = game.canTrade) == null ? void 0 : _a2.call(game, id) : id.startsWith("gear_") && !((_b3 = C.ITEMS[id]) == null ? void 0 : _b3.shopReserved);
      }
    );
    const selected = /* @__PURE__ */ new Set();
    let sale;
    if (tab === "sell" && ids.some((id) => {
      var _a2;
      return (_a2 = C.IDENTIFY) == null ? void 0 : _a2.unread(C.ITEMS[id]);
    })) {
      const note = b.querySelector(".shop-note");
      note.textContent += " Unread pieces sell at base value. Select them for Mara to read before sale. The fee is paid up front.";
      sale = button(note, "Read & sell selected", () => {
        confirmDisposal("Read & sell", [...selected], () => {
          if (game.readAndSell(selected)) keepPlace(() => shop(tab));
        });
      }, { disabled: true });
    }
    for (const id of ids) {
      const it = C.EquipmentView.displayItem(id);
      if (!it) continue;
      const card = document.createElement("article");
      const tier = it.tier || "common";
      card.className = "item-card shop-item item-frame rarity-" + tier;
      card.innerHTML = '<div class="shop-item-icon item-frame rarity-' + tier + '">' + (((_b2 = C.EquipmentView) == null ? void 0 : _b2.icon(it)) || "") + '</div><div class="shop-item-details"><h3 class="tier-' + tier + '">' + esc(it.name) + "</h3><p>" + esc(C.readableStats(it.desc)) + '</p><p class="item-stats">' + esc(itemStats(it)) + "</p>" + (tab === "buy" ? shopCompare(id) : "") + '</div><div class="actions"></div>';
      if (tab === "buy") (_d2 = (_c2 = C.VestryView) == null ? void 0 : _c2.attachTooltip) == null ? void 0 : _d2.call(_c2, card, () => C.VestryView.itemTooltip(game, id));
      const actions = card.querySelector(".actions");
      if (tab === "buy") {
        const price = game.buyItem ? C.stockPrice(it) : it.price;
        button(
          actions,
          price === null ? "Unavailable" : "Buy \xB7 " + price + " gold",
          () => {
            if (game.buyItem) game.buyItem(id);
            else if (game.player.gold >= price) {
              game.player.gold -= price;
              game.acquire(id);
              save();
            }
            keepPlace(() => shop(tab));
          },
          {
            disabled: price === null || game.player.gold < price || game.inventory.includes(id),
            className: "primary"
          }
        );
      }
      if (tab === "sell") {
        const quote = (_e = game.readSaleQuote) == null ? void 0 : _e.call(game, [id]);
        if (quote) {
          const label = document.createElement("label"), check = document.createElement("input");
          check.type = "checkbox";
          check.onchange = () => {
            if (check.checked) selected.add(id);
            else selected.delete(id);
            const total = game.readSaleQuote(selected);
            sale.disabled = !(total == null ? void 0 : total.available);
            sale.textContent = total ? "Read & sell " + selected.size + " \xB7 fee " + total.fee + " \xB7 net +" + total.net + " gold" + (total.available ? "" : !game.flags.maraIntro ? " \xB7 Meet Mara first" : " \xB7 Need fee up front") : "Read & sell selected";
          };
          label.append(check, " Read for " + quote.fee + " \xB7 sell for +" + quote.net + " gold after fee");
          actions.append(label);
        }
        button(actions, (quote ? "Sell unread \xB7 " : "Sell \xB7 ") + game.itemValue(id) + " gold", () => {
          confirmDisposal("Sell", [id], () => {
            game.sellItem(id);
            keepPlace(() => shop(tab));
          });
        });
        button(actions, "Salvage for fragments", () => {
          confirmDisposal("Salvage", [id], () => {
            game.salvageItem(id);
            keepPlace(() => shop(tab));
          });
        });
      }
      if (tab === "forge") {
        if ((it.upgradeLevel || 0) < 3) {
          const cost = game.upgradeCost(id);
          const gain = document.createElement("small");
          gain.textContent = "Next improvement \xB7 " + (it.slot === "weapon" ? "+2 damage" : ["ring", "amulet"].includes(it.slot) ? "+3 vitality and devotion" : "+1 armor");
          card.querySelector(".shop-item-details").append(gain);
          button(
            actions,
            "Improve \xB7 " + costText(cost),
            () => {
              game.upgradeItem(id);
              keepPlace(() => shop(tab));
            },
            {
              disabled: game.player.gold < (cost.gold || 0) || (game.player.scrap || 0) < (cost.scrap || 0),
              className: "primary"
            }
          );
        }
        if ((_f = C.ITEMS[id].affixes) == null ? void 0 : _f.length) {
          const cost = game.rerollCost(id);
          button(
            actions,
            "Reforge \xB7 " + costText(cost),
            () => {
              game.rerollItem(id);
              keepPlace(() => shop(tab));
            },
            {
              // canReroll also refuses an unidentified rare (identify.js).
              disabled: !game.canReroll(id)
            }
          );
        }
      }
      b.querySelector(".equipment-grid").append(card);
    }
    if (!ids.length)
      b.querySelector(".equipment-grid").innerHTML = '<p class="note">' + (tab === "buy" ? "Return after your next level for fresh stock." : "Bring equipment found on your expeditions. Worn and quest equipment cannot be sold.") + "</p>";
  }
  function prepare() {
    const b = openModal(
      "prepare",
      "Bellhollow stands together",
      "The bellbinder is ready. Choose one form of help for the final encounter."
    );
    folio(C.NPCS.hester ? { id: "hester", name: C.NPCS.hester.name } : null);
    b.innerHTML = '<p class="dialogue-text">Hester sets the finished device on her bench. No one asks whether you will come back. They ask what they can carry.</p><div class="choice-options"></div>';
    const list = b.querySelector(".choice-options");
    let options = [
      ["A stronger guard at the bell", "ward", "Begin the last battle with 45 protection."]
    ];
    if (game.flags.brotherSaved)
      options.push([
        "Hester and her brother hold the bell",
        "binder",
        "The final covenant seals are already weakened."
      ]);
    if (game.flags.gravesRestored)
      options.push([
        "Call upon the remembered dead",
        "guardian",
        "A remembered guardian weakens the Hollow Saint."
      ]);
    if (game.flags.flourResolved)
      options.push([
        "Take supplies from Nella\u2019s storehouse",
        "supplies",
        "Begin the last battle with an extra reserve of devotion."
      ]);
    for (const [label, val, desc] of options) {
      const bt = button(
        list,
        "",
        () => {
          if (game.prepareFinal(val)) closeModal();
        },
        { className: "technique-choice choice-option" }
      );
      bt.innerHTML = "<span>" + esc(label) + "</span><small>" + esc(desc) + "</small>";
    }
  }
  function journal(tab = "quests") {
    var _a, _b2, _c2;
    const b = openModal(
      "journal",
      "The pilgrim\u2019s journal",
      "Clues persist. A found object can be shown after its task opens.",
      true
    );
    b.innerHTML = '<div class="tabs"></div><div id="journal-content"></div>';
    for (const [id, name] of [
      ["quests", "Main story"],
      ["requests", "Village requests"],
      ["clues", "Clues & testimony"],
      ["expeditions", "Expeditions"],
      ["people", "People"],
      ["log", "Journey"]
    ])
      button(b.querySelector(".tabs"), name, () => journal(id), {
        className: tab === id ? "active" : ""
      });
    const content = b.querySelector("#journal-content"), f = game.flags;
    if (tab === "quests") {
      let unlocked = true;
      for (const step of C.QUESTS) {
        if (step.id === "mill" && C.TWO_MARKS) continue;
        const q = step.id === "forest" && C.TWO_MARKS ? C.TWO_MARKS : step, done = q.check(f);
        if (!unlocked && !done) continue;
        const e = document.createElement("div");
        e.className = "quest-entry" + (done ? " done" : "");
        e.innerHTML = "<strong>" + esc(q.title) + "</strong>" + (done ? "<p>Resolved.</p>" : (q.lines ? q.lines(f) : [q.hint(f)]).map((t) => "<p>" + esc(t) + "</p>").join("")) + "<small>" + esc(q.person) + "</small>";
        content.append(e);
        if (!done) unlocked = false;
      }
      if (f.flourStarted)
        content.innerHTML += '<div class="quest-entry ' + (f.flourResolved ? "done" : "") + '"><strong>The missing flour</strong><p>' + esc(
          f.flourResolved ? "The flour has been divided." : f.flourFound ? "Show the ledger to Nella." : "Ask Rowan about the tracks, or search the bakehouse cellar."
        ) + "</p></div>";
      if (f.brotherQuest || f.brotherSaved)
        content.innerHTML += '<div class="quest-entry ' + (f.brotherSaved ? "done" : "") + '"><strong>Hester\u2019s brother</strong><p>' + esc(
          f.brotherSaved ? "He is safe at the forge." : "Search the Prison Galleries, the mill\u2019s second floor."
        ) + "</p></div>";
      if (f.namesFound)
        content.innerHTML += '<div class="quest-entry ' + (f.gravesRestored ? "done" : "") + '"><strong>The remembered dead</strong><p>' + esc(
          f.gravesRestored ? "Three names returned to their graves." : "Visit the unmarked graves by the cemetery gate."
        ) + "</p></div>";
    }
    if (tab === "quests") {
      for (const [show, done, title, hint] of [
        [
          f.votiveQuest || f["votive-a"],
          f.votivesReturned,
          "Small lights in the dark",
          "Find all three votive candles in the ossuary, then return to Tomas."
        ],
        [
          f.cisternQuest || f.drownedDefeated,
          f.waterRestored,
          "The drowned watch",
          "Defeat the bellkeeper beneath the mill, then speak to Nella."
        ],
        [
          f.badgeQuest || f["badge-a"],
          f.badgesReturned,
          "A light left burning",
          "Recover two warden badges in the forest and show Rowan."
        ],
        [
          f.surveyQuest || f.surveyQuarry || f.surveyMarsh,
          f.surveyReturned,
          "The lost survey maps",
          "Recover the folios in the quarry and sunken archive. Return both to Elian."
        ],
        [
          f.quarryQuest || f.quarryWardenDefeated,
          f.quarryReported,
          "The stonebound keeper",
          "Free the quarry keeper, then speak to Petra or Garran."
        ]
      ])
        if (show)
          content.innerHTML += '<div class="quest-entry ' + (done ? "done" : "") + '"><strong>' + title + "</strong><p>" + esc(done ? "Resolved." : hint) + "</p></div>";
    }
    if (tab === "quests" && game.storyQuests) {
      const entries = game.storyQuests().filter((q) => q.status !== "locked");
      for (const q of entries.reverse()) {
        const e = document.createElement("article");
        e.className = "quest-entry" + (q.status === "complete" ? " done" : "");
        e.innerHTML = "<strong>" + esc(q.title) + "</strong><p>" + esc(q.status === "complete" ? "Resolved." : q.hint) + "</p>";
        if (q.status !== "complete")
          button(e, "Follow this story", () => {
            game.trackAdventure(q.id);
            closeModal();
            game.navigateObjective();
          });
        content.prepend(e);
      }
    }
    if (tab === "requests") {
      const summary = (_a = game.adventureSummary) == null ? void 0 : _a.call(game), quests = ((_b2 = game.adventureQuests) == null ? void 0 : _b2.call(game)) || [];
      if (summary) {
        const head = document.createElement("div");
        head.className = "village-benefits";
        head.innerHTML = "<h3>Bellhollow\u2019s recovery</h3><p>" + esc(summary.completed + " / " + summary.total + " requests resolved") + "</p>" + (summary.benefits || []).map((text) => "<p>" + esc(text) + "</p>").join("");
        content.append(head);
      }
      const controls = document.createElement("div");
      controls.className = "request-actions";
      button(controls, "Follow the main story", () => {
        var _a2;
        (_a2 = game.trackAdventure) == null ? void 0 : _a2.call(game, null);
        closeModal();
      });
      content.append(controls);
      for (const q of quests) {
        const entry = document.createElement("article");
        entry.className = "quest-entry" + (q.status === "complete" ? " done" : "");
        entry.innerHTML = '<span class="request-state">' + esc(
          {
            available: "SPEAK TO THE VILLAGER",
            active: "IN PROGRESS",
            ready: "RETURN FOR YOUR REWARD",
            complete: "RESOLVED",
            locked: "NOT YET AVAILABLE"
          }[q.status] || q.status
        ) + "</span><h3>" + esc(q.title) + "</h3><p>" + esc(q.status === "locked" ? q.prerequisiteHint || q.hint : q.hint) + "</p><small>" + esc(q.giver) + '</small><p class="request-reward">Reward: ' + esc(q.reward) + '</p><div class="request-actions"></div>';
        if (!["locked", "complete"].includes(q.status))
          button(
            entry.querySelector(".request-actions"),
            q.status === "available" ? "Find " + q.giver : "Follow this request",
            () => {
              var _a2;
              if ((_a2 = game.trackAdventure) == null ? void 0 : _a2.call(game, q.id)) {
                closeModal();
                game.navigateObjective();
              }
            },
            { className: "primary" }
          );
        content.append(entry);
      }
      if (!quests.length)
        content.innerHTML += '<p class="note">Speak with the villagers to learn where help is needed.</p>';
    }
    if (tab === "clues")
      for (const n of game.notes)
        content.innerHTML += '<div class="card"><h3>' + esc(n.title) + "</h3><p>" + esc(n.text).replace(/\n/g, "</p><p>") + "</p></div>";
    if (tab === "clues" && !game.notes.length)
      content.innerHTML = '<p class="note journal-empty">Nothing written yet. Letters, testimony and evidence are kept here as you find them.</p>';
    if (tab === "expeditions") {
      for (const [group, ids] of Object.entries(((_c2 = C.CAMPAIGN) == null ? void 0 : _c2.groups) || {})) {
        const discovered = ids.some((id) => game.world[id]);
        content.innerHTML += '<div class="card"><h3>' + esc(
          {
            crypt: "The old cemetery",
            forest: "The Rootbound Wood",
            mill: "The Blood Mill",
            monastery: "The Last Bell"
          }[group]
        ) + "</h3><p>" + ids.length + " connected floors</p>" + ids.map(
          (id) => '<div class="detail-row"><span>' + esc(game.world[id] ? C.MAPS[id].name : "Unexplored floor") + "</span><span>" + esc(id === game.area ? "Here" : game.world[id] ? "Visited" : "Unknown") + "</span></div>"
        ).join("") + "</div>";
      }
    }
    if (tab === "people")
      for (const [id, n] of Object.entries(C.NPCS).filter(
        ([id2]) => (id2 !== "corven" || f.archiveRead) && (!id2.startsWith("ab_") || (id2 === "ab_merchant" ? f.ab_road_done : id2 === "ab_miner" ? f.ab_mine_done : id2 === "ab_family" ? game.world.ab_hospice : id2 === "ab_abbess" ? game.world.ab_abbey : id2 === "ab_pilgrim" ? game.world.ab_road : false))
      ))
        content.innerHTML += '<div class="card"><h3>' + esc(n.name) + "</h3><small>" + esc(n.role) + "</small><p>" + esc(n.intro) + "</p></div>";
    if (tab === "log")
      content.innerHTML = game.log.slice().reverse().map((x) => '<div class="quest-entry"><p>' + esc(x) + "</p></div>").join("") || "<p>Your journey has only just begun.</p>";
  }
  function mapModal() {
    var _a, _b2, _c2, _d2, _e;
    const b = openModal(
      "map",
      game.map.name,
      (_b2 = (_a = C.say) == null ? void 0 : _a.call(C, "Tab moves focus \xB7 Esc closes the map")) != null ? _b2 : "Tab moves focus \xB7 Esc closes the map",
      true
    ), m = game.map;
    b.innerHTML = '<div class="map-layout"><div><div class="map-legend"></div><canvas class="map-canvas"></canvas><p class="note">Your map fills as you explore. Named roads and districts help you plan the journey.</p></div><div class="map-tools"><div class="floor-heading"></div><p class="note"></p><div class="landmark-routes"></div><div class="actions"></div><div class="expedition-return"></div></div></div>';
    const legend = b.querySelector(".map-legend");
    for (const [kind, label] of [
      ["player", "You"],
      ["foe", "Foes"],
      ["objective", "Objective"],
      ["npc", "People"],
      ["exit", "Exits & shrines"],
      ["rest", "Candles"],
      ["purse", "Grave purse"]
    ]) {
      const mark = document.createElement("span");
      mark.className = "map-" + kind;
      mark.style.setProperty("--ink", C.MAP_INK[kind]);
      mark.textContent = label;
      legend.append(mark);
    }
    b.querySelector(".floor-heading").textContent = m.campaign ? "FLOOR " + m.floorNo + " OF " + m.floorCount + " \xB7 DANGER " + m.danger : m.procedural ? "UNFAMILIAR HALLS \xB7 DANGER " + m.danger : "THE ROADS OF BELLHOLLOW";
    const areaHint = (_d2 = (_c2 = game.areaQuest) == null ? void 0 : _c2.call(game)) == null ? void 0 : _d2.hint;
    b.querySelector(".map-tools .note").textContent = (typeof areaHint === "function" ? areaHint() : areaHint) || "Leave the village along the old roads. Sheltered candles mark places to recover.";
    if (m.procedural)
      b.querySelector(".map-layout > div > .note").textContent = "These halls belong to this pilgrimage. Return visits and saved journeys keep the same layout. " + (C.say || String)("Click a stair or press " + C.keyLabel(game.settings, "interact") + " beside it to travel.");
    renderer.drawMap(b.querySelector("canvas"));
    const places = b.querySelector(".landmark-routes");
    for (const place of m.landmarks || [])
      if (game.area === "village" || game.seen.has(Math.floor(place.y) * m.w + Math.floor(place.x)))
        button(places, "Walk to " + place.name.replace(/^The /, "the "), () => {
          closeModal();
          game.moveTo(place.x, place.y);
        });
    for (const exit of game.objects.filter(
      (o) => o.type === "exit" && game.seen.has(Math.floor(o.y) * m.w + Math.floor(o.x))
    ))
      button(places, exit.label, () => {
        closeModal();
        game.approach(exit);
      });
    const valleyRegions = [...C.UNBURIED_REGIONS || [], ...C.EXTRA_REGIONS || []];
    if (C.UNBURIED_REGIONS && (game.area === "village" || valleyRegions.some((r) => r.id === game.area))) {
      const host = document.createElement("section");
      host.className = "valley-routes";
      const title = document.createElement("strong");
      title.textContent = "THE WIDER VALLEY";
      host.append(title);
      const hint = document.createElement("small");
      hint.textContent = "Discovered regions and roads from your current position.";
      host.append(hint);
      for (const r of valleyRegions) {
        const road = game.objects.find((o) => o.type === "exit" && o.to === r.id), visited = !!game.world[r.id], here = game.area === r.id;
        if (!road && !visited && !here) continue;
        const row = document.createElement("div");
        row.className = "valley-route";
        const text = document.createElement("span");
        text.textContent = r.name + (here ? " \xB7 here" : visited ? " \xB7 visited" : " \xB7 adjoining road");
        row.append(text);
        if (road) {
          const locked = road.requires && !game.flags[road.requires];
          button(
            row,
            locked ? "Locked" : "Walk to road",
            () => {
              if (locked) {
                lockedGate(road, road.locked);
                return;
              }
              closeModal();
              game.approach(road);
            },
            { disabled: !!locked }
          );
        }
        host.append(row);
      }
      places.before(host);
    }
    button(
      b.querySelector(".actions"),
      "Follow the marked route",
      () => {
        closeModal();
        navigate();
      },
      { className: "primary" }
    );
    if (game.area === "village")
      button(b.querySelector(".actions"), "Village directory", directory);
    if (game.area !== "village" && game.returnToVillage) {
      const out = b.querySelector(".expedition-return"), homeKey = game.settings.keys.homeward, home = button(
        out,
        "Homeward prayer \xB7 Bell of Return",
        () => {
          closeModal();
          game.returnToVillage();
        }
      );
      if (homeKey) {
        const kbd = document.createElement("kbd");
        kbd.textContent = homeKey.toUpperCase();
        home.append(" ", kbd);
        home.title = "Homeward prayer (" + homeKey.toUpperCase() + ")";
      }
      const note = document.createElement("small");
      note.textContent = "Wait for combat to subside and find a place clear of foes. Stand still as the bell rings.";
      out.append(note);
      if ((_e = game.canRestartExpedition) == null ? void 0 : _e.call(game))
        button(
          out,
          game.map.ubBiome ? "New expedition \xB7 repopulate the roads" : "New expedition \xB7 reshape this dungeon",
          () => {
            closeModal();
            game.restartExpedition();
          }
        );
    }
  }
  function navigate() {
    game.navigateObjective();
  }
  function directory() {
    const b = openModal(
      "directory",
      "Bellhollow directory",
      "Choose a destination to walk there. Distant entrances lie along the country roads."
    );
    b.innerHTML = '<div class="directory-list"></div>';
    const list = b.querySelector(".directory-list");
    for (const npc of game.npcs) {
      const n = C.NPCS[npc.npc], row = document.createElement("div");
      row.className = "directory-row";
      row.innerHTML = "<div><strong>" + esc(n.name) + "</strong><small>" + esc(n.role) + "</small></div>";
      button(row, "Walk there", () => {
        closeModal();
        game.townTravel(npc.id);
      });
      list.append(row);
    }
    for (const o of game.objects.filter((o2) => o2.type === "exit")) {
      const locked = o.requires && !game.flags[o.requires], row = document.createElement("div");
      row.className = "directory-row";
      row.innerHTML = "<div><strong>" + esc(o.label) + "</strong><small>" + esc(locked ? o.locked : "Open \xB7 ready to enter") + "</small></div>";
      button(
        row,
        locked ? "Details" : "Walk to entrance",
        () => {
          if (locked) {
            lockedGate(o, o.locked);
            return;
          }
          closeModal();
          game.townTravel(o.id);
        },
        { className: locked ? "" : "primary" }
      );
      list.append(row);
    }
  }
  function lockedGate(o, message) {
    const b = openModal("locked", o.label || "A locked path");
    folio();
    b.innerHTML = '<p class="dialogue-text">' + esc(message) + '</p><div class="actions"></div>';
    button(b.querySelector(".actions"), "Return", closeModal);
    if (game.area === "village")
      button(b.querySelector(".actions"), "Find the right villager", directory, {
        className: "primary"
      });
  }
  function unlockWindow(d = {}) {
    const U = C.Unlock;
    if (!(U == null ? void 0 : U.hasStore())) return;
    const b = openModal(
      "unlock",
      U.owned() ? "The road is open" : "The road goes on",
      U.owned() ? "The full pilgrimage is unlocked on this device." : "Bellhollow and its crypt are free to play. The rest is one purchase."
    );
    folio();
    $("#modal").classList.add("unlock-window");
    let busy = false, said = "";
    const draw = () => {
      const st = U.state();
      b.innerHTML = (st.owned ? '<p class="dialogue-text">Every road, every depth and every ending is yours. Thank you for walking with the bell.</p>' : '<p class="dialogue-text">' + (d.name ? "<em>" + esc(d.name.split(" \xB7 ")[0]) + "</em> lies beyond the part that is free to try. " : "") + 'The full pilgrimage holds:</p><ul class="unlock-list">' + C.TRIAL.includes.map((x) => "<li>" + esc(x) + "</li>").join("") + '</ul><p class="unlock-terms">One purchase. No advertising, no subscription, nothing else to buy. Your journey so far is kept either way.</p>') + '<p class="unlock-status" role="status" aria-live="polite"></p><div class="actions"></div>';
      const status = b.querySelector(".unlock-status"), row = b.querySelector(".actions");
      status.textContent = said || (st.pending && !st.owned ? "A purchase is waiting for approval. The road opens by itself once it is approved." : "");
      status.hidden = !status.textContent;
      if (st.owned) {
        button(row, "Continue", closeModal, { className: "primary" });
        return;
      }
      button(row, "Not now", closeModal, { disabled: busy });
      button(row, "Restore Purchases", restore, { disabled: busy }).dataset.unlock = "restore";
      button(
        row,
        busy ? "Asking the store\u2026" : "Unlock the full game" + (st.price ? " \xB7 " + st.price : ""),
        () => st.gate ? grownUp() : buy(),
        { className: "primary", disabled: busy }
      ).dataset.unlock = "buy";
    };
    const during = (work) => {
      busy = true;
      said = "";
      draw();
      return work.then((result) => {
        busy = false;
        if (ui.kind !== "unlock" || !b.isConnected) return;
        said = result;
        draw();
      });
    };
    const buy = () => during(U.buy().then((r) => r.status === "purchased" ? "" : r.status === "pending" ? "The purchase is waiting for approval. The road opens by itself once it is approved." : r.status === "cancelled" ? "Nothing was bought." : "The store could not complete the purchase, and nothing was charged. " + (r.message || "Try again in a little while.")));
    function restore() {
      during(U.restore().then((r) => r.status === "restored" ? "" : r.status === "none" ? "No earlier purchase was found for this Apple Account." : "The store could not be reached. Try again in a little while."));
    }
    function grownUp(again = false) {
      const q = U.question();
      let typed = "";
      b.innerHTML = '<p class="dialogue-text">Buying is for grown-ups. To go on, enter these three figures:</p><p class="gate-words">' + esc(q.text) + '</p><p class="gate-typed" aria-live="polite"></p><p class="unlock-status" role="status">' + (again ? "That was not it. Here are three new figures." : "") + '</p><div class="gate-pad"></div><div class="actions"></div>';
      const shown = b.querySelector(".gate-typed"), show = () => shown.textContent = (typed + "\xB7\xB7\xB7").slice(0, 3).split("").join(" ");
      show();
      const press = (n) => {
        typed = n === "\u232B" ? typed.slice(0, -1) : (typed + n).slice(0, 3);
        show();
        if (typed.length < 3) return;
        if (typed === q.answer) buy();
        else grownUp(true);
      };
      for (const n of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "\u232B", "0"])
        button(b.querySelector(".gate-pad"), n, () => press(n)).setAttribute("aria-label", n === "\u232B" ? "Delete" : n);
      button(b.querySelector(".actions"), "Back", draw);
    }
    draw();
  }
  function showUnlockState(st = ((_a) => (_a = C.Unlock) == null ? void 0 : _a.state())()) {
    var _a2;
    const trial2 = !!(st == null ? void 0 : st.store) && !st.owned, offer = $("#title-unlock");
    if (!offer) return;
    offer.hidden = !trial2;
    (_a2 = $("#title-screen").classList) == null ? void 0 : _a2.toggle("trial", trial2);
    offer.querySelector("b").textContent = "Unlock the full game" + (trial2 && st.price ? " \xB7 " + st.price : "");
  }
  let unlockKnown = null;
  (_b = C.Unlock) == null ? void 0 : _b.onChange((st) => {
    showUnlockState(st);
    const open = st.store && st.owned;
    if (unlockKnown === false && open) {
      if (ui.kind === "unlock") unlockWindow();
      else if (started) toast("The road is open", "The full pilgrimage is unlocked. Thank you.");
    }
    unlockKnown = st.store ? st.owned : null;
  });
  function pieceHead(it) {
    var _a, _b2, _c2;
    const tier = it.tier || "common";
    return '<span class="piece-icon rarity-' + tier + '">' + (((_a = C.EquipmentView) == null ? void 0 : _a.icon(it)) || "") + (it.upgradeLevel ? '<span class="forge-badge">+' + it.upgradeLevel + "</span>" : "") + '</span><span class="piece-title"><strong class="tier-' + tier + '">' + esc(it.name) + "</strong><small>" + esc(
      [
        ((_b2 = C.RARITY_NAMES) == null ? void 0 : _b2[tier]) || tier,
        (((_c2 = C.EquipmentView) == null ? void 0 : _c2.slotNames) || slotNames)[it.slot] || it.slot,
        it.itemLevel ? "level " + it.itemLevel : ""
      ].filter(Boolean).join(" \xB7 ")
    ) + "</small></span>";
  }
  function pilgrimStash() {
    const b = openModal(
      "stash",
      "The pilgrim\u2019s chest",
      "Store what you do not wear. The chest and its contents remain in your save.",
      true
    );
    folio();
    b.innerHTML = '<div class="stash-columns"><section><h3>Carried</h3><div class="stash-carried"></div></section><section><h3>In the chest</h3><div class="stash-stored"></div></section></div>';
    const carried = b.querySelector(".stash-carried"), stored = b.querySelector(".stash-stored"), worn = Object.values(game.player.equipment), row = (host, id, i, word, move) => {
      var _a, _b2;
      const it = C.EquipmentView.displayItem(id);
      if (!it) return;
      const bt = button(
        host,
        "",
        () => {
          if (move(id)) keepPlace(pilgrimStash);
        },
        { className: "stash-row" }
      );
      bt.dataset.focusKey = word + ":" + i;
      bt.innerHTML = pieceHead(it) + '<span class="stash-verb">' + word + "</span>";
      bt.setAttribute("aria-label", word + " " + it.name);
      (_b2 = (_a = C.VestryView) == null ? void 0 : _a.attachTooltip) == null ? void 0 : _b2.call(_a, bt, () => C.VestryView.itemTooltip(game, id));
    };
    const loose = game.inventory.filter((id) => !worn.includes(id)), kept = game.storedItems();
    loose.forEach((id, i) => row(carried, id, i, "Store", (x) => game.storeItem(x)));
    kept.forEach((id, i) => row(stored, id, i, "Take", (x) => game.takeStoredItem(x)));
    if (!loose.length) carried.innerHTML = '<p class="note">Everything you carry is worn.</p>';
    if (!kept.length) stored.innerHTML = '<p class="note">The chest is empty.</p>';
  }
  function roadShrine() {
    const b = openModal(
      "road-shrine",
      "The travellers\u2019 shrine",
      "Choose one patron for this shrine. The choice remains in this journey."
    );
    b.innerHTML = '<div class="choice-grid"></div>';
    const descriptions = {
      light: "Restore 25 vitality and gain 10 protection.",
      blood: "Spend 10 devotion to restore 35 vitality.",
      nature: "Restore 25 vitality and remove roots.",
      shadow: "Restore 15 vitality and leave a brief decoy."
    };
    for (const [id, domain] of Object.entries(C.DOMAINS)) {
      const bt = button(
        b.querySelector(".choice-grid"),
        "",
        () => {
          if (game.dedicateRoadShrine(id)) closeModal();
        },
        { className: "choice", disabled: !game.player.unlocked.includes(id) }
      );
      bt.innerHTML = "<strong>" + esc(domain.god) + "</strong><p>" + esc(game.player.unlocked.includes(id) ? descriptions[id] : "Find this god\u2019s altar.") + "</p>";
    }
  }
  function pause() {
    save();
    const b = openModal("pause", "A moment of stillness", $("#save-status").textContent);
    b.innerHTML = '<div class="dialogue-options"></div>';
    let opts = b.querySelector(".dialogue-options");
    button(opts, "Resume the pilgrimage", closeModal);
    button(opts, "Journal", () => journal());
    button(opts, "Settings & save files", () => settings());
    button(opts, "Save and return to title", leaveToTitle);
  }
  function settings(tab = "settings") {
    var _a, _b2, _c2;
    const s = (game == null ? void 0 : game.settings) || {
      ...new C.Game().settings,
      ...globalSettings,
      keys: C.mergeKeys(globalSettings.keys)
    };
    (_a = C.normalizeVestrySettings) == null ? void 0 : _a.call(C, s);
    const b = openModal(
      "settings",
      "Settings",
      ((_b2 = C.touching) == null ? void 0 : _b2.call(C)) ? "Sound, display, the loot filter, a field guide and your controls." : "Sound, display, the loot filter, a field guide and your keys."
    );
    $("#modal").classList.add("vestry-settings-window");
    const change = (preview = false) => {
      var _a2;
      frozenFrame = false;
      Object.assign(globalSettings, s);
      sound.apply(s);
      (_a2 = C.VestryView) == null ? void 0 : _a2.applyScale(s);
      settingsDirty = true;
      if (preview === true) return;
      flushSettings();
      save();
    };
    function saveActions(host) {
      var _a2;
      button(host, "Credits", C.showCredits);
      if (C.Prologue) button(host, "Watch the prologue", () => C.Prologue.play({ pilgrim: game == null ? void 0 : game.player, sound }));
      if ((_a2 = C.Prologue) == null ? void 0 : _a2.playCards) button(host, "Read the prologue", () => C.Prologue.playCards({ pilgrim: game == null ? void 0 : game.player, sound }));
      if (started) button(host, "Export save", exportSave);
      try {
        const primary = localStorage.getItem(C.SAVE_KEY), previous = previousRaw(primary), newer = inspect(primary).kind === "unsupported" ? primary : localStorage.getItem(protectedKey), original = localStorage.getItem(migrationKey);
        if (newer) button(host, "Export newer save", () => downloadSave(newer, "The_Cleric_newer.json"));
        if (original) button(host, "Export original save", () => downloadSave(original, "The_Cleric_original.json"));
        if (previous) button(host, "Export previous journey", () => downloadSave(previous, "The_Cleric_previous.json"));
      } catch {
      }
      button(host, "Import save", () => {
        const request = ++importRequest;
        if (!started) rememberPrimary();
        const input = document.createElement("input");
        input.type = "file";
        input.accept = ".json,application/json";
        input.style.display = "none";
        document.body.append(input);
        input.oncancel = () => {
          if (request === importRequest) importRequest++;
          input.remove();
        };
        input.onchange = async () => {
          var _a3;
          try {
            if (!((_a3 = input.files) == null ? void 0 : _a3.length) || request !== importRequest) return;
            const raw = await input.files[0].text();
            if (request !== importRequest) return;
            const imported = trial(raw);
            if (!imported) throw Error("Invalid save");
            if (!await writer(() => request === importRequest && start(true, imported))) {
              if (request !== importRequest) return;
              tell("Could not open or store this save. Your current journey has been kept.");
              return;
            }
            toast("Journey restored", "Your imported save is ready.");
          } catch {
            if (request !== importRequest) return;
            tell("This file is not a valid The Cleric save. Your current journey has been kept.");
          } finally {
            input.remove();
          }
        };
        input.click();
      });
    }
    C.VestryView.settingsScreen(b, s, {
      tab,
      game,
      sound,
      button,
      change,
      preview(id) {
        var _a2;
        sound.init();
        sound.apply(s);
        if (id === "voices") sound.play("vocal_ghoul");
        else (_a2 = sound.preview) == null ? void 0 : _a2.call(sound, id, game);
      },
      bindKey(id, bt) {
        recordKey = { id, button: bt, settings: s, change };
        bt.classList.add("recording");
        bt.textContent = "Press a key";
      },
      saveActions,
      purchase: ((_c2 = C.Unlock) == null ? void 0 : _c2.hasStore()) ? { state: C.Unlock.state(), open: () => unlockWindow() } : null,
      resume: started ? closeModal : null,
      saveAndLeave: started ? leaveToTitle : null
    });
  }
  function leaveToTitle() {
    const owner = game, result = save();
    if (result == null ? void 0 : result.then) return result.then((ok) => {
      if (ok && game === owner) leaveAfterSave();
    });
    if (result) leaveAfterSave();
  }
  function leaveAfterSave() {
    var _a;
    started = false;
    game.paused = true;
    closeModal();
    $("#title-screen").hidden = false;
    $("#hud").hidden = true;
    updateContinue(readSave());
    sound.pause(true);
    (_a = sound.scene) == null ? void 0 : _a.call(sound, "title");
  }
  function death() {
    const b = openModal(
      "death",
      "The vigil is not over",
      "Equipment, knowledge and completed tasks are kept."
    );
    folio();
    $(".close").hidden = true;
    b.innerHTML = '<div class="dialogue-text death-note"><p>Your prayer bell answers once in the dark. A candle still burns at the entrance.</p></div><div class="actions"></div>';
    const purse = game.gravePurse;
    if (purse) {
      const note = document.createElement("p");
      note.textContent = "Your purse (" + purse.amount + " gold) lies where you fell in " + game.map.name + ". " + C.purseHelp;
      b.querySelector(".dialogue-text").append(note);
    }
    save();
    button(
      b.querySelector(".actions"),
      "Return to the last candle",
      () => {
        ui.kind = "";
        closeModal();
        game.respawn();
      },
      { className: "primary" }
    );
  }
  function ending() {
    var _a;
    if ((_a = game.storyEnding) == null ? void 0 : _a.call(game)) {
      storyEpilogue();
      return;
    }
    if (game.flags.ending) {
      epilogue();
      return;
    }
    const b = openModal(
      "ending",
      "A dawn freely chosen",
      "The Hollow Saint is defeated. No new covenant can bind the village without its consent."
    );
    folio();
    b.innerHTML = '<div class="ending-symbol">\u2600</div><p class="dialogue-text">The bell is still. For the first time, the silence belongs to the people of Bellhollow. Mara asks what should stand in the chapel now.</p><div class="dialogue-options"></div>';
    for (const [id, label] of [
      ["chapel", "Restore the old chapel, with a freely given covenant."],
      ["temple", "Make a shared sanctuary for the different gods."],
      ["watch", "Let the village watch keep its own future."]
    ])
      button(b.querySelector(".dialogue-options"), label, () => {
        game.flag("ending", id);
        game.loadArea("village");
        save();
        epilogue();
      });
  }
  function storyEpilogue() {
    const data = game.storyEnding();
    if (!data) return;
    const b = openModal("epilogue", data.title, "The Fourth Note \xB7 your village continues");
    folio();
    b.innerHTML = '<div class="ending-symbol">' + (game.flags.st_ending === "command" ? "\u25C8" : "\u2727") + '</div><p class="ending-copy">' + esc(data.text) + '</p><div class="story-outcomes">' + data.consequences.map((t) => "<p>" + esc(t) + "</p>").join("") + '</div><div class="actions"></div>';
    button(
      b.querySelector(".actions"),
      "Return to Bellhollow",
      () => {
        game.loadArea("village");
        closeModal();
      },
      { className: "primary" }
    );
  }
  function epilogue() {
    const f = game.flags, b = openModal(
      "epilogue",
      "Bellhollow has its dawn",
      "Your journey continues beyond the end of the covenant."
    );
    folio();
    let future = {
      chapel: "The chapel bell rings again. The words of its covenant are spoken openly, and every villager has the right to refuse.",
      temple: "Four small altars stand beneath a single roof. Different prayers rise from the chapel, and none is taken by force.",
      watch: "The villagers hang the broken covenant above their meeting table. They keep their watch, accepting the gods\u2019 help without surrendering their own will."
    }[f.ending] || "The village is free.";
    b.innerHTML = '<div class="ending-symbol">\u2727</div><p class="ending-copy">' + esc(future) + '</p><p class="ending-copy">' + esc(
      f.brotherSaved ? "Hester and her brother rebuild the gate together." : "Hester repairs the gate, leaving a place beside the forge for her brother."
    ) + " " + esc(
      f.flourResolved ? "Nella opens the storehouse and begins counting tomorrow\u2019s bread." : "Nella turns the mill by hand until a new wheel can be made."
    ) + " " + esc(
      f.corvenFate === "captured" ? "Corven answers before the villagers whose wills he tried to take." : "The prior\u2019s altered words remain in the archive as evidence."
    ) + '</p><p class="note">' + [
      C.count(game.stats.kills, "foe") + " defeated",
      C.count(game.stats.seals, "binding") + " broken",
      C.count(game.stats.parries, "perfect guard")
    ].join(" \xB7 ") + '</p><div class="actions"></div>';
    button(b.querySelector(".actions"), "Walk through the village", closeModal, {
      className: "primary"
    });
  }
  function action(a) {
    var _a, _b2, _c2;
    if (!game) return;
    if (ui.kind === "death" || game.player.hp <= 0) return;
    if (a === "pause") {
      if (ui.kind) closeModal();
      else pause();
      return;
    }
    if (a === "journal") {
      journal();
      return;
    }
    if (a === "requests") {
      journal("requests");
      return;
    }
    if (a === "inventory") {
      inventory();
      return;
    }
    if (a === "development") {
      inventory("all", "development");
      return;
    }
    if (a === "skills") {
      inventory("all", "skills");
      return;
    }
    if (a === "phial1" || a === "phial2") {
      const kind = a === "phial1" ? "water" : "oil";
      if (!((_a = game.usePhial) == null ? void 0 : _a.call(game, kind))) {
        const ph = (_b2 = game.phials) == null ? void 0 : _b2.call(game);
        if (ph && !ph[kind]) toast("No " + C.PHIALS[kind].short.toLowerCase() + " left", "Phials are found on the fallen and in chests.");
        else if ((ph == null ? void 0 : ph.cooldown) > 0) toast("Not yet", "The last phial is still working \xB7 " + Math.ceil(ph.cooldown) + " s");
      }
      refresh();
      return;
    }
    if (a === "quest-fold") {
      game.settings.questFolded = !game.settings.questFolded;
      refresh();
      keepSetting("questFolded");
      return;
    }
    if (a === "settings") {
      settings();
      return;
    }
    if (a === "map") {
      mapModal();
      return;
    }
    if (a === "directory") {
      directory();
      return;
    }
    if (a === "navigate") {
      closeModal();
      navigate();
      return;
    }
    if (game.paused) return;
    if (a === "attack" || C.MELEE_ATTACKS[a]) (_c2 = game.releaseSpentTarget) == null ? void 0 : _c2.call(game);
    if (a === "attack") game.attack();
    if (C.MELEE_ATTACKS[a]) game.attack(a);
    if (a === "guard") {
      game.guard(true);
      guardPulse = Date.now() + 350;
    }
    if (a === "heal") game.heal();
    if (a === "skill1") game.skill(1);
    if (a === "skill2") game.skill(2);
    if (a === "interact") game.interact();
  }
  $("#interact-hint").addEventListener("click", () => action("interact"));
  $(".mini-ring").addEventListener("click", () => action("map"));
  $(".mini-ring").setAttribute("role", "button");
  $(".mini-ring").setAttribute("title", "Map & routes");
  for (const button2 of document.querySelectorAll("[data-melee]")) {
    const hint = () => {
      $("#melee-hint").textContent = C.MELEE_ATTACKS[button2.dataset.melee].text;
    };
    button2.addEventListener("pointerenter", hint);
    button2.addEventListener("focus", hint);
  }
  document.querySelectorAll("[data-action]").forEach((b) => b.addEventListener("click", () => action(b.dataset.action)));
  $("#new-game").onclick = newGame;
  $("#continue").onclick = () => {
    if (start(true) || !readSave()) return;
    const b = openModal("start-failed", "The journey could not be opened", "Your saved journey is untouched.");
    b.innerHTML = '<p class="dialogue-text">Something went wrong while preparing the world. Try again, or use Settings & controls to export the save file.</p><div class="actions"></div>';
    button(b.querySelector(".actions"), "Back to the title", closeModal, { className: "primary" });
  };
  $("#title-settings").onclick = () => settings();
  if ($("#title-unlock")) $("#title-unlock").onclick = () => unlockWindow();
  showUnlockState();
  unlockKnown = ((_c = C.Unlock) == null ? void 0 : _c.hasStore()) ? C.Unlock.owned() : null;
  if (updateContinue(readSave())) {
    $("#new-game").classList.remove("primary");
    $("#new-game").textContent = "Begin a new pilgrimage";
  }
  const titleSettings = () => C.titleSoundSettings(titleSaveSettings, globalSettings);
  let titleShown = false, titleArmed = false;
  const titleGestures = ["pointerdown", "keydown", "touchstart", "touchend", "click"];
  function titleRunning() {
    var _a;
    return ((_a = sound.ctx) == null ? void 0 : _a.state) === "running";
  }
  function disarmTitle() {
    if (!titleArmed) return;
    titleArmed = false;
    for (const g of titleGestures) window.removeEventListener(g, titleGesture, true);
  }
  function armTitle() {
    if (titleArmed) return;
    titleArmed = true;
    for (const g of titleGestures) window.addEventListener(g, titleGesture, { capture: true, passive: true });
  }
  const titleReplay = $("#title-prologue");
  if (titleReplay && C.Prologue)
    titleReplay.onclick = () => {
      if (!started) sound.apply(titleSettings());
      try {
        sound.init();
      } catch {
      }
      C.Prologue.play({ sound });
    };
  function titleMusic() {
    var _a, _b2;
    if (started) return disarmTitle();
    sound.apply(titleSettings());
    sound.init();
    (_a = sound.scene) == null ? void 0 : _a.call(sound, "title");
    kickTitleTrack();
    const woke = (_b2 = sound.wake) == null ? void 0 : _b2.call(sound);
    Promise.resolve(woke).then(() => {
      var _a2, _b3;
      if (titleRunning() && !((_b3 = (_a2 = sound._track) == null ? void 0 : _a2.el) == null ? void 0 : _b3.paused)) disarmTitle();
    });
  }
  function kickTitleTrack() {
    try {
      const t = sound._track;
      if (t && t.el && t.el.paused && sound.settings && sound.settings.master > 0 && sound.settings.music > 0) {
        t.wanted = true;
        const p = t.el.play();
        if (p && p.catch) p.catch(function () {});
      }
      if (sound.ctx && sound.ctx.state !== "running" && sound.ctx.resume) {
        const r = sound.ctx.resume();
        if (r && r.catch) r.catch(function () {});
      }
    } catch (e) {}
  }
  function titleGesture() {
    if (started) return disarmTitle();
    sound.init();
    if (titleShown) titleMusic();
  }
  armTitle();
  const showTitle = () => {
    titleShown = true;
    if (!started) titleMusic();
  };
  if ((_d = window.ClericBoot) == null ? void 0 : _d.ready) window.ClericBoot.ready(showTitle);
  else {
    $("#loading").hidden = true;
    showTitle();
  }
  const homeward = () => {
    if (!game.returnToVillage) return;
    if (game.area === "village")
      game.toast("Already in Bellhollow", "The homeward prayer is said on the road or in the deep.");
    else game.returnToVillage();
  };
  window.addEventListener("keydown", (e) => {
    if (recordKey) {
      e.preventDefault();
      if (e.key === "Escape") {
        recordKey.button.textContent = recordKey.settings.keys[recordKey.id];
        recordKey.button.classList.remove("recording");
        recordKey = null;
        return;
      }
      const k2 = C.keyName(e);
      if ([
        " ",
        "g",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight",
        "Control",
        "Shift",
        "Alt",
        "Meta"
      ].includes(k2)) {
        recordKey.button.textContent = "Reserved \xB7 choose another";
        return;
      }
      const r = recordKey, old = r.settings.keys[r.id];
      for (const id of Object.keys(r.settings.keys))
        if (r.settings.keys[id] === k2) r.settings.keys[id] = old;
      r.settings.keys[r.id] = k2;
      r.change();
      recordKey = null;
      settings("controls");
      return;
    }
    if (!started && ui.kind && e.key === "Escape") {
      closeModal();
      return;
    }
    if (!game || !started) return;
    const k = C.keyName(e);
    if ((e.ctrlKey || e.metaKey) && k !== "Escape") return;
    if (C.worldTakesKey(k, !!ui.kind, e.target)) e.preventDefault();
    if (e.repeat) return;
    if (k === "Escape") {
      if (ui.kind) closeModal();
      else pause();
      return;
    }
    const binds = game.settings.keys;
    if (ui.kind) {
      if (k === "Tab") return;
      if (C.typingTarget(e.target)) return;
      if (k === binds.journal && ui.kind === "journal" || k === binds.inventory && ui.kind === "inventory" || k === binds.skills && ui.kind === "inventory" || k === binds.map && ui.kind === "map")
        closeModal();
      return;
    }
    keys.add(k);
    for (const id of [
      "fast",
      "power",
      "stun",
      "sweep",
      "whirlwind",
      "heal",
      "skill1",
      "skill2",
      "interact",
      "journal",
      "inventory",
      "skills",
      "phial1",
      "phial2",
      "map",
      "homeward"
    ])
      if (k === binds[id]) {
        e.preventDefault();
        if (id === "map") mapModal();
        else if (id === "homeward") homeward();
        else action(id);
      }
    if (k === " ") game.guard(true);
    if (k === "g") navigate();
  });
  window.addEventListener("keyup", (e) => {
    keys.delete(C.keyName(e));
    if (e.key === " " && game) game.guard(guardHeld());
  });
  window.addEventListener("blur", () => {
    flushSettings();
    resetInput();
    if (started && !ui.kind) pause();
    else save();
  });
  window.addEventListener("pagehide", () => {
    flushSettings();
    saveNow();
  });
  document.addEventListener("visibilitychange", () => {
    var _a;
    if (document.hidden) {
      flushSettings();
      saveNow();
      resetInput();
      if (started && !ui.kind) pause();
      else save();
    }
    (_a = sound.hidden) == null ? void 0 : _a.call(sound, document.hidden);
  });
  function resizeInterface() {
    var _a, _b2, _c2, _d2, _e;
    const w = window.innerWidth, h = window.innerHeight, scale = Math.max(1, Math.min(1.5, w / 1280, h / 720));
    (_a = document.documentElement) == null ? void 0 : _a.style.setProperty("--hud-scale", scale);
    const { tabletScale, isTablet, touching } = globalThis.Cleric || {};
    (_c2 = document.documentElement) == null ? void 0 : _c2.style.setProperty("--tablet-scale", (_b2 = tabletScale == null ? void 0 : tabletScale(w, h)) != null ? _b2 : 1);
    (_e = (_d2 = document.body) == null ? void 0 : _d2.classList) == null ? void 0 : _e.toggle("tablet", !!(isTablet == null ? void 0 : isTablet(touching == null ? void 0 : touching(), w, h)));
  }
  resizeInterface();
  function resized() {
    frozenFrame = false;
    resizeInterface();
    renderer == null ? void 0 : renderer.resize();
  }
  window.addEventListener("resize", resized);
  function useTouch() {
    var _a;
    if ((_a = C.touching) == null ? void 0 : _a.call(C)) return;
    document.body.classList.add("touch");
    resized();
  }
  for (const gesture of ["pointerdown", "keydown"])
    document.addEventListener(gesture, () => {
      var _a;
      if (started && C.soundNeedsWake(sound)) (_a = sound.wake) == null ? void 0 : _a.call(sound);
    }, { capture: true, passive: true });
  for (const gesture of ["touchend", "click"])
    document.addEventListener(gesture, () => {
      var _a;
      if (started && C.soundNeedsWake(sound)) (_a = sound.wake) == null ? void 0 : _a.call(sound);
    }, { capture: true, passive: true });
  const canvas = $("#world");
  function guardHeld() {
    return !!(mouseButtons & 2) || touchGuard || padGuard || keys.has(" ") || Date.now() < guardPulse;
  }
  function syncMouse(e) {
    if (worldPointer === null || e.pointerId !== worldPointer) return;
    const before = mouseButtons;
    mouseButtons = e.buttons;
    if (!(mouseButtons & 1)) mouseDown = false;
    if ((before ^ mouseButtons) & 2) game.guard(guardHeld());
    if (mouseButtons & 1 && !(before & 1)) pressWorld(e);
    if (!mouseButtons) worldPointer = null;
  }
  function cancelMouse(e) {
    if (worldPointer === null || e.pointerId !== worldPointer) return;
    worldPointer = null;
    mouseDown = false;
    mouseButtons = 0;
    game.guard(guardHeld());
  }
  window.addEventListener("pointermove", syncMouse);
  window.addEventListener("pointerup", syncMouse);
  window.addEventListener("pointercancel", cancelMouse);
  canvas.addEventListener("lostpointercapture", cancelMouse);
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  const touchOwns = (e) => e.pointerType === "touch" && (typeof window.TouchEvent !== "undefined" || "ontouchstart" in window);
  canvas.addEventListener("pointermove", (e) => {
    if (touchOwns(e)) return;
    if (game && renderer) {
      if (e.pointerType === "touch") {
        dragWorld(e);
        return;
      }
      fingers = false;
      game.aim = renderer.fromScreen(e.clientX, e.clientY);
      renderer.lootPointer = e.pointerType === "touch" ? null : { x: e.clientX, y: e.clientY };
    }
  });
  canvas.addEventListener("pointerleave", () => {
    if (renderer) renderer.lootPointer = null;
  });
  canvas.addEventListener("pointerdown", (e) => {
    var _a;
    if (touchOwns(e)) return;
    if (!game || game.paused) return;
    sound.init();
    if (e.pointerType === "touch") {
      useTouch();
      fingers = true;
      renderer.lootPointer = null;
      worldTouch = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
      worldPointerAt = Date.now();
      return;
    }
    fingers = false;
    worldPointer = e.pointerId;
    (_a = canvas.setPointerCapture) == null ? void 0 : _a.call(canvas, worldPointer);
    syncMouse(e);
  });
  let worldTouch = null;
  function dragWorld(e) {
    var _a;
    if (e.pointerId === joyId) return setJoy(e);
    const from = worldTouch;
    if (!from || e.pointerId !== from.id || joyId !== null || game.paused) return;
    if (from.x > window.innerWidth * 0.45 || Math.hypot(e.clientX - from.x, e.clientY - from.y) <= C.TAP.slip) return;
    worldTouch = null;
    (_a = canvas.setPointerCapture) == null ? void 0 : _a.call(canvas, e.pointerId);
    takeStick(e, from);
    setJoy(e);
  }
  for (const type of ["pointerup", "pointercancel"])
    canvas.addEventListener(type, (e) => {
      var _a;
      if (touchOwns(e)) return;
      if (e.pointerId === joyId) return dropStick();
      const from = worldTouch;
      if (!from || e.pointerId !== from.id) return;
      worldTouch = null;
      if (type === "pointerup" && !(game == null ? void 0 : game.paused) && ((_a = C.isTap) == null ? void 0 : _a.call(C, from, { x: e.clientX, y: e.clientY, t: e.timeStamp })))
        tapWorld(e.clientX, e.clientY);
    });
  function tapWorld(x, y) {
    var _a, _b2;
    if (!renderer || renderer.onWorld && !renderer.onWorld(x, y)) return;
    const picked = C.pickNear((a, b) => renderer.pick(a, b), x, y);
    if (picked && game.enemies.includes(picked)) {
      (_a = game.setAttackTarget) == null ? void 0 : _a.call(game, picked);
      return;
    }
    (_b2 = game.clearAttackTarget) == null ? void 0 : _b2.call(game);
    if (picked) {
      if (Math.hypot(picked.x - game.player.x, picked.y - game.player.y) < 2.35) game.interact(picked);
      else game.approach(picked);
      return;
    }
    const t = renderer.fromScreen(x, y);
    if (game.walkToward(t.x, t.y)) renderer.walkMark = { ...game.path.at(-1), at: game.time };
  }
  function pressWorld(e) {
    var _a, _b2, _c2, _d2;
    if (renderer.onWorld && !renderer.onWorld(e.clientX, e.clientY)) return;
    const picked = renderer.pick(e.clientX, e.clientY);
    if (picked && !game.enemies.includes(picked)) {
      (_a = game.clearAttackTarget) == null ? void 0 : _a.call(game);
      if (Math.hypot(picked.x - game.player.x, picked.y - game.player.y) < 2.35)
        game.interact(picked);
      else game.approach(picked);
      return;
    }
    if (picked && game.enemies.includes(picked)) {
      game.aim = { x: picked.x, y: picked.y };
      if (e.shiftKey) {
        (_b2 = game.clearAttackTarget) == null ? void 0 : _b2.call(game);
        game.path = [];
        mouseDown = true;
        game.attack();
      } else {
        (_c2 = game.setAttackTarget) == null ? void 0 : _c2.call(game, picked);
        mouseDown = true;
      }
      return;
    }
    (_d2 = game.clearAttackTarget) == null ? void 0 : _d2.call(game);
    if (!e.shiftKey) {
      const t = renderer.fromScreen(e.clientX, e.clientY);
      game.moveTo(t.x, t.y);
    } else {
      mouseDown = true;
      game.path = [];
      game.attack();
    }
  }
  let stickPointerAt = 0,
    worldPointerAt = 0;
  let joyId = null, joyBase = null;
  const stick = $("#joystick");
  function takeStick(e, at) {
    joyId = e.pointerId;
    stick.style.transform = "";
    const r = C.clientRect(stick), zoom = stick.offsetWidth && r.width / stick.offsetWidth || 1;
    joyBase = { x: r.left + r.width / 2, y: r.top + r.height / 2, reach: r.width * 0.32, zoom };
    stick.classList.add("held");
    if (!at) return;
    stick.style.transform = "translate(" + (at.x - joyBase.x) / zoom + "px," + (at.y - joyBase.y) / zoom + "px)";
    joyBase.x = at.x;
    joyBase.y = at.y;
  }
  dropStick = () => {
    var _a;
    joyId = joyBase = null;
    joy = { x: 0, y: 0 };
    (_a = stick.classList) == null ? void 0 : _a.remove("held");
    stick.style.transform = "";
    const knob = stick.querySelector("i");
    if (knob) knob.style.transform = "";
  };
  stick.addEventListener("pointerdown", (e) => {
    if (touchOwns(e)) return;
    if (!game || game.paused) return;
    fingers = true;
    stick.setPointerCapture(e.pointerId);
    stickPointerAt = Date.now();
    takeStick(e);
    setJoy(e);
  });
  stick.addEventListener("pointermove", (e) => {
    if (touchOwns(e)) return;
    if (e.pointerId === joyId) setJoy(e);
  });
  for (const type of ["pointerup", "pointercancel"])
    stick.addEventListener(type, (e) => {
      if (touchOwns(e)) return;
      if (e.pointerId === joyId) dropStick();
    });

  // iPad / iOS 12: drive the movement circle, the world and the touch buttons straight
  // from TouchEvents as well. iOS before 13 has no PointerEvents (the ios12 build
  // synthesises them), iOS ignores `touch-action` before 13, and a touch the browser
  // claims for scrolling ends in touchcancel. Handling touches here, with
  // preventDefault, keeps the page still and the controls working either way.
  (function touchControls() {
    if (typeof window.TouchEvent === 'undefined' && !('ontouchstart' in window)) return;
    const OPT = { passive: false };
    const find = (list, id) => {
      for (let i = 0; i < list.length; i++) if (list[i].identifier === id) return list[i];
      return null;
    };
    const stop = e => {
      if (e.cancelable) e.preventDefault();
    };
    // ---- movement circle
    let stickTouch = null;
    const pointerTookStick = () => stick.classList.contains('held') && Date.now() - stickPointerAt < 1500;
    stick.addEventListener(
      'touchstart',
      e => {
        stop(e);
        if (!game || game.paused || stickTouch !== null) return;
        const t = e.changedTouches[0];
        if (!t) return;
        if (pointerTookStick()) return;
        stickTouch = t.identifier;
        fingers = true;
        takeStick(t, null);
        setJoy(t);
      },
      OPT
    );
    stick.addEventListener(
      'touchmove',
      e => {
        stop(e);
        if (stickTouch === null) return;
        const t = find(e.changedTouches, stickTouch) || find(e.touches, stickTouch);
        if (t) setJoy(t);
      },
      OPT
    );
    const stickEnd = e => {
      if (stickTouch === null || !find(e.changedTouches, stickTouch)) return;
      stickTouch = null;
      dropStick();
    };
    stick.addEventListener('touchend', stickEnd, OPT);
    stick.addEventListener('touchcancel', stickEnd, OPT);
    // A finger that leaves the circle still steers until it lifts.
    window.addEventListener(
      'touchmove',
      e => {
        if (stickTouch === null) return;
        const t = find(e.changedTouches, stickTouch);
        if (t) setJoy(t);
      },
      { passive: true }
    );
    const stickWindowEnd = e => {
      if (stickTouch !== null && find(e.changedTouches, stickTouch)) {
        stickTouch = null;
        dropStick();
      }
    };
    window.addEventListener('touchend', stickWindowEnd, { passive: true });
    window.addEventListener('touchcancel', stickWindowEnd, { passive: true });

    // ---- world: a still tap walks / uses, a drag on the left raises the stick
    let worldFinger = null;
    canvas.addEventListener(
      'touchstart',
      e => {
        stop(e);
        if (!game || game.paused) return;
        sound.init();
        useTouch();
        fingers = true;
        if (renderer) renderer.lootPointer = null;
        const t = e.changedTouches[0];
        if (!t || worldFinger) return;
        if (worldTouch && Date.now() - worldPointerAt < 1500) return;
        worldFinger = { id: t.identifier, x: t.clientX, y: t.clientY, t: e.timeStamp, stick: false };
      },
      OPT
    );
    canvas.addEventListener(
      'touchmove',
      e => {
        stop(e);
        const from = worldFinger;
        if (!from || !game || game.paused) return;
        const t = find(e.changedTouches, from.id);
        if (!t) return;
        if (from.stick) return setJoy(t);
        if (stickTouch !== null || joyId !== null) return;
        if (from.x > window.innerWidth * 0.45 || Math.hypot(t.clientX - from.x, t.clientY - from.y) <= C.TAP.slip) return;
        from.stick = true;
        takeStick(t, from);
        setJoy(t);
      },
      OPT
    );
    const worldEnd = e => {
      const from = worldFinger;
      if (!from) return;
      const t = find(e.changedTouches, from.id);
      if (!t) return;
      worldFinger = null;
      if (from.stick) return dropStick();
      if (
        e.type === 'touchend' &&
        game &&
        !game.paused &&
        C.isTap &&
        C.isTap(from, { x: t.clientX, y: t.clientY, t: e.timeStamp })
      )
        tapWorld(t.clientX, t.clientY);
    };
    canvas.addEventListener('touchend', worldEnd, OPT);
    canvas.addEventListener('touchcancel', worldEnd, OPT);

    // ---- touch buttons (strike, guard, prayers...)
    for (const b of document.querySelectorAll('[data-touch]')) {
      let id = null,
        pressedAt = 0;
      const release = () => {
        id = null;
        if (b.dataset.touch === 'attack') {
          touchAttack = false;
          maceLets();
        }
        if (b.dataset.touch === 'guard') touchGuard = false;
      };
      b.addEventListener(
        'touchstart',
        e => {
          stop(e);
          if (id !== null) return;
          const t = e.changedTouches[0];
          id = t ? t.identifier : 0;
          pressedAt = Date.now();
          if (b.__pointerAt && Date.now() - b.__pointerAt < 1500) { id = null; return; }
          fingers = true;
          sound.init();
          const a = b.dataset.touch;
          if (typeof nameRing === 'function') nameRing(a, b);
          if (a === 'attack') {
            touchAttack = true;
            maceSteps();
          } else if (a === 'guard') touchGuard = true;
          else action(a);
        },
        OPT
      );
      const end = e => {
        if (id === null) return;
        if (e.changedTouches && e.changedTouches.length && !find(e.changedTouches, id)) return;
        release();
      };
      b.addEventListener('touchend', end, OPT);
      b.addEventListener('touchcancel', end, OPT);
    }
  })();
  function setJoy(e) {
    if (!joyBase || (game == null ? void 0 : game.paused)) return;
    const { reach, zoom } = joyBase, x = e.clientX - joyBase.x, y = e.clientY - joyBase.y, l = Math.hypot(x, y) || 1, m = Math.min(reach, l);
    joy = m < reach * 0.1 ? { x: 0, y: 0 } : { x: x / l * m / reach, y: y / l * m / reach };
    stick.querySelector("i").style.transform = "translate(" + x / l * m / zoom + "px," + y / l * m / zoom + "px)";
  }
  const playSound = sound.play;
  sound.play = function(id, ...rest) {
    if (started && game && game.settings.shake !== 0) C.haptic(id);
    return playSound.call(this, id, ...rest);
  };
  let maceLock = false;
  function maceSteps() {
    var _a;
    if (!game || game.paused || game.attackTargetMode || joy.x || joy.y) return;
    if (game.target(((_a = game.meleeState("fast")) == null ? void 0 : _a.reach) || 1.5)) return;
    const foe = C.foeToStepTo(game);
    if (foe && game.setAttackTarget(foe)) maceLock = true;
  }
  function maceLets() {
    if (!maceLock) return;
    maceLock = false;
    if (game == null ? void 0 : game.attackTargetMode) {
      game.clearAttackTarget();
      game.path = [];
    }
  }
  let ringUses = null, ringTimer = 0;
  function nameRing(id, b) {
    const entry = C.RING.names[id];
    if (!entry || !document.body.classList.contains("tablet")) return;
    if (!ringUses)
      try {
        ringUses = JSON.parse(localStorage.getItem(C.RING.key) || "{}") || {};
      } catch {
        ringUses = {};
      }
    if ((ringUses[id] || 0) >= C.RING.uses) return;
    ringUses[id] = (ringUses[id] || 0) + 1;
    try {
      localStorage.setItem(C.RING.key, JSON.stringify(ringUses));
    } catch {
    }
    let plate = $("#ring-name");
    if (!plate) {
      plate = document.createElement("div");
      plate.id = "ring-name";
      plate.setAttribute("aria-hidden", "true");
      $("#touch-controls").append(plate);
    }
    plate.innerHTML = "<b>" + esc(/^skill/.test(id) ? b.title || entry[0] : entry[0]) + "</b>" + esc(entry[1]);
    plate.classList.add("shown");
    clearTimeout(ringTimer);
    ringTimer = setTimeout(() => plate.classList.remove("shown"), 2200);
  }
  const ringTaught = { hint: [], lesson: /* @__PURE__ */ new Map() };
  function showTaught() {
    const on = /* @__PURE__ */ new Set([...ringTaught.hint, ...ringTaught.lesson.keys()]);
    for (const b of document.querySelectorAll(".touch-buttons [data-touch]")) b.classList.toggle("taught", on.has(b.dataset.touch));
  }
  function teachRing(text, ms = 0) {
    if (!document.body.classList.contains("tablet")) return;
    const ids = C.ringNamed(text, ["skill1", "skill2"].map((id) => {
      var _a;
      return (_a = $('[data-touch="' + id + '"]')) == null ? void 0 : _a.title;
    }));
    if (!ms) {
      if (ids.join() === ringTaught.hint.join()) return;
      ringTaught.hint = ids;
    } else
      for (const id of ids) {
        clearTimeout(ringTaught.lesson.get(id));
        ringTaught.lesson.set(id, setTimeout(() => {
          ringTaught.lesson.delete(id);
          showTaught();
        }, ms));
      }
    showTaught();
  }
  for (const b of document.querySelectorAll("[data-touch]")) {
    b.addEventListener("pointerdown", (e) => {
      if (touchOwns(e)) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      fingers = true;
      b.__pointerAt = Date.now();
      sound.init();
      let a = b.dataset.touch;
      nameRing(a, b);
      if (a === "attack") {
        touchAttack = true;
        maceSteps();
      } else if (a === "guard") touchGuard = true;
      else action(a);
    });
    for (const ty of ["pointerup", "pointercancel"])
      b.addEventListener(ty, (e) => {
        if (touchOwns(e)) return;
        if (b.dataset.touch === "attack") {
          touchAttack = false;
          maceLets();
        }
        if (b.dataset.touch === "guard") {
          touchGuard = false;
          if (game) game.guard(guardHeld());
        }
      });
  }
  if (matchMedia("(pointer: coarse)").matches) useTouch();
  let padPrev = [], padJoy = { x: 0, y: 0 }, padAttack = false, padGuard = false, padSeen = false;
  function padWindow(a) {
    var _a, _b2, _c2, _d2;
    const m = $("#modal");
    if (a === "close") return action("pause");
    const items = [...m.querySelectorAll('button:not([disabled]), a[href], input, select, [tabindex="0"]')].filter((e) => e.getClientRects().length);
    const at = items.indexOf(document.activeElement);
    if (a === "press") return at >= 0 ? items[at].click() : ((_a = items[0]) == null ? void 0 : _a.classList.add("pad-focus"), (_b2 = items[0]) == null ? void 0 : _b2.focus());
    const next = items[(at + (a === "next" ? 1 : -1) + items.length) % items.length] || items[0];
    (_c2 = m.querySelector(".pad-focus")) == null ? void 0 : _c2.classList.remove("pad-focus");
    next == null ? void 0 : next.classList.add("pad-focus");
    next == null ? void 0 : next.focus();
    (_d2 = next == null ? void 0 : next.scrollIntoView) == null ? void 0 : _d2.call(next, { block: "nearest" });
  }
  function pollPad() {
    var _a, _b2;
    const pads = typeof navigator !== "undefined" && ((_a = navigator.getGamepads) == null ? void 0 : _a.call(navigator)), pad = [...pads || []].find((p) => p && p.connected);
    if (!pad || !((_b2 = C.VestryView) == null ? void 0 : _b2.readGamepad)) {
      padJoy = { x: 0, y: 0 };
      padAttack = false;
      if (padGuard) {
        padGuard = false;
        game.guard(guardHeld());
      }
      padPrev = [];
      return;
    }
    if (!padSeen) {
      padSeen = true;
      toast("Gamepad ready", C.VestryView.PAD_GUIDE);
    }
    const r = C.VestryView.readGamepad(pad, padPrev, !!ui.kind);
    padPrev = r.down;
    padJoy = r.move;
    padAttack = r.attack;
    const padWasGuarding = padGuard;
    padGuard = r.guard;
    if (padWasGuarding && !padGuard) game.guard(guardHeld());
    for (const a of r.pressed) (ui.kind ? padWindow : action)(a);
  }
  function frame(ts) {
    var _a;
    try {
      updateFrame(ts);
      requestAnimationFrame(frame);
    } catch (error) {
      console.error("Journey interrupted", error);
      started = false;
      if (game) game.paused = true;
      const notice2 = document.createElement("dialog");
      notice2.className = "stopped";
      notice2.textContent = "Play stopped unexpectedly. Your journey is safe: it continues from your last save.";
      const retry = document.createElement("button");
      retry.textContent = "Continue from the last save";
      retry.onclick = () => window.location.reload();
      notice2.append(retry);
      (_a = notice2.addEventListener) == null ? void 0 : _a.call(notice2, "cancel", (e) => e.preventDefault());
      document.body.append(notice2);
      notice2.showModal();
    }
  }
  let paintFaults = [];
  function paint(ts, ...args) {
    try {
      renderer.render(...args);
      return true;
    } catch (error) {
      paintFaults = paintFaults.filter((t) => ts - t < 2e3);
      paintFaults.push(ts);
      if (paintFaults.length >= 3) throw error;
      console.error("A frame could not be drawn", error);
      const canvas2 = renderer.canvas;
      if (canvas2) canvas2.width = canvas2.width;
      renderer.resize();
      return false;
    }
  }
  function updateFrame(ts) {
    var _a, _b2;
    let dt = lastFrame ? Math.min(0.133, (ts - lastFrame) / 1e3) : 1 / 60;
    lastFrame = ts;
    if (game && renderer && started) {
      pollPad();
      if (game.paused && frozenFrame) {
        sound.update(game, dt);
        return;
      }
      const b = game.settings.keys;
      let sx = (keys.has(b.right) || keys.has("ArrowRight") ? 1 : 0) - (keys.has(b.left) || keys.has("ArrowLeft") ? 1 : 0) + joy.x + padJoy.x, sy = (keys.has(b.down) || keys.has("ArrowDown") ? 1 : 0) - (keys.has(b.up) || keys.has("ArrowUp") ? 1 : 0) + joy.y + padJoy.y;
      let dx = sx + sy, dy = sy - sx;
      if (maceLock && (joy.x || joy.y || !game.attackTargetMode)) maceLets();
      if (fingers && !game.paused) (_a = game.releaseSpentTarget) == null ? void 0 : _a.call(game);
      if (touchAttack && !maceLock && !game.paused) maceSteps();
      if (fingers && !game.attackTargetMode) game.aim = null;
      accumulator = game.paused ? 0 : Math.min(accumulator + dt, 0.133);
      if (game.paused || game.player.hp <= 0) sound.update(game, dt);
      while (accumulator >= 1 / 60 && !game.paused && game.player.hp > 0) {
        game.tick(1 / 60, {
          dx,
          dy,
          attack: mouseDown || touchAttack || padAttack || keys.has(b.fast),
          guard: guardHeld()
        });
        accumulator -= 1 / 60;
      }
      const cap = ((_b2 = C.renderQuality) == null ? void 0 : _b2.call(C, game).fpsCap) || 0;
      if (!cap || ts - lastRender >= 1e3 / cap - 4) {
        const renderDt = lastRender ? (ts - lastRender) / 1e3 : 0;
        frozenFrame = paint(ts, game.paused ? 1 : accumulator * 60, renderDt, Math.min(0.133, renderDt || 1 / 60)) && game.paused;
        lastRender = ts;
      }
      hudTimer += dt;
      if (hudTimer > 0.08) {
        hudTimer = 0;
        refresh();
        const lesson = game.fieldLesson(document.body.classList.contains("touch"));
        if (lesson) {
          toast(...lesson);
          teachRing(lesson.join(". "), 6e3);
        }
      }
    }
  }
  requestAnimationFrame(frame);
})();
