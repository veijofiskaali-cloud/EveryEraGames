'use strict';
(() => {
  const C = Cleric,
    $ = s => document.querySelector(s),
    esc = s =>
      String(s ?? '').replace(
        /[&<>"']/g,
        x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]
      );
  let game = null,
    renderer = null,
    sound = new C.Sound(),
    started = false,
    keys = new Set(),
    mouseDown = false,
    worldPointer = null,
    mouseButtons = 0,
    guardPulse = 0,
    touchAttack = false,
    touchGuard = false,
    joy = { x: 0, y: 0 },
    // Lets go of the touch stick (set where the stick is wired).
    dropStick = () => {},
    // A fingertip steers: nothing hovers, so the aim is the nearest foe.
    fingers = false,
    recordKey = null,
    ui = { kind: null, speaker: null },
    // What the player last asked in a conversation; kept outside `ui`, which each modal resets.
    lastAsked = null,
    lastFrame = 0,
    lastRender = 0,
    frozenFrame = false,
    hudTimer = 0,
    accumulator = 0;
  function readSettings() {
    try {
      const src = JSON.parse(localStorage.getItem(C.SAVE_KEY + '-settings'));
      if (!src || typeof src !== 'object' || Array.isArray(src)) return {};
      const settings = {};
      for (const id of ['master', 'music', 'effects', 'ambient', 'voices', 'shake', 'brightness', 'uiScale']) {
        if (!Number.isFinite(src[id])) continue;
        const [min, max] = id === 'brightness' ? [0.6, 1.8] : id === 'uiScale' ? [0.8, 1.3] : [0, 1];
        settings[id] = Math.max(min, Math.min(max, src[id]));
      }
      for (const id of ['captions', 'clickMove', 'hints', 'questFolded'])
        if (typeof src[id] === 'boolean') settings[id] = src[id];
      if (Object.hasOwn(C.QUALITY, src.quality)) settings.quality = src.quality;
      if (Object.hasOwn(C.BAG_SORTS, src.bagSort)) settings.bagSort = src.bagSort;
      if (src.lootFilter && typeof src.lootFilter === 'object')
        settings.lootFilter = C.normalizeLootFilter(src.lootFilter);
      if (src.keys && typeof src.keys === 'object' && !Array.isArray(src.keys))
        settings.keys = Object.fromEntries(Object.entries(src.keys).filter(([id, key]) =>
          Object.hasOwn(C.DEFAULT_KEYS, id) && typeof key === 'string' && key));
      return settings;
    } catch {
      return {};
    }
  }
  const globalSettings = readSettings();
  let settingsDirty = false;
  function flushSettings() {
    if (!settingsDirty) return;
    try {
      localStorage.setItem(C.SAVE_KEY + '-settings', JSON.stringify(globalSettings));
      settingsDirty = false;
    } catch {}
  }
  const previousKey = C.SAVE_KEY + '-previous', recoveryKey = C.SAVE_KEY + '-last-good';
  // The primary doubles as the manifest. A new previous copy is staged at
  // an unused key, then becomes visible with the one atomic primary write.
  let expectedPrimary, conflict = false, importRequest = 0;
  const protectedKey = C.SAVE_KEY + '-unsupported', migrationKey = C.SAVE_KEY + '-original';
  // Avoid reparsing the entire previous save on every autosave. Retain only
  // its header, never another live world or generated item registry.
  let header;
  function inspect(raw) {
    if (header && header.raw === raw) return header;
    header = { raw, kind: raw === null ? 'missing' : 'malformed', storage: {} };
    try {
      const data = JSON.parse(raw);
      if (data?.version > C.VERSION || data?.worldRevision > C.WORLD_REVISION) header.kind = 'unsupported';
      else if (data?.version === C.VERSION)
        header.kind = (data.worldRevision || 0) < C.WORLD_REVISION ? 'migration' : 'current';
      header.storage = data?.storage || {};
    } catch {}
    return header;
  }
  const uniqueId = () => window.crypto?.randomUUID?.() || Date.now() + '-' + Math.random();
  function previousSlot(raw) {
    const slot = inspect(raw).storage.previous;
    return typeof slot === 'string' && slot.startsWith(previousKey + '-') ? slot : previousKey;
  }
  // Review r1 #10: the staged previous journey alternates between two fixed slots,
  // so it can be found without reading the primary. Older builds used
  // `-previous-<uuid>`; those are still found by a scan for the prefix.
  const alternateKey = previousKey + '-b';
  function previousSlots(primary) {
    const out = [previousSlot(primary), previousKey, alternateKey];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (typeof k === 'string' && k.startsWith(previousKey + '-')) out.push(k);
      }
    } catch {}
    return [...new Set(out)];
  }
  /** The previous journey's raw text: the slot the primary names, else any readable slot. */
  function previousRaw(primary) {
    for (const k of previousSlots(primary)) {
      const raw = localStorage.getItem(k);
      if (raw && (k === previousSlot(primary) || trial(raw))) return raw;
    }
    return null;
  }
  function writer(action) {
    const locks = window.navigator?.locks;
    if (locks) return locks.request(C.SAVE_KEY, action).catch(() => reportSave(false));
    // Older browsers can serialize localStorage access via a read/write
    // transaction shared by all tabs. Run the synchronous action while active.
    // If IndexedDB is blocked or fails (e.g. Safari 12 private mode or restricted
    // WebView), fall back to a direct localStorage write instead of dropping saves.
    const direct = () => {
      try {
        return action();
      } catch {
        return reportSave(false);
      }
    };
    if (window.indexedDB) return new Promise(resolve => {
      let settled = false;
      const done = ok => {
        if (!settled) {
          settled = true;
          resolve(ok);
        }
      };
      const fallback = () => done(direct());
      let open;
      try {
        open = window.indexedDB.open(C.SAVE_KEY + '-writer', 1);
      } catch {
        return fallback();
      }
      open.onupgradeneeded = () => {
        try { open.result.createObjectStore('writers'); } catch {}
      };
      open.onerror = fallback;
      open.onblocked = fallback;
      open.onsuccess = () => {
        const db = open.result;
        try {
          const tx = db.transaction('writers', 'readwrite');
          tx.oncomplete = () => { try { db.close(); } catch {} };
          tx.onabort = () => { try { db.close(); } catch {} fallback(); };
          tx.onerror = () => { try { db.close(); } catch {} fallback(); };
          tx.objectStore('writers').get(0).onsuccess = () => done(direct());
        } catch {
          try { db.close(); } catch {}
          fallback();
        }
      };
    });
    return direct();
  }
  let pendingBackup = false, nextBackup = 0, saveWarning, titleSaveSettings;

  // Game.load installs generated items globally. Keep its writes and all load-time
  // events away from the active game, even if a late migration throws.
  function trial(raw) {
    const registry = C.ITEMS;
    try {
      C.ITEMS = Object.fromEntries(Object.entries(registry).filter(([id]) => !id.startsWith('gear_')));
      const candidate = new C.Game();
      if (raw !== undefined && !candidate.load(JSON.parse(raw))) return null;
      const p = candidate.player;
      if (![p.x, p.y, p.hp, p.faith, candidate.maxHP(), candidate.maxFaith(), candidate.damage(), candidate.armor()].every(Number.isFinite) ||
          !C.validateSave(C.saveData(candidate))) return null;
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
      for (const key of [C.SAVE_KEY, recoveryKey, ...previousSlots(primary), C.SAVE_KEY + '-before-v06']) {
        const raw = key === C.SAVE_KEY ? primary : localStorage.getItem(key), result = raw && trial(raw);
        if (result) return { ...result, primary, recovered: key !== C.SAVE_KEY };
      }
    } catch {}
    return null;
  }
  function updateContinue(result) {
    const el = $('#continue');
    el.hidden = !result;
    el.textContent = result?.recovered ? 'Recover last working journey →' : 'Continue your journey →';
    const line = $('#title-save');
    if (line) {
      let lost = false;
      try {
        lost = !result && localStorage.getItem(C.SAVE_KEY) !== null;
      } catch {}
      // Whose journey waits here; or, when none opens, that the file is still there.
      line.textContent = result
        ? C.saveSummary(C.saveData(result.candidate))
        : lost
          ? 'The saved journey on this device could not be read. Its file is kept until a new journey begins.'
          : '';
      line.hidden = !line.textContent;
      line.classList?.toggle('warning', lost);
    }
    titleSaveSettings = result?.candidate.settings;
    return !!result;
  }
  function exportSave() {
    try {
      downloadSave(JSON.stringify(snapshot(), null, 2), 'The_Cleric_save.json');
    } catch {
      tell('This journey could not be validated. Your stored saves are unchanged.');
    }
  }
  /**
   * A small question or notice above everything, windows included. An app's web view
   * may show no alert or confirm at all, so the browser's own are only the fallback
   * for hosts without <dialog>.
   */
  function notice(text, answers) {
    const box = document.createElement('dialog');
    if (typeof box.showModal !== 'function') return false;
    box.className = 'notice';
    const p = document.createElement('p');
    p.textContent = text;
    const row = document.createElement('div');
    row.className = 'actions';
    box.append(p, row);
    for (const [label, fn, primary] of answers)
      button(row, label, () => {
        box.close();
        fn?.();
      }, { className: primary ? 'primary' : '' });
    box.addEventListener('close', () => box.remove());
    document.body.append(box);
    box.showModal();
    return true;
  }
  function tell(text) {
    if (!notice(text, [['Close', null, true]])) alert(text);
  }
  function ask(text, yes, go) {
    if (!notice(text, [['Keep', null], [yes, go, true]]) && window.confirm(text)) go();
  }
  /** A save file for the player: the share sheet (Files, AirDrop) on touch, else a download. */
  function downloadSave(raw, filename) {
    const share = C.touching?.() && typeof File === 'function' && window.navigator;
    if (share && share.canShare) {
      const file = new File([raw], filename, { type: 'application/json' });
      if (share.canShare({ files: [file] })) {
        share.share({ files: [file] }).catch(e => {
          if (e?.name !== 'AbortError') downloadFile(raw, filename);
        });
        return;
      }
    }
    downloadFile(raw, filename);
  }
  function downloadFile(raw, filename) {
    const blob = new Blob([raw], { type: 'application/json' }),
      a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function reportSave(ok) {
    const message = conflict ? 'Another tab saved this journey. Export your copy or reload before continuing.' : ok ? 'Journey saved · ' +
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) :
      'Journey not saved. Export a copy before leaving.';
    $('#save-status').textContent = message;
    if (ui.kind === 'pause') $('.modal-top p').textContent = message;
    if (!ok && !saveWarning) {
      saveWarning = document.createElement('div');
      saveWarning.id = 'save-warning';
      saveWarning.setAttribute('role', 'alert');
      saveWarning.textContent = message;
      button(saveWarning, 'Export save', exportSave);
      document.body.append(saveWarning);
    }
    if (conflict && saveWarning && !saveWarning.dataset.conflict) {
      saveWarning.dataset.conflict = 'true';
      button(saveWarning, 'Reload saved journey', () => window.location.reload());
    }
    if (saveWarning) saveWarning.hidden = ok;
    return ok;
  }
  function snapshot() {
    const data = C.saveData(game);
    if (!C.validateSave(data)) throw Error('Invalid journey');
    return data;
  }
  function writeSave(data) {
    const current = localStorage.getItem(C.SAVE_KEY);
    if (current !== expectedPrimary) {
      conflict = true;
      throw Error('Stale journey');
    }
    const { kind, storage: last } = inspect(current), oldSlot = previousSlot(current),
      rotate = pendingBackup && current !== null,
      previous = rotate && localStorage.getItem(oldSlot) !== null ? (oldSlot === previousKey ? alternateKey : previousKey) : oldSlot,
      continuing = !pendingBackup && typeof last.journey === 'string' &&
        Number.isSafeInteger(last.revision) && last.revision >= 0 && last.revision < Number.MAX_SAFE_INTEGER;
    data.storage = {
      journey: continuing ? last.journey : uniqueId(),
      revision: continuing ? last.revision + 1 : 1,
      previous
    };
    const raw = JSON.stringify(data);
    const protect = kind === 'unsupported' ? protectedKey :
      kind === 'migration' && !pendingBackup ? migrationKey : null;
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
    header = { raw, kind: 'current', storage: data.storage };
    expectedPrimary = raw;
    pendingBackup = false;
    if (previous !== oldSlot) {
      try { localStorage.removeItem(oldSlot); } catch {}
    }
    if (Date.now() >= nextBackup) {
      nextBackup = Date.now() + 60000;
      try {
        if (trial(raw)) localStorage.setItem(recoveryKey, raw);
      } catch {} // Primary committed even if the optional checkpoint won't fit.
    }
  }
  function save() {
    if (!started || !game || (game.player.hp <= 0 && ui.kind !== 'death')) return false;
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
  /**
   * Review r1 #4: the page is going away (tab closed, navigation). The locked
   * writer is asynchronous and would never get to run, so write synchronously
   * now; writeSave still refuses when another tab changed the stored journey.
   */
  function saveNow() {
    if (!started || !game || conflict || (game.player.hp <= 0 && ui.kind !== 'death')) return false;
    try {
      writeSave(snapshot());
    } catch {
      return false;
    }
    return reportSave(true);
  }
  /** Keeps a setting changed outside the settings window (bag sort, quest fold) in the shared copy too. */
  function keepSetting(key) {
    if (!game) return;
    globalSettings[key] = game.settings[key];
    try {
      const shared = readSettings();
      shared[key] = game.settings[key];
      localStorage.setItem(C.SAVE_KEY + '-settings', JSON.stringify(shared));
    } catch {}
    save();
  }
  function toast(title, text = '', error = false) {
    text = globalThis.Cleric?.say?.(text) ?? text;
    // Review A-07: a refusal ("Not enough devotion", a locked gate) is heard as well as read.
    if (error) sound.play('cancel');
    // The same message again (a button pressed over and over) counts on its plate
    // instead of covering the fight with copies.
    const key = title + '\n' + text,
      again = Array.from($('#toast-stack').children || []).find(e => e.toastKey === key);
    if (again) {
      clearTimeout(again.timer);
      again.times++;
      again.querySelector('strong').innerHTML = esc(title) + '<span class="toast-times">×' + again.times + '</span>';
      again.classList.remove('bump');
      void again.offsetWidth;
      again.classList.add('bump');
      again.timer = setTimeout(() => again.remove(), 4500);
      return;
    }
    const el = document.createElement('div');
    el.className = 'toast' + (error ? ' error' : '');
    el.toastKey = key;
    el.times = 1;
    el.innerHTML = '<strong>' + esc(title) + '</strong><span class="toast-body">' + esc(text) + '</span>';
    const stack = $('#toast-stack'), previous = stack.lastElementChild;
    stack.append(el);
    if (previous) setTimeout(() => previous.classList.add('toast-older'), 1500);
    el.timer = setTimeout(() => el.remove(), 4500);
  }
  /**
   * Corven's judgement is asked once, when he falls, and the hearing and the ending
   * turn on it. A journey that left it open (a closed page, or an older build where
   * the window could be dismissed) is asked again in the hall where he kneels.
   */
  function openJudgement() {
    if (!started || ui.kind || !game.flags.corvenDefeated || game.flags.corvenFate) return;
    if (game.map.objects?.some(o => o.type === 'corven')) talk('corven-fate');
  }
  function onEvent(type, d) {
    if (!game) return;
    if (type === 'toast') {
      toast(d.title, d.text, d.error);
      // A notice that names a ring button lights it (O-01).
      if (!d.error) teachRing(d.title + '. ' + (C.say?.(d.text) ?? d.text), 6000);
    }
    if (type === 'save') save();
    if (type === 'changed' || type === 'area') {
      frozenFrame = false;
      refresh();
    }
    if (type === 'area') openJudgement();
    if (type === 'dialog') talk(d.id);
    if (type === 'screen') {
      if (d.id === 'training') callingTraining();
      else if (d.id === 'shop') shop();
      else if (d.id === 'identify') C.IdentifyView.openMara(game, { openModal, folio, button });
      else if (d.id === 'shrine') shrine();
      else if (d.id === 'prepare') prepare();
      else if (d.id === 'ending') ending();
      else if (d.id === 'ab_stash') pilgrimStash();
      else if (d.id === 'ab_shrine') roadShrine();
      else closeModal();
    }
    if (type === 'shrine') shrine(!!d.rest);
    if (type === 'text') textModal(d.title, d.text);
    if (type === 'choice') choiceModal(d);
    if (type === 'locked') lockedGate(d.object, d.message);
    if (type === 'unlock') unlockWindow(d);
    if (type === 'death') death();
    if (type === 'ending') ending();
    if (type === 'caption' && game.settings.captions) {
      $('#captions').textContent = d.text;
      // UI audit 12/2026: an older caption's timer no longer clears a newer one early.
      // A long line stays long enough to be read (about 14 letters a second, 3 to 7 s).
      setTimeout(() => {
        if ($('#captions').textContent === d.text) $('#captions').textContent = '';
      }, C.captionTime(d.text));
    }
  }
  function resetInput() {
    if (game?.clearAttackTarget) game.clearAttackTarget();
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
  let equipmentConnectorCleanup = () => {};
  // A folio window (conversation, choice, note, shop) fades out over a moment after
  // it closes; the game is already running again. Opening any window cancels it.
  let closingTimer = 0,
    modalOpener = null;
  const reducedMotion = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  function hideModalLayer() {
    const layer = $('#modal-layer'),
      m = $('#modal');
    clearTimeout(closingTimer);
    // Review F10: the HUD behind a window was reachable with Tab; it is inert while
    // a window is open, and focus goes back to whatever opened the window.
    $('#hud').inert = false;
    const back = modalOpener;
    modalOpener = null;
    if (back && back.isConnected && !back.closest?.('[hidden]')) back.focus?.();
    if (!m.classList.contains('folio') || reducedMotion()) {
      layer.hidden = true;
      return;
    }
    layer.classList.add('closing');
    m.classList.add('folio-out');
    closingTimer = setTimeout(() => {
      layer.hidden = true;
      layer.classList.remove('closing');
      m.classList.remove('folio-out');
    }, 200);
  }
  /**
   * A drawn sigil for a speaker without a portrait (or a window without a speaker):
   * a chapel bell in a ring of light, with the speaker's initials under it.
   */
  function sigil(initials = '') {
    return (
      '<svg viewBox="0 0 100 112" aria-hidden="true"><defs><radialGradient id="sigil-glow" cx="50%" cy="46%" r="50%"><stop offset="0" stop-color="#e8c47a" stop-opacity=".28"/><stop offset="1" stop-color="#e8c47a" stop-opacity="0"/></radialGradient></defs>' +
      '<circle cx="50" cy="50" r="44" fill="url(#sigil-glow)"/><circle cx="50" cy="50" r="36" fill="none" stroke="#8c6a3e" stroke-width="1" stroke-dasharray="2 4"/>' +
      '<g fill="none" stroke="#d6b06c" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"><circle cx="50" cy="20" r="4.5"/><path d="M50 25c-13 0-20 10-20 24v15l-7 10h54l-7-10V49c0-14-7-24-20-24Z"/><path d="M36 66h28" stroke-width="1.4"/></g>' +
      '<circle cx="50" cy="80" r="4.5" fill="#d6b06c"/>' +
      (initials
        ? '<text x="50" y="104" text-anchor="middle" font-family="Georgia,serif" font-size="15" letter-spacing="3" fill="#e2c38a">' +
          esc(initials) +
          '</text>'
        : '') +
      '</svg>'
    );
  }
  /**
   * Gives the open window the folio frame (dialogue-view.css). `speaker` puts a
   * portrait medallion and name plate in its header; otherwise a sigil.
   */
  function folio(speaker = null) {
    const m = $('#modal');
    m.classList.add('folio');
    const top = m.querySelector('.modal-top');
    if (!top || speaker === false) return;
    const mark = document.createElement('div');
    if (speaker) {
      mark.className = 'folio-speaker';
      mark.innerHTML =
        '<span class="folio-sigil"><canvas role="img" aria-label="Portrait of ' +
        esc(speaker.name) +
        '"></canvas></span><span class="folio-nameplate">' +
        esc(C.shortName(speaker.name)) +
        '</span>';
      renderer?.portrait(mark.querySelector('canvas'), speaker.id);
    } else {
      mark.className = 'folio-sigil';
      mark.innerHTML = '<span>' + sigil() + '</span>';
    }
    top.prepend(mark);
  }
  /**
   * Redraws the open window in place: its scroll and the focused button stay where
   * they were (a sale in a long list no longer jumps back to the top).
   */
  function keepPlace(draw) {
    const m = $('#modal'),
      active = document.activeElement,
      name = b => b.dataset?.focusKey || b.textContent,
      focused = m.contains?.(active) && active.tagName === 'BUTTON' ? name(active) : null,
      top = m.scrollTop,
      bodyTop = $('#modal-body')?.scrollTop || 0;
    draw();
    const body = $('#modal-body');
    m.classList.add('settled');
    m.scrollTop = top;
    body.scrollTop = bodyTop;
    if (focused === null) return;
    const buttons = [...body.querySelectorAll('button')].filter(b => !b.disabled),
      place = /^(\w+:)(\d+)$/.exec(focused);
    (
      buttons.find(b => name(b) === focused) ||
      // The row is gone: the one that took its place is the last of its kind.
      (place && buttons.filter(b => name(b).startsWith(place[1])).pop())
    )?.focus({ preventScroll: true });
  }
  function openModal(kind, title, subtitle = '', wide = false) {
    frozenFrame = false;
    importRequest++;
    equipmentConnectorCleanup();
    ui = { kind, speaker: null };
    resetInput();
    // Review A-07: a window opening is heard (not its redraws: tabs have their own click).
    if ($('#modal-layer').hidden || $('#modal-layer').classList.contains('closing')) sound.play('ui');
    if ($('#modal-layer').hidden && !modalOpener) {
      const from = document.activeElement;
      modalOpener = from && from !== document.body && !$('#modal-layer').contains(from) ? from : null;
    }
    clearTimeout(closingTimer);
    $('#modal-layer').classList.remove('closing');
    $('#modal-layer').hidden = false;
    $('#hud').inert = true;
    const m = $('#modal');
    m.className = wide ? 'wide' : '';
    m.innerHTML =
      '<div class="modal-top"><div><span class="eyebrow">THE CLERIC</span><h2>' +
      esc(title) +
      '</h2>' +
      (subtitle ? '<p>' + esc(subtitle) + '</p>' : '') +
      '</div><button class="close" aria-label="Close">×</button></div><div id="modal-body"></div>';
    $('.close').onclick = closeModal;
    if (game) game.paused = true;
    sound.pause(true);
    m.focus();
    C.VestryView?.watchScroll?.(document); // review r1 #5: the "more below" cue follows the window
    return $('#modal-body');
  }
  function closeModal(persist = true) {
    // The fall and Corven's judgement end only by their own buttons.
    if (ui.kind === 'death' || ui.kind === 'fate') return;
    frozenFrame = false;
    flushSettings();
    importRequest++;
    if (ui.kind) sound.play('ui');
    equipmentConnectorCleanup();
    C.VestryView?.hideTooltip();
    ui = { kind: null, speaker: null };
    hideModalLayer();
    if (game) game.paused = !started;
    recordKey = null;
    resetInput();
    // Leaving a screen with its own music: back to the area, or to the title's.
    sound.scene?.(started ? null : 'title');
    sound.pause(!started);
    if (persist) save();
  }
  function button(parent, label, fn, options = {}) {
    const b = document.createElement('button');
    b.textContent = label;
    if (options.className) b.className = options.className;
    if (options.disabled) b.disabled = true;
    b.onclick = () => {
      sound.play('ui');
      fn();
    };
    parent.append(b);
    return b;
  }
  function textModal(title, text) {
    const b = openModal('text', title);
    folio();
    b.innerHTML =
      '<div class="dialogue-text">' +
      esc(C.say?.(text) ?? text).replace(/\n/g, '<br>') +
      '</div><div class="actions"></div>';
    button(b.querySelector('.actions'), 'Continue', closeModal, { className: 'primary' });
  }
  /** A choice offered by the game (G.offerChoice); the outcome follows in the same window. */
  function choiceModal(d) {
    const b = openModal('text', d.title);
    folio();
    $('#modal').classList.add('choice-window');
    // A choice may name its own music (the bell-rope's ritual).
    if (d.music) sound.scene?.(d.music);
    b.innerHTML =
      '<div class="dialogue-text">' +
      esc(d.text).replace(/\n/g, '<br>') +
      '</div><div class="choice-options"></div>';
    for (const o of d.options) {
      const bt = button(
        b.querySelector('.choice-options'),
        '',
        () => {
          const out = game.choose(o.id);
          if (typeof out === 'string') textModal(d.title, out);
          // A choice may lead to another (the bell-rope's penance); its window is already open.
          else if (!game.pendingChoice) closeModal();
        },
        { disabled: o.disabled, className: 'technique-choice choice-option' }
      );
      bt.innerHTML =
        '<span>' +
        esc(o.label) +
        '</span>' +
        (o.detail ? '<small>' + esc(o.detail) + '</small>' : '');
    }
  }
  function start(load = false, imported, choice) {
    const result = imported ?? (load ? readSave() : trial());
    if (!result) {
      if (!C.lastStartError) C.lastStartError = new Error('The new journey could not be prepared.');
      updateContinue(null);
      return false;
    }
    const primary = imported || !load ? expectedPrimary : result.primary;
    if (inspect(primary).kind === 'unsupported' && !window.confirm(
      'A newer build saved this journey. Replace it and keep the original in Settings for export?'
    )) {
      if (!started) $('#title-screen').hidden = false;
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
      renderer = new C.Renderer($('#world'), game);
      refresh();
      // Sound is optional: a failure while preparing audio must not refuse the road.
      try {
        sound.init();
        sound.apply(game.settings);
        sound.prepare?.(game);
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
      if (renderer !== old.renderer) renderer?.disposeTerrain?.();
      const stale = conflict;
      ({ game, renderer, items: C.ITEMS, pendingBackup, nextBackup, expectedPrimary, conflict } = old);
      if (stale && started) {
        conflict = true;
        reportSave(false);
      }
      if (started) {
        sound.apply(game.settings);
        sound.prepare?.(game);
        refresh();
      } else sound.apply(titleSettings());
      return false;
    }
    old.renderer?.disposeTerrain?.();
    game.onEvent = onEvent;
    game.audio = sound;
    started = true;
    $('#title-screen').hidden = true;
    $('#hud').hidden = false;
    $('#loading').hidden = true;
    closeModal(false);
    awaitArt();
    if (imported) reportSave(true);
    else save();
    if (result.recovered) toast('Journey recovered', 'The last working copy was loaded.');
    // After the prologue its handoff greets the player instead (prologue.js).
    if (!load && !choice?.prologue)
      toast(
        'Bellhollow needs you',
        'The village looks quiet. Explore, speak to the villagers, and visit Mara when you are ready.'
      );
    openJudgement();
    // Ask the browser to keep the journey when storage runs short; an app always does.
    try {
      window.navigator?.storage?.persist?.()?.catch?.(() => {});
    } catch {}
    return true;
  }
  /**
   * A journey opened before the painted sheets have arrived would show the renderer's
   * plain stand-in figures. A dark page with the chapel bell covers the world, and
   * holds it still, until they are here (or have failed; at most half a minute).
   */
  function awaitArt() {
    const art = window.ClericBoot?.background;
    if (!art?.complete || art.complete()) return;
    const owner = game,
      since = Date.now(),
      veil = document.createElement('div');
    veil.id = 'art-veil';
    veil.setAttribute('role', 'status');
    veil.innerHTML = sigil() + '<p>Lighting the lanterns…</p><i><b></b></i>';
    $('#game-root').append(veil);
    game.paused = true;
    const watch = setInterval(() => {
      veil.querySelector('b').style.width = art.progress() * 100 + '%';
      if (!art.complete() && Date.now() - since < 30000) return;
      clearInterval(watch);
      if (game === owner && started && !ui.kind) game.paused = false;
      frozenFrame = false;
      veil.classList.add('lifting');
      setTimeout(() => veil.remove(), 450);
    }, 60);
  }
  function rememberPrimary() {
    try { expectedPrimary = localStorage.getItem(C.SAVE_KEY); } catch { expectedPrimary = undefined; }
    conflict = false;
  }
  function newGame() {
    rememberPrimary();
    if (readSave() || inspect(expectedPrimary).kind === 'unsupported') {
      const b = openModal(
        'new',
        'Begin a new pilgrimage',
        'Your existing journey will be replaced when you begin.'
      );
      b.innerHTML =
        '<p class="dialogue-text">Another cleric takes the road to Bellhollow. A new pilgrimage creates new dungeon layouts. Continuing a saved journey keeps its explored halls, fallen enemies and opened chests.</p><div class="actions"></div>';
      button(b.querySelector('.actions'), 'Keep my journey', closeModal);
      button(b.querySelector('.actions'), 'Begin a new journey', beginNew, {
        className: 'primary'
      });
    } else beginNew();
  }
  /** v0.23: name the pilgrim, choose a background and a look, then begin. */
  function beginNew() {
    closeModal();
    if (!C.VestryView?.creation) return start(false);
    $('#title-screen').hidden = true;
    if (!started) {
      sound.scene?.('title');
      kickTitleTrack();
    }
    C.VestryView.creation({
      button,
      sound,
      done(choice, after) {
        // v0.35: the prologue cards play first on a new pilgrimage, then hand over
        // to the existing first quest (Mara in the square).
        if (!C.Prologue || !C.prologueWanted('new')) return start(false, undefined, choice);
        C.Prologue.play({
          pilgrim: choice,
          sound,
          onDone(result) {
            // Review r1 #3 (F26 on the shipped path): creation stays mounted, hidden,
            // while the prologue plays; a failed start brings it back with the
            // player's choices and the retry note instead of dropping to the title.
            if (start(false, undefined, { ...choice, prologue: true })) {
              after?.ok?.();
              game.prologueHandoff?.(result);
            } else if (after?.fail) after.fail();
            else $('#title-screen').hidden = false;
          }
        });
        return 'pending';
      },
      cancel() {
        $('#title-screen').hidden = false;
      }
    });
  }
  let guideShown = '';
  function refresh() {
    if (!game) return;
    const p = game.player,
      f = game.flags;
    $('#area-name').textContent = game.map.name;
    const region = game.map.landmarks
      ?.filter(o => Math.hypot(o.x - p.x, o.y - p.y) < 16)
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
    $('#region-label').textContent =
      region?.name ||
      (game.safe() ? 'Bellhollow' : game.area === 'village' ? 'Village outskirts' : game.map.name);
    let chapter = f.saintDefeated
      ? 'DAWN RETURNS'
      : f.finalOpen
        ? 'ACT IV · THE LAST TOLL'
        : f.archiveOpen
          ? 'ACT III · THE PRIOR’S LIES'
          : f.confession
            ? 'ACT II · THE FOREST AND THE MILL'
            : 'ACT I · THE SILENT CHAPEL';
    $('#chapter').textContent = game.storyChapter?.() || chapter;
    let q = C.activeQuest(f);
    if (/^mill/.test(game.area) && !f.millDone && f.millOpen) q = C.QUESTS[5];
    if (/^forest/.test(game.area) && !f.forestDone && f.forestOpen) q = C.QUESTS[4];
    if (game.area === 'inn')
      q = {
        title: 'The Wayfarer’s Rest',
        hint: () => 'Speak to Ivo, rest by the hearth, or return to the village.'
      };
    if (game.area === 'quarry')
      q = {
        title: 'The stonebound keeper',
        hint: () =>
          f.quarryWardenDefeated
            ? 'Recover the survey folio and take it to Elian.'
            : 'Break the burial seals and free the keeper.'
      };
    if (game.area === 'marshvault')
      q = {
        title: 'The lost survey maps',
        hint: () =>
          f.surveyMarsh
            ? 'Return the recovered folio to Elian.'
            : 'Find the survey folio in the sunken archive.'
      };
    if (game.areaQuest) {
      const local = game.areaQuest();
      if (local)
        q = {
          title: local.title,
          hint: () => (typeof local.hint === 'function' ? local.hint(f) : local.hint)
        };
    }
    const peacefulEnding =
      f.ending &&
      game.area === 'village' &&
      !game.flags.trackedAdventure &&
      (f.ab_started || !f.saintDefeated);
    $('#quest-name').textContent = peacefulEnding
      ? game.storyEnding?.()?.title || 'Bellhollow is free'
      : q.title;
    $('#quest-hint').textContent = peacefulEnding
      ? 'Explore what remains. Your choices have become the village’s future.'
      : q.hint(f);
    teachRing($('#quest-hint').textContent);
    $('#hp-fill').style.height = (100 * p.hp) / game.maxHP() + '%';
    $('#hp-number').textContent = Math.ceil(p.hp);
    $('#hp-max').textContent = Math.ceil(p.hp) + ' / ' + game.maxHP();
    $('#faith-fill').style.height = (100 * p.faith) / game.maxFaith() + '%';
    $('#faith-number').textContent = Math.floor(p.faith);
    $('#faith-max').textContent = Math.floor(p.faith) + ' / ' + game.maxFaith();
    C.VestryView?.updateHud(game);
    for (const count of document.querySelectorAll('.phial-count')) {
      const level = Number(count.textContent) / C.PHIAL_TUNING.cap;
      count.parentElement.style.setProperty('--phial-level', level);
    }
    const d = C.DOMAINS[p.domain];
    $('#loadout-name').textContent =
      d.god.toUpperCase() +
      (p.secondary ? ' + ' + C.DOMAINS[p.secondary].god.toUpperCase() : '') +
      ' · ' +
      C.CALLINGS[p.calling].name.toUpperCase();
    $('#skill1-icon').dataset.domain = p.domain;
    $('#skill2-icon').dataset.domain = p.secondary || 'consecrate';
    $('#skill1-name').textContent = game.skillName?.(1) || d.skill1;
    $('#skill2-name').textContent = game.skillName?.(2) || d.skill2;
    if ($('#journey-level')) {
      $('#journey-level').textContent = 'LEVEL ' + p.level;
      $('#journey-gold').textContent = p.gold + ' GOLD';
      $('#journey-xp').style.width = Math.min(100, (p.xp / (p.level * 65)) * 100) + '%';
      $('#journey-progress').title = p.xp + ' / ' + p.level * 65 + ' experience';
    }
    for (const [id, key, total] of [
      ['heal', 'healCD', p.mendStyle === 'quick' ? 3 : 4],
      ['skill1', 'skill1CD', 4.2],
      ['skill2', 'skill2CD', p.secondary ? 5.5 : 9]
    ])
      for (const s of ['#cd-', '#tcd-'])
        $(s + id).style.height = Math.min(100, (100 * p[key]) / total) + '%';
    for (const button of document.querySelectorAll('[data-melee]')) {
      const kind = button.dataset.melee,
        a = game.meleeState(kind),
        key = game.settings.keys[kind];
      button.querySelector('kbd').textContent =
        key.toUpperCase() + (kind === 'fast' ? ' / LMB' : '');
      button.title =
        a.name +
        ' (' +
        key.toUpperCase() +
        ') · ' +
        a.text +
        (kind === 'fast' ? '' : ' Cooldown: ' + a.cooldown + 's.');
      button.setAttribute('aria-label', button.title);
      button.disabled = game.paused || p.hp <= 0 || a.remaining > 0.01 || !!p.healCast || p.guard;
      button.classList.toggle('striking', p.attack > 0 && p.meleeKind === kind);
      button.querySelector('i').style.height =
        Math.min(100, (100 * a.remaining) / a.cooldown) + '%';
      button.querySelector('.melee-time').textContent =
        a.remaining > 0.15 ? a.remaining.toFixed(1) : '';
      if (kind === 'fast') continue;
      const thumb = $('[data-touch="' + kind + '"]');
      thumb.classList.toggle('striking', p.attack > 0 && p.meleeKind === kind);
      // Its own rest, not the half second every blow takes.
      const rest = p.meleeCooldowns?.[kind] || 0;
      $('#tcd-' + kind).style.height = Math.min(100, (100 * rest) / a.cooldown) + '%';
      thumb.querySelector('.tcd-time').textContent = rest > 0.95 ? Math.ceil(rest) : '';
    }
    for (const id of ['heal', 'skill1', 'skill2'])
      document.querySelector('[data-action="' + id + '"] kbd').textContent =
        game.settings.keys[id].toUpperCase();
    for (const button of document.querySelectorAll('[data-action="guard"], [data-touch="guard"]'))
      button.setAttribute('aria-pressed', String(!!p.guard));
    const key = id => C.keyLabel(game.settings, id);
    for (const [id, label] of [['journal', 'Journal'], ['inventory', 'Character'], ['skills', 'Skills'], ['map', 'Map & routes']]) {
      const nav = $('[data-action="' + id + '"]');
      nav.querySelector('kbd').textContent = key(id);
      nav.title = label + ' (' + key(id) + ')';
    }
    const touch = document.body.classList.contains('touch');
    $('#interact-hint kbd').textContent = touch ? 'Use' : key('interact');
    $('[data-touch="interact"]').textContent = 'Use';
    for (const id of ['skill1', 'skill2']) {
      const prayer = $('[data-touch="' + id + '"]');
      prayer.dataset.domain = $('#' + id + '-icon').dataset.domain;
      prayer.title = $('#' + id + '-name').textContent;
      prayer.setAttribute('aria-label', prayer.title);
    }
    $('.controls-hint').textContent = 'Click or ' + ['up', 'left', 'down', 'right'].map(key).join('') +
      ' move · Hold ' + key('fast') + ' or LMB to strike · Space / RMB guard · ' + key('interact') + ' interact';
    const progress = game.progressionState?.(),
      growthButton = $('#growth-ready');
    if (growthButton) {
      const available = progress?.available || 0;
      growthButton.hidden = !available && !p.points;
      growthButton.textContent = available
        ? 'Choose a mastery · ' + available + ' ready'
        : 'Develop your character · ' + C.count(p.points, 'point');
    }
    const arena = game.setpiece,
      boss = arena?.sealed && arena.enemy.hp > 0 ? arena.enemy : game.enemies.find(
        e => e.boss && e.active && e.hp > 0 && Math.hypot(e.x - p.x, e.y - p.y) < 12
      );
    const bossbar = $('#bossbar');
    bossbar.hidden = !boss;
    // Review r1 #9: phones give a boss fight the top of the screen (vestry.css).
    document.body?.classList?.toggle('boss-fight', !!boss);
    const bossLine = boss && arena?.enemy === boss && arena.lineUntil > game.time;
    C.setpieceLine?.(bossbar, bossLine ? arena : null, game.time);
    if (boss) {
      $('#boss-name').textContent = C.bosses[boss.type].name;
      $('#boss-health').style.width = (100 * boss.hp) / boss.maxHP + '%';
      $('#boss-hint').textContent =
        boss.type === 'saint' && game.flags.st_plan
          ? game.storyFinalReady()
            ? 'The binding is broken. Defeat the will inside the bell.'
            : game.flags.st_plan === 'release'
              ? 'Protect the three release stations. Mend restores their wards.'
              : game.flags.st_plan === 'command'
                ? 'Claim the numbered stations and defeat their resisting echoes.'
                : 'Break all covenant seals before the final blow.'
          : C.bosses[boss.type].phaseText;
      $('#boss-hint').hidden = !!bossLine;
    }
    // Review F13: a targeted add during a boss fight used to sit on the boss bar.
    // The boss bar (name, health, mechanic) keeps its place; the add's plate becomes
    // a compact row directly below it, centred on the same axis.
    const plate = $('#foe-plate');
    const stacked = !bossbar.hidden && !plate.hidden;
    plate.classList.toggle('under-boss', stacked);
    if (stacked && bossbar.offsetHeight) {
      plate.style.top = bossbar.offsetTop + bossbar.offsetHeight + 6 + 'px';
      plate.style.left = bossbar.offsetLeft + 'px';
    } else if (plate.style.top) {
      plate.style.top = '';
      plate.style.left = '';
    }
    const target = game.objective();
    // UI audit 12/2026: keep the G keycap that index.html gives this button.
    const guide = target
      ? 'Follow: ' +
        (target.boss
          ? C.bosses[target.type].name
          : target.type === 'npc'
            ? C.NPCS[target.npc].name
            : target.label || 'the marked foe')
      : 'Follow the trail';
    const guideButton = $('#quest-guide'),
      guideHtml = esc(guide) + (document.body.classList.contains('touch') ? '' : ' <kbd>G</kbd>');
    if (guideButton.innerHTML !== guideHtml && guideShown !== guideHtml) guideButton.innerHTML = guideShown = guideHtml;
    $('#village-directory').hidden = game.area !== 'village';
    if (renderer && $('#mini-map')) {
      renderer.drawMap($('#mini-map'));
      $('#mini-map').setAttribute(
        'aria-label',
        'Area map with a gold route to the current objective'
      );
    }
    const near = game.nearest();
    $('#interact-hint').hidden = !near || game.paused;
    if (near)
      $('#interact-hint span').textContent =
        near.type === 'npc'
          ? 'Speak to ' + C.NPCS[near.npc].name
          : near.type === 'gift' && game.giftHint
            ? game.giftHint(near)
            : near.label;
    // UI audit 12/2026: the boss bar, foe plate and notices must not cover each other.
    C.VestryView?.settleHud?.();
  }
  function talk(id, reply) {
    const judgment = id === 'corven-fate';
    const data = judgment
      ? {
          npc: C.NPCS.corven,
          topicTitle: 'The prior’s judgment',
          text: 'Corven kneels beside the shattered lectern. “Three winters I kept them breathing,” he says. “Remember that when the fourth one comes.” The imprisoned voices no longer answer him. He waits for your judgment.',
          options: [
            ['Take him back to stand before the village.', 'captured', 'Answer to the village'],
            ['End his life here.', 'killed', 'Pass judgment']
          ].map(([label, val, topic]) => ({
            label,
            topic,
            group: 'task',
            action: () => {
              game.flag('corvenFate', val);
              game.addNote(
                'Corven’s fate',
                val === 'captured'
                  ? 'Corven will answer to the people he bound.'
                  : 'Corven died beneath the monastery. His altered covenant remains as evidence.'
              );
              ui.kind = '';
              closeModal();
            }
          }))
        }
      : C.dialogue(game, id, reply);
    if (!data) return;
    const { npc, text, options: opts } = data,
      b = openModal(judgment ? 'fate' : 'dialog', 'Voices of Bellhollow', '', true),
      modal = $('#modal');
    ui.speaker = id;
    if (judgment) $('.close').hidden = true;
    // The village hearing has its own music, held while the meeting table is open.
    if (id === 'st_council' && game.hearingCases?.().length) sound.scene?.('hearing');
    modal.classList.add('conversation-screen');
    folio(false);
    modal.querySelector('.modal-top .eyebrow').textContent = judgment
      ? 'THE ALTERED COVENANT'
      : 'A CONVERSATION';
    const portraitId = judgment ? 'corven' : id,
      hasPortrait =
        !!npc.art || ['mara', 'hester', 'tomas', 'rowan', 'nella', 'corven'].includes(portraitId);
    const portrait = hasPortrait
      ? '<canvas class="conversation-portrait" role="img" aria-label="Portrait of ' +
        esc(npc.name) +
        '"></canvas>'
      : '<div class="conversation-monogram" aria-hidden="true">' +
        sigil(
          npc.name
            .split(' ')
            .filter(w => /^[A-Z]/.test(w) && w !== 'The')
            .map(w => w[0])
            .slice(-2)
            .join('')
        ) +
        '</div>';
    b.innerHTML =
      '<div class="conversation-folio"><aside class="conversation-speaker"><div class="conversation-portrait-frame">' +
      portrait +
      '</div><span class="conversation-identity-rule" aria-hidden="true">✧</span><h3 id="conversation-name">' +
      esc(npc.name) +
      '</h3><p class="conversation-role">' +
      esc(npc.role) +
      '</p><span class="conversation-place">' +
      esc(game.map.name) +
      '</span></aside><div class="conversation-page"><section class="conversation-passage" tabindex="-1" aria-labelledby="conversation-topic"><span class="eyebrow">' +
      (judgment ? 'THE BELLBINDER IS SAFE IN YOUR PACK' : 'THEIR WORDS') +
      '</span><h3 id="conversation-topic">' +
      esc(
        data.topicTitle ||
          (judgment
            ? 'The prior’s judgment'
            : reply !== undefined && lastAsked
              ? lastAsked
              : 'A word with ' + C.shortName(npc.name))
      ) +
      '</h3><div class="dialogue-text">' +
      String(text ?? '')
        .split(/\n\s*\n|\n/)
        .map(p => '<p>' + esc(C.say?.(p) ?? p) + '</p>')
        .join('') +
      '</div></section><div class="conversation-choices"></div></div></div><footer class="conversation-footer"><span>Words open roads. Promises carry weight.</span><div class="conversation-farewell"></div></footer>';
    if (hasPortrait) renderer?.portrait(b.querySelector('canvas'), portraitId);
    const groups = [
      ['task', 'Your response', 'Choose your words'],
      ['conversation', 'Ask about', 'People, memories & beliefs']
    ];
    for (const [group, title, subtitle] of groups) {
      const choices = opts.filter(
        o => (o.group === 'conversation' ? 'conversation' : 'task') === group
      );
      if (!choices.length) continue;
      const section = document.createElement('section');
      section.className =
        'conversation-choice-group ' +
        (group === 'conversation' ? 'conversation-subjects' : 'conversation-responses');
      section.innerHTML =
        '<div class="conversation-section-heading"><h4>' +
        title +
        '</h4><span>' +
        subtitle +
        '</span></div><div class="dialogue-options"></div>';
      b.querySelector('.conversation-choices').append(section);
      const list = section.querySelector('.dialogue-options');
      for (const o of choices) {
        const bt = button(
          list,
          '',
          () => {
            // The reply's heading echoes what the player just asked.
            lastAsked = o.topic || o.label.replace(/[.?!]$/, '');
            const answer = o.action();
            if (ui.kind === 'dialog' && ui.speaker === id) talk(id, answer || undefined);
          },
          { className: 'conversation-option' + (o.heard ? ' heard' : ''), disabled: !!o.disabled }
        );
        bt.title = o.label;
        bt.setAttribute('aria-label', o.label + (o.heard ? ' — previously discussed' : ''));
        bt.innerHTML =
          '<span class="conversation-option-mark" aria-hidden="true">' +
          (group === 'conversation' ? '◇' : '›') +
          '</span><span class="conversation-option-copy">' +
          (o.topic ? '<strong>' + esc(o.topic) + '</strong>' : '') +
          '<span class="conversation-option-label">' +
          esc(o.label) +
          '</span>' +
          (o.hint ? '<small>' + esc(C.say?.(o.hint) ?? o.hint) + '</small>' : '') +
          '</span>' +
          (o.heard ? '<span class="conversation-heard">Discussed</span>' : '');
      }
    }
    if (judgment)
      b.querySelector('.conversation-footer>span').textContent = 'He will not rise until you have answered.';
    else
      button(b.querySelector('.conversation-farewell'), 'Leave conversation', closeModal, {
        className: 'conversation-leave'
      });
    modal.scrollTop = 0;
    b.scrollTop = 0;
    b.querySelector('.conversation-passage').focus({ preventScroll: true });
  }
  function callingTraining() {
    const b = openModal(
      'training',
      'Choose your calling',
      'Both paths keep the mace and the power to mend. You can change at a shrine.'
    );
    b.innerHTML = '<div class="choice-grid"></div>';
    for (const [id, c] of Object.entries(C.CALLINGS)) {
      const bt = button(
        b.querySelector('.choice-grid'),
        c.name,
        () => {
          game.player.calling = id;
          game.flag('trained');
          game.reward(
            'Your vigil begins',
            game.flags.cryptOpen === false
              ? 'Help Lysa first. Mara will open the crypt.'
              : 'The crypt is open. Follow the west burial road to the old cemetery.',
            25
          );
          closeModal();
        },
        { className: 'choice' }
      );
      bt.innerHTML = '<strong>' + c.name + '</strong><p>' + c.text + '</p><p>' + c.vow + '</p>';
    }
  }
  function shrine(rest = false) {
    const p = game.player,
      b = openModal(
        'shrine',
        'A place to renew your vows',
        'Vitality restored. Change divine powers and calling freely.'
      );
    game.player.hp = game.maxHP();
    game.player.faith = game.maxFaith();
    let selection = { domain: p.domain, secondary: p.secondary, calling: p.calling };
    function draw() {
      b.innerHTML =
        '<span class="eyebrow">YOUR PRINCIPAL DEVOTION</span><div class="choice-grid" id="domain-grid"></div><div class="divider"></div><span class="eyebrow">BORROWED POWER</span><div class="tabs" id="secondary-tabs"></div><div class="card" id="combo-preview"></div><div class="tabs" id="calling-tabs"></div><div class="note">' +
        esc(C.DOMAINS[selection.domain].mace) +
        '<br>' +
        esc(C.DOMAINS[selection.domain].heal) +
        '</div><div class="actions"></div>';
      for (const [id, d] of Object.entries(C.DOMAINS)) {
        let lock = !p.unlocked.includes(id);
        const bt = button(
          b.querySelector('#domain-grid'),
          d.god,
          () => {
            selection.domain = id;
            if (selection.secondary === id) selection.secondary = null;
            draw();
          },
          { className: 'choice' + (selection.domain === id ? ' active' : ''), disabled: lock }
        );
        bt.innerHTML =
          '<span class="symbol">' +
          d.symbol +
          '</span><strong>' +
          d.god +
          '</strong><p>' +
          d.name +
          ' · ' +
          (lock ? 'Find this god’s altar.' : esc(d.about)) +
          '</p>';
      }
      const tabs = b.querySelector('#secondary-tabs');
      button(
        tabs,
        'Deepen one faith',
        () => {
          selection.secondary = null;
          draw();
        },
        { className: selection.secondary ? '' : 'active' }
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
              className: selection.secondary === id ? 'active' : '',
              disabled: !game.flags.borrowed
            }
          );
      const co = selection.secondary
        ? C.COMBOS[[selection.domain, selection.secondary].sort().join('+')]
        : null;
      b.querySelector('#combo-preview').innerHTML =
        '<h3>' +
        esc(co ? co.name : 'An undivided devotion') +
        '</h3><p>' +
        esc(
          co
            ? co.text
            : 'Your principal power gains 20% more ability damage. Find the broken altar in the crypt to borrow another power.'
        ) +
        '</p>';
      for (const [id, c] of Object.entries(C.CALLINGS))
        button(
          b.querySelector('#calling-tabs'),
          c.name,
          () => {
            selection.calling = id;
            draw();
          },
          { className: selection.calling === id ? 'active' : '' }
        );
      button(
        b.querySelector('.actions'),
        'Renew these vows',
        () => {
          game.setLoadout(selection.domain, selection.secondary, selection.calling);
          game.sound('heal');
          closeModal();
        },
        { className: 'primary' }
      );
    }
    draw();
  }
  const slotNames = {
    weapon: 'Mace',
    offhand: 'Shield / focus',
    body: 'Vestments',
    head: 'Head',
    hands: 'Hands',
    legs: 'Legs',
    boots: 'Boots',
    amulet: 'Amulet',
    ring: 'First ring',
    ring2: 'Second ring'
  };
  const number = n =>
    Number.isInteger(n) ? String(n) : Number(n).toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
  function itemStats(it) {
    return [
      ['Damage', it.damage],
      ['Attack interval', it.speed, 's'],
      ['Reach', it.range],
      ['Armour', it.armor],
      ['Vitality', it.health],
      ['Devotion', it.faith],
      ['Stagger', it.stagger],
      ['Mend', it.mendBonus],
      ['Ritual power', it.spellPower],
      ['Devotion on hit', it.faithOnHit],
      ['Guard reduction', it.guardBonus ? it.guardBonus * 100 : 0, '%']
    ]
      .filter(([, v]) => v)
      .map(([name, v, unit]) => name + ' ' + number(v) + (unit || ''))
      .join(' · ');
  }
  function costText(cost) {
    return typeof cost === 'number'
      ? cost + ' gold'
      : (cost?.gold || 0) + ' gold' + (cost?.scrap ? ' + ' + C.count(cost.scrap, 'fragment') : '');
  }
  function inventory(filter = 'all', tab = 'equipment', selectedSlot = null, selectedItem = null) {
    const p = game.player,
      view = C.EquipmentView,
      vestry = C.VestryView,
      slotList = view?.slots || C.EQUIPMENT_SLOTS || Object.keys(p.equipment),
      names = view?.slotNames || slotNames;
    // v0.23: Development became the skill tree (Skills) and the record (Stats).
    if (tab === 'development') tab = 'skills';
    const background = C.BACKGROUNDS?.[p.background];
    const b = openModal(
      'inventory',
      game.pilgrimName?.() || 'The pilgrim',
      C.DOMAINS[p.domain].god +
        ' · ' +
        C.CALLINGS[p.calling].name +
        ' · Level ' +
        p.level +
        (game.flags.st_shrine_done
          ? ' · ' + (C.STORY_LESSONS?.[game.flags.st_shrine_domain]?.name || 'Lesson unavailable')
          : '') +
        (background ? ' · ' + background.name : ''),
      true
    );
    $('#modal').classList.add('character-screen', 'vestry-screen');
    let state = {
      filter,
      tab,
      slot: selectedSlot,
      item: selectedItem,
      salvage: false,
      marked: new Set(),
      ceiling: 'common'
    };
    const fmt = (n, key) =>
      number(key === 'guardBonus' ? n * 100 : n) +
      (key === 'guardBonus' ? '%' : key === 'speed' || key === 'stagger' ? ' s' : '');
    const compatible = (it, slot) =>
      view?.compatible(it, slot) ?? (slot === 'ring2' ? it.slot === 'ring' : it.slot === slot);
    const icon = it => view?.icon(it) || '<span aria-hidden="true">◇</span>';
    const ctx = { sound, button, esc, redraw: () => draw(), toast, number };
    function draw() {
      equipmentConnectorCleanup();
      equipmentConnectorCleanup = () => {};
      vestry?.hideTooltip();
      const previousGrid = b.querySelector('.satchel-grid'),
        scrollTop = previousGrid?.scrollTop || 0,
        active = document.activeElement,
        hadFocus = b.contains(active),
        focusItem = active?.dataset?.itemId,
        focusSlot = active?.dataset?.slot,
        focusKey = active?.dataset?.focusKey,
        focusText = hadFocus && active?.tagName === 'BUTTON' ? active.textContent : null;
      const restore = () => {
        const grid = b.querySelector('.satchel-grid');
        if (grid) grid.scrollTop = scrollTop;
        if (!hadFocus) return;
        const buttons = Array.from(b.querySelectorAll('button'));
        const target =
          buttons.find(bt =>
            focusItem
              ? bt.dataset.itemId === focusItem
              : focusSlot
                ? bt.dataset.slot === focusSlot
                : focusKey
                  ? bt.dataset.focusKey === focusKey
                  : focusText && bt.textContent === focusText
          ) || buttons.find(bt => state.slot && bt.dataset.slot === state.slot);
        if (target && !target.disabled) target.focus({ preventScroll: true });
      };
      const progression = game.progressionState?.(),
        available = progression?.available || 0;
      b.innerHTML =
        '<div class="character-navigation"><div class="character-tabs" role="tablist" aria-label="Character sections"></div><span class="character-currency">' +
        p.gold +
        ' gold <i>·</i> ' +
        (p.scrap || 0) +
        ' fragments <i>·</i> ' +
        (p.namingTapers || 0) +
        ((p.namingTapers || 0) === 1 ? ' naming taper' : ' naming tapers') +
        '</span></div><div id="character-page"></div>';
      for (const [id, label, key] of [
        ['equipment', 'Equipment', game.settings.keys.inventory],
        ['appearance', 'Appearance'],
        [
          'skills',
          'Skills' + (p.points || available ? ' · ' + (p.points + available) + ' ready' : ''),
          game.settings.keys.skills
        ],
        ['stats', 'Stats']
      ]) {
        const bt = button(
          b.querySelector('.character-tabs'),
          label,
          () => {
            state.tab = id;
            draw();
          },
          { className: state.tab === id ? 'active' : '' }
        );
        bt.dataset.tab = id;
        bt.setAttribute('role', 'tab');
        bt.setAttribute('aria-selected', state.tab === id);
        if (key) bt.title = label + ' (' + key.toUpperCase() + ')';
      }
      const page = b.querySelector('#character-page');
      page.dataset.tab = state.tab;
      if (state.tab === 'appearance' && vestry) {
        equipmentConnectorCleanup = vestry.appearance(page, game, ctx) || (() => {});
        restore();
        return;
      }
      if (state.tab === 'skills' && vestry) {
        equipmentConnectorCleanup = vestry.skills(page, game, ctx) || (() => {});
        restore();
        return;
      }
      if (state.tab === 'stats') {
        drawStats(page);
        restore();
        return;
      }
      drawEquipment(page);
      restore();
    }
    function drawStats(host) {
      vestry?.stats(host, game, ctx);
      C.drawBookOfHours?.(host, game);
      C.drawLedger?.(host, game);
      C.drawTolls?.(host, game);
    }
    /** A framed bag or slot cell: rarity frame, icon, forge badge. */
    function cell(it) {
      return (
        '<span class="satchel-icon">' +
        icon(it) +
        '</span>' +
        (it?.upgradeLevel ? '<span class="forge-badge">+' + it.upgradeLevel + '</span>' : '')
      );
    }
    function drawEquipment(host) {
      const cover = view?.coverage(p) || [],
        look = game.look?.() || {};
      host.innerHTML =
        '<div class="equipment-workspace"><section class="worn-panel" aria-label="Equipped items"><div class="equipment-section-heading"><h3>Worn & carried</h3><span>' + C.say('Select a body slot') + '</span></div><div class="paper-doll vestry-lit"><div class="vestry-pedestal" aria-hidden="true"></div><svg class="equipment-connectors" aria-hidden="true"></svg><div class="equipment-figure" data-look="' +
        esc(JSON.stringify(look)) +
        '">' +
        (view?.figure(p, state.slot, C.LookArt?.figureHref(look) || undefined) || '') +
        '</div><div class="anatomy-slots"></div></div><div class="coverage-summary" aria-label="Protection by body part"></div><p class="coverage-key"><span class="key-armored"></span>Armour <span class="key-cloth"></span>Cloth <span class="key-empty"></span>Empty slot</p><div class="character-stats"></div></section><section class="carried-panel"><div class="equipment-section-heading"><h3>Bag <small></small></h3><div class="bag-tools"></div></div><div class="satchel-filters" role="group" aria-label="Filter the bag"></div><div class="satchel-context"></div><div class="satchel-grid" aria-label="Your bag"></div><div class="salvage-bar" hidden></div><div class="item-inspector" aria-live="polite"></div></section></div>';
      // v0.24: the dye and weathering are painted onto the cloth of the atlas.
      C.LookArt?.dress(host);
      const slots = host.querySelector('.anatomy-slots');
      for (const slot of slotList) {
        const id = p.equipment[slot],
          it = view.displayItem(id),
          slotButton = button(
            slots,
            '',
            () => {
              state.slot = slot;
              state.filter = 'all';
              state.item = id || game.bagItems({ slot })[0] || null;
              draw();
            },
            {
              className:
                'anatomy-slot slot-' +
                slot +
                (it ? ' filled' : ' empty') +
                (state.slot === slot ? ' selected' : '')
            }
          );
        slotButton.dataset.slot = slot;
        slotButton.title =
          (names[slot] || slot) + ': ' + (it?.name || 'Empty') + ' · choose equipment';
        slotButton.setAttribute('aria-label', slotButton.title);
        slotButton.setAttribute('aria-pressed', state.slot === slot);
        slotButton.innerHTML =
          '<span class="anatomy-name">' +
          esc(names[slot] || slot) +
          '</span><span class="anatomy-icon' +
          (it ? ' item-frame rarity-' + (it.tier || 'common') : '') +
          '">' +
          icon(it || slot) +
          '</span>' +
          (it?.upgradeLevel ? '<span class="forge-badge">+' + it.upgradeLevel + '</span>' : '') +
          '<span class="anatomy-item ' +
          (it ? 'tier-' + it.tier : '') +
          '">' +
          esc(it?.name || 'Empty') +
          '</span>';
        if (it) vestry?.attachTooltip(slotButton, () => vestry.itemTooltip(game, id, slot));
      }
      equipmentConnectorCleanup = view?.connect(host.querySelector('.paper-doll')) || (() => {});
      const coverage = host.querySelector('.coverage-summary');
      for (const part of cover) {
        const e = document.createElement('div');
        e.className = 'coverage-part ' + part.kind + (state.slot === part.slot ? ' selected' : '');
        e.innerHTML =
          '<span>' +
          esc(part.name) +
          '</span><strong>' +
          esc(part.kind === 'empty' ? 'Empty' : part.armor ? part.armor + ' armour' : 'Cloth') +
          '</strong>';
        coverage.append(e);
      }
      host.querySelector('.character-stats').innerHTML = [
        ['Vitality', game.maxHP()],
        ['Devotion', game.maxFaith()],
        ['Mace damage', number(game.damage())],
        ['Total armour', game.armor()]
      ]
        .map(
          ([label, value]) => '<div><span>' + label + '</span><strong>' + value + '</strong></div>'
        )
        .join('');
      // The bag's toolbar: sort, salvage mode, show all.
      const tools = host.querySelector('.bag-tools'),
        sortMode = game.settings.bagSort || 'rarity';
      const sortButton = button(
        tools,
        'Sort: ' + (C.BAG_SORTS?.[sortMode] || 'Rarity'),
        () => {
          game.settings.bagSort = C.nextBagSort(sortMode);
          keepSetting('bagSort');
          draw();
        },
        { className: 'bag-sort' }
      );
      sortButton.dataset.focusKey = 'bag-sort';
      sortButton.title = 'Change how the bag is ordered';
      const salvageButton = button(
        tools,
        state.salvage ? 'Done salvaging' : 'Salvage…',
        () => {
          state.salvage = !state.salvage;
          state.marked.clear();
          draw();
        },
        { className: 'bag-salvage' + (state.salvage ? ' active' : '') }
      );
      salvageButton.dataset.focusKey = 'bag-salvage';
      salvageButton.setAttribute('aria-pressed', state.salvage);
      if (state.slot) {
        const all = button(tools, 'Show all', () => {
          sound.play('ui');
          state.slot = null;
          state.filter = 'all';
          state.item = null;
          draw();
        });
        all.className = 'show-all-items';
      }
      for (const [id, label] of Object.entries(C.BAG_FILTERS || { all: 'All' })) {
        const bt = button(
          host.querySelector('.satchel-filters'),
          label,
          () => {
            state.filter = id;
            state.slot = null;
            state.item = null;
            draw();
          },
          { className: state.filter === id && !state.slot ? 'active' : '' }
        );
        bt.setAttribute('aria-pressed', state.filter === id && !state.slot);
        if (id === 'better') bt.title = 'Pieces that would only improve on what you wear';
      }
      const ids = game.bagItems({ filter: state.filter, slot: state.slot, sort: sortMode });
      host.querySelector('.equipment-section-heading h3 small').textContent =
        ids.length + ' of ' + game.bagItems().length + ' pieces';
      if (!state.item || (!ids.includes(state.item) && !Object.values(p.equipment).includes(state.item)))
        state.item = ids[0] || (state.slot ? p.equipment[state.slot] : null) || null;
      // Switching filters or slots also unmarks anything no longer shown.
      for (const id of state.marked)
        if (!ids.includes(id) || !game.canSalvage(id)) state.marked.delete(id);
      host.querySelector('.satchel-context').textContent = state.salvage
        ? 'Only shown pieces can be marked. Changing filters clears hidden marks.'
        : state.slot
          ? (names[state.slot] || state.slot) +
            ' · ' +
            ids.length +
            ' piece' +
            (ids.length === 1 ? '' : 's') +
            ' that fit'
          : C.say?.('Hover or select a piece to compare it with what you wear.') ?? 'Select a piece to compare it with what you wear.';
      const grid = host.querySelector('.satchel-grid');
      grid.classList.toggle('salvaging', state.salvage);
      for (const id of ids) {
        const it = view.displayItem(id),
          locked = game.isLocked?.(id),
          marked = state.marked.has(id),
          better = game.isUpgrade?.(id),
          bt = button(
            grid,
            '',
            () => {
              if (state.salvage) {
                if (!game.canSalvage(id)) {
                  toast('Kept', locked ? 'This piece is locked.' : 'The forge will not take this piece.');
                  return;
                }
                marked ? state.marked.delete(id) : state.marked.add(id);
              } else state.item = id;
              draw();
            },
            {
              className:
                'satchel-item item-frame rarity-' +
                (it.tier || 'common') +
                (state.item === id && !state.salvage ? ' selected' : '') +
                (marked ? ' marked' : '') +
                (locked ? ' locked' : '')
            }
          );
        bt.dataset.itemId = id;
        bt.title = it.name + (locked ? ' · locked' : '') + (better ? ' · an improvement' : '');
        bt.setAttribute('aria-label', bt.title);
        bt.setAttribute('aria-pressed', state.salvage ? marked : state.item === id);
        bt.innerHTML =
          cell(it) +
          '<span class="satchel-item-name">' +
          esc(it.name) +
          '</span>' +
          (locked ? '<span class="lock-mark" aria-hidden="true">♦</span>' : '') +
          (better ? '<span class="better-mark" aria-hidden="true"></span>' : '') +
          (marked ? '<span class="salvage-mark" aria-hidden="true">✕</span>' : '');
        vestry?.attachTooltip(bt, () => vestry.itemTooltip(game, id, state.slot));
      }
      // Leave space for the inspector on short screens.
      const cells = window.innerHeight <= 760 ? ids.length : Math.max(24, Math.ceil(ids.length / 6) * 6);
      for (let i = ids.length; i < cells; i++) {
        const e = document.createElement('span');
        e.className = 'satchel-cell-empty';
        e.setAttribute('aria-hidden', 'true');
        grid.append(e);
      }
      if (!ids.length) {
        const empty = document.createElement('div');
        empty.className = 'satchel-empty';
        // UI audit 12/2026: an empty bag says so; a filter that hides pieces says that.
        const bagEmpty = !game.bagItems().length;
        empty.innerHTML =
          '<strong>' +
          (bagEmpty ? 'Your bag is empty' : 'No ' + esc(state.slot ? names[state.slot].toLowerCase() : 'matching pieces') + ' in the bag') +
          '</strong><p>Equipment comes from foes, caches, village tasks and Hester’s forge.</p>';
        grid.prepend(empty);
      }
      if (state.salvage) drawSalvageBar(host.querySelector('.salvage-bar'), ids);
      drawInspector(host.querySelector('.item-inspector'), state.item);
    }
    function drawSalvageBar(bar, visible) {
      bar.hidden = false;
      const marked = [...state.marked].filter(id => game.canSalvage(id)),
        gain = marked.reduce((n, id) => n + game.salvageYield(id), 0);
      bar.innerHTML = '<span>' + marked.length + ' marked · +' + gain + ' fragments</span>';
      const ceiling = button(
        bar,
        'Mark all ' + (C.RARITY_NAMES?.[state.ceiling] || state.ceiling).toLowerCase() + (state.ceiling === 'common' ? '' : ' and below'),
        () => {
          for (const id of game.salvageCandidates(state.ceiling, visible)) state.marked.add(id);
          draw();
        }
      );
      ceiling.dataset.focusKey = 'salvage-ceiling';
      const cycle = button(bar, '▾', () => {
        const order = ['common', 'uncommon', 'rare'];
        state.ceiling = order[(order.indexOf(state.ceiling) + 1) % order.length];
        draw();
      });
      cycle.title = 'Change the rarity to mark';
      cycle.setAttribute('aria-label', cycle.title);
      cycle.dataset.focusKey = 'salvage-cycle';
      button(
        bar,
        'Salvage ' + marked.length,
        () => {
          confirmDisposal('Salvage', marked, () => {
            const r = game.salvageMany(marked);
            state.marked.clear();
            if (r.count) sound.play('loot');
            draw();
          });
        },
        { className: 'primary', disabled: !marked.length }
      ).dataset.focusKey = 'salvage-go';
    }
    function drawInspector(host, id) {
      const it = view.displayItem(id);
      if (!it) {
        host.innerHTML =
          '<div class="item-empty"><span class="eyebrow">' +
          esc(state.slot ? names[state.slot] : 'YOUR EQUIPMENT') +
          '</span><h3>' +
          esc(state.slot ? 'This slot is empty' : 'Choose an item') +
          '</h3><p>' + C.say('Select a body slot') + ' to see equipment that fits it. Cloth offers only the armour shown in its statistics.</p></div>';
        return;
      }
      let slot =
        state.slot && compatible(it, state.slot)
          ? state.slot
          : it.slot === 'ring' || it.slot === 'ring2'
            ? !p.equipment.ring
              ? 'ring'
              : !p.equipment.ring2
                ? 'ring2'
                : 'ring'
            : it.slot;
      const wornSlot = slotList.find(s => p.equipment[s] === id),
        comparison = game.compareItem?.(id, slot),
        isTarget = p.equipment[slot] === id;
      host.innerHTML =
        '<div class="inspector-heading"><div class="inspector-icon item-frame rarity-' +
        (it.tier || 'common') +
        '">' +
        icon(it) +
        '</div><div><span class="eyebrow">' +
        esc(it.tier + ' · ' + (names[it.slot] || it.slot)) +
        (it.itemLevel ? ' · item level ' + it.itemLevel : '') +
        '</span><h3 class="tier-' +
        it.tier +
        '">' +
        esc(it.name) +
        '</h3></div></div><p class="inspector-description">' +
        esc(C.readableStats(it.desc)) +
        '</p><div class="ring-targets"></div><div class="inspector-comparison"></div><div class="inspector-actions"></div>';
      if (it.slot === 'ring' || it.slot === 'ring2') {
        const target = host.querySelector('.ring-targets');
        for (const s of ['ring', 'ring2']) {
          const bt = button(
            target,
            names[s],
            () => {
              state.slot = s;
              draw();
            },
            { className: s === slot ? 'active' : '' }
          );
          bt.setAttribute('aria-pressed', s === slot);
        }
      }
      const stats = host.querySelector('.inspector-comparison');
      if (comparison) {
        stats.innerHTML =
          '<div class="comparison-heading"><span>' +
          esc(isTarget ? 'Equipped in ' + names[slot] : 'Compared with ' + comparison.currentName) +
          '</span>' +
          (isTarget ? '' : '<span>Change</span>') +
          '</div>' +
          comparison.rows
            .map(row => {
              const d = row.delta,
                better = row.lowerBetter ? d < 0 : d > 0;
              return (
                '<div class="comparison-stat"><span>' +
                esc(row.label) +
                '</span><strong>' +
                fmt(row.value, row.key) +
                '</strong><span class="' +
                (isTarget || !d ? 'unchanged' : better ? 'better' : 'worse') +
                '">' +
                esc(isTarget ? '' : d ? (d > 0 ? '+' : '') + fmt(d, row.key) : '–') +
                '</span></div>'
              );
            })
            .join('');
      } else stats.innerHTML = '<p>' + esc(itemStats(it)) + '</p>';
      const actions = host.querySelector('.inspector-actions');
      C.IdentifyView?.inspector(host, actions, game, id, ctx);
      if (game.canTrade?.(id) || game.isLocked?.(id)) {
        const locked = game.isLocked(id),
          lock = button(actions, locked ? '♦ Unlock' : '♦ Lock', () => {
            game.toggleLock(id);
            draw();
          });
        lock.dataset.focusKey = 'lock-' + id;
        lock.title = locked
          ? 'Allow sale and salvage again'
          : 'Protect this piece from sale and salvage';
      }
      if (!isTarget)
        button(
          actions,
          'Equip ' +
            (slot === 'ring2'
              ? 'second ring'
              : slot === 'ring'
                ? 'first ring'
                : names[slot].toLowerCase()),
          () => {
            if (game.equip(id, slot)) {
              state.slot = slot;
              draw();
            }
          },
          { className: 'primary' }
        );
      else if (slot !== 'weapon')
        button(actions, 'Remove to satchel', () => {
          if (game.unequip?.(slot)) draw();
        });
      else {
        const fixed = document.createElement('span');
        fixed.className = 'equipped-notice';
        fixed.textContent = 'Equipped · your mace stays with you';
        actions.append(fixed);
      }
      if (wornSlot && !isTarget) {
        const note = document.createElement('small');
        note.textContent =
          'Currently worn: ' + names[wornSlot] + '. Moving it leaves that slot empty.';
        actions.append(note);
      }
    }
    draw();
  }
  /** Runs `go` at once for one plain piece; anything better is asked about first. */
  function confirmDisposal(action, ids, go) {
    const pieces = ids.map(id => C.EquipmentView.displayItem(id));
    if (pieces.length === 1 && pieces[0].tier === 'common' && !pieces[0].upgradeLevel) return go();
    ask(action + ' permanently?\n\n' +
      pieces.map(it => it.name + ' · ' + it.tier + ' · level ' + it.itemLevel).join('\n'), action, go);
  }
  /** One line on a forge card: what changes against the piece worn in that slot. */
  function shopCompare(id) {
    const cmp = game.compareItem?.(id),
      rows = (cmp?.rows || []).filter(r => r.delta);
    if (!cmp || Object.values(game.player.equipment).includes(id)) return '';
    const amount = r =>
      (r.delta > 0 ? '+' : '−') +
      (r.key === 'guardBonus'
        ? Math.round(Math.abs(r.delta) * 100) + '%'
        : Math.round(Math.abs(r.delta) * 100) / 100 + (r.key === 'speed' ? ' s' : ''));
    const parts = rows.map(r => {
      const better = r.lowerBetter ? r.delta < 0 : r.delta > 0;
      return '<span class="' + (better ? 'better' : 'worse') + '">' + esc(r.label) + ' ' + amount(r) + '</span>';
    });
    return '<p class="shop-compare">' + (cmp.currentId ? 'Against your ' + esc(cmp.currentName) : 'Slot empty') +
      (parts.length ? ': ' + parts.join(' · ') : ': no change') + '</p>';
  }
  function shop(tab = 'buy') {
    const b = openModal(
      'shop',
      'Hester’s forge',
      game.player.gold + ' gold · ' + C.count(game.player.scrap || 0, 'fragment'),
      true
    );
    folio(C.NPCS.hester ? { id: 'hester', name: C.NPCS.hester.name } : null);
    b.className = 'shop-' + tab;
    b.innerHTML =
      '<div class="tabs"></div><p class="note shop-note"></p><div class="equipment-grid"></div>';
    for (const [id, name] of [
      ['buy', 'Buy equipment'],
      ['sell', 'Sell & salvage'],
      ['forge', 'Improve equipment']
    ])
      button(b.querySelector('.tabs'), name, () => shop(id), {
        className: tab === id ? 'active' : ''
      });
    b.querySelector('.shop-note').textContent =
      tab === 'buy'
        ? 'Hester’s stock changes as your pilgrimage advances.'
        : tab === 'sell'
          ? 'Worn, locked and named quest pieces stay with you. Salvage finds to recover forge fragments.'
          : 'Improve a found item up to its limit, or replace its enchantment. Costs are shown before each action.';
    const ids =
      tab === 'buy'
        ? game.shopStock?.() || Object.keys(C.ITEMS).filter(id => C.ITEMS[id].price)
        : game.inventory.filter(id =>
            tab === 'sell'
              ? game.canTrade?.(id)
              : id.startsWith('gear_') && !C.ITEMS[id]?.shopReserved
          );
    const selected = new Set();
    let sale;
    if (tab === 'sell' && ids.some(id => C.IDENTIFY?.unread(C.ITEMS[id]))) {
      const note = b.querySelector('.shop-note');
      note.textContent += ' Unread pieces sell at base value. Select them for Mara to read before sale. The fee is paid up front.';
      sale = button(note, 'Read & sell selected', () => {
        confirmDisposal('Read & sell', [...selected], () => {
          if (game.readAndSell(selected)) keepPlace(() => shop(tab));
        });
      }, { disabled: true });
    }
    for (const id of ids) {
      const it = C.EquipmentView.displayItem(id);
      if (!it) continue;
      const card = document.createElement('article');
      const tier = it.tier || 'common';
      card.className = 'item-card shop-item item-frame rarity-' + tier;
      card.innerHTML =
        '<div class="shop-item-icon item-frame rarity-' + tier + '">' +
        (C.EquipmentView?.icon(it) || '') +
        '</div><div class="shop-item-details"><h3 class="tier-' +
        tier +
        '">' +
        esc(it.name) +
        '</h3><p>' +
        esc(C.readableStats(it.desc)) +
        '</p><p class="item-stats">' +
        esc(itemStats(it)) +
        '</p>' +
        (tab === 'buy' ? shopCompare(id) : '') +
        '</div><div class="actions"></div>';
      // UI audit 12/2026: the forge compares with worn gear like the bag does.
      if (tab === 'buy') C.VestryView?.attachTooltip?.(card, () => C.VestryView.itemTooltip(game, id));
      const actions = card.querySelector('.actions');
      if (tab === 'buy') {
        const price = game.buyItem ? C.stockPrice(it) : it.price;
        button(
          actions,
          price === null ? 'Unavailable' : 'Buy · ' + price + ' gold',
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
            className: 'primary'
          }
        );
      }
      if (tab === 'sell') {
        const quote = game.readSaleQuote?.([id]);
        if (quote) {
          const label = document.createElement('label'), check = document.createElement('input');
          check.type = 'checkbox';
          check.onchange = () => {
            if (check.checked) selected.add(id);
            else selected.delete(id);
            const total = game.readSaleQuote(selected);
            sale.disabled = !total?.available;
            sale.textContent = total
              ? 'Read & sell ' + selected.size + ' · fee ' + total.fee + ' · net +' + total.net + ' gold' +
                (total.available ? '' : !game.flags.maraIntro ? ' · Meet Mara first' : ' · Need fee up front')
              : 'Read & sell selected';
          };
          label.append(check, ' Read for ' + quote.fee + ' · sell for +' + quote.net + ' gold after fee');
          actions.append(label);
        }
        button(actions, (quote ? 'Sell unread · ' : 'Sell · ') + game.itemValue(id) + ' gold', () => {
          confirmDisposal('Sell', [id], () => {
            game.sellItem(id);
            keepPlace(() => shop(tab));
          });
        });
        button(actions, 'Salvage for fragments', () => {
          confirmDisposal('Salvage', [id], () => {
            game.salvageItem(id);
            keepPlace(() => shop(tab));
          });
        });
      }
      if (tab === 'forge') {
        if ((it.upgradeLevel || 0) < 3) {
          const cost = game.upgradeCost(id);
          const gain = document.createElement('small');
          gain.textContent = 'Next improvement · ' + (it.slot === 'weapon' ? '+2 damage' :
            ['ring', 'amulet'].includes(it.slot) ? '+3 vitality and devotion' : '+1 armor');
          card.querySelector('.shop-item-details').append(gain);
          button(
            actions,
            'Improve · ' + costText(cost),
            () => {
              game.upgradeItem(id);
              keepPlace(() => shop(tab));
            },
            {
              disabled:
                game.player.gold < (cost.gold || 0) || (game.player.scrap || 0) < (cost.scrap || 0),
              className: 'primary'
            }
          );
        }
        if (C.ITEMS[id].affixes?.length) {
          const cost = game.rerollCost(id);
          button(
            actions,
            'Reforge · ' + costText(cost),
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
      b.querySelector('.equipment-grid').append(card);
    }
    if (!ids.length)
      b.querySelector('.equipment-grid').innerHTML =
        '<p class="note">' +
        (tab === 'buy'
          ? 'Return after your next level for fresh stock.'
          : 'Bring equipment found on your expeditions. Worn and quest equipment cannot be sold.') +
        '</p>';
  }
  function prepare() {
    const b = openModal(
      'prepare',
      'Bellhollow stands together',
      'The bellbinder is ready. Choose one form of help for the final encounter.'
    );
    folio(C.NPCS.hester ? { id: 'hester', name: C.NPCS.hester.name } : null);
    b.innerHTML =
      '<p class="dialogue-text">Hester sets the finished device on her bench. No one asks whether you will come back. They ask what they can carry.</p><div class="choice-options"></div>';
    const list = b.querySelector('.choice-options');
    let options = [
      ['A stronger guard at the bell', 'ward', 'Begin the last battle with 45 protection.']
    ];
    if (game.flags.brotherSaved)
      options.push([
        'Hester and her brother hold the bell',
        'binder',
        'The final covenant seals are already weakened.'
      ]);
    if (game.flags.gravesRestored)
      options.push([
        'Call upon the remembered dead',
        'guardian',
        'A remembered guardian weakens the Hollow Saint.'
      ]);
    if (game.flags.flourResolved)
      options.push([
        'Take supplies from Nella’s storehouse',
        'supplies',
        'Begin the last battle with an extra reserve of devotion.'
      ]);
    for (const [label, val, desc] of options) {
      const bt = button(
        list,
        '',
        () => {
          if (game.prepareFinal(val)) closeModal();
        },
        { className: 'technique-choice choice-option' }
      );
      bt.innerHTML = '<span>' + esc(label) + '</span><small>' + esc(desc) + '</small>';
    }
  }
  function journal(tab = 'quests') {
    const b = openModal(
      'journal',
      'The pilgrim’s journal',
      'Clues persist. A found object can be shown after its task opens.',
      true
    );
    b.innerHTML = '<div class="tabs"></div><div id="journal-content"></div>';
    for (const [id, name] of [
      ['quests', 'Main story'],
      ['requests', 'Village requests'],
      ['clues', 'Clues & testimony'],
      ['expeditions', 'Expeditions'],
      ['people', 'People'],
      ['log', 'Journey']
    ])
      button(b.querySelector('.tabs'), name, () => journal(id), {
        className: tab === id ? 'active' : ''
      });
    const content = b.querySelector('#journal-content'),
      f = game.flags;
    if (tab === 'quests') {
      let unlocked = true;
      for (const step of C.QUESTS) {
        if (step.id === 'mill' && C.TWO_MARKS) continue;
        const q = step.id === 'forest' && C.TWO_MARKS ? C.TWO_MARKS : step,
          done = q.check(f);
        if (!unlocked && !done) continue;
        const e = document.createElement('div');
        e.className = 'quest-entry' + (done ? ' done' : '');
        e.innerHTML =
          '<strong>' +
          esc(q.title) +
          '</strong>' +
          (done
            ? '<p>Resolved.</p>'
            : (q.lines ? q.lines(f) : [q.hint(f)]).map(t => '<p>' + esc(t) + '</p>').join('')) +
          '<small>' +
          esc(q.person) +
          '</small>';
        content.append(e);
        if (!done) unlocked = false;
      }
      if (f.flourStarted)
        content.innerHTML +=
          '<div class="quest-entry ' +
          (f.flourResolved ? 'done' : '') +
          '"><strong>The missing flour</strong><p>' +
          esc(
            f.flourResolved
              ? 'The flour has been divided.'
              : f.flourFound
                ? 'Show the ledger to Nella.'
                : 'Ask Rowan about the tracks, or search the bakehouse cellar.'
          ) +
          '</p></div>';
      if (f.brotherQuest || f.brotherSaved)
        content.innerHTML +=
          '<div class="quest-entry ' +
          (f.brotherSaved ? 'done' : '') +
          '"><strong>Hester’s brother</strong><p>' +
          esc(
            f.brotherSaved ? 'He is safe at the forge.' : 'Search the Prison Galleries, the mill’s second floor.'
          ) +
          '</p></div>';
      if (f.namesFound)
        content.innerHTML +=
          '<div class="quest-entry ' +
          (f.gravesRestored ? 'done' : '') +
          '"><strong>The remembered dead</strong><p>' +
          esc(
            f.gravesRestored
              ? 'Three names returned to their graves.'
              : 'Visit the unmarked graves by the cemetery gate.'
          ) +
          '</p></div>';
    }
    if (tab === 'quests') {
      for (const [show, done, title, hint] of [
        [
          f.votiveQuest || f['votive-a'],
          f.votivesReturned,
          'Small lights in the dark',
          'Find all three votive candles in the ossuary, then return to Tomas.'
        ],
        [
          f.cisternQuest || f.drownedDefeated,
          f.waterRestored,
          'The drowned watch',
          'Defeat the bellkeeper beneath the mill, then speak to Nella.'
        ],
        [
          f.badgeQuest || f['badge-a'],
          f.badgesReturned,
          'A light left burning',
          'Recover two warden badges in the forest and show Rowan.'
        ],
        [
          f.surveyQuest || f.surveyQuarry || f.surveyMarsh,
          f.surveyReturned,
          'The lost survey maps',
          'Recover the folios in the quarry and sunken archive. Return both to Elian.'
        ],
        [
          f.quarryQuest || f.quarryWardenDefeated,
          f.quarryReported,
          'The stonebound keeper',
          'Free the quarry keeper, then speak to Petra or Garran.'
        ]
      ])
        if (show)
          content.innerHTML +=
            '<div class="quest-entry ' +
            (done ? 'done' : '') +
            '"><strong>' +
            title +
            '</strong><p>' +
            esc(done ? 'Resolved.' : hint) +
            '</p></div>';
    }
    if (tab === 'quests' && game.storyQuests) {
      const entries = game.storyQuests().filter(q => q.status !== 'locked');
      for (const q of entries.reverse()) {
        const e = document.createElement('article');
        e.className = 'quest-entry' + (q.status === 'complete' ? ' done' : '');
        e.innerHTML =
          '<strong>' +
          esc(q.title) +
          '</strong><p>' +
          esc(q.status === 'complete' ? 'Resolved.' : q.hint) +
          '</p>';
        if (q.status !== 'complete')
          button(e, 'Follow this story', () => {
            game.trackAdventure(q.id);
            closeModal();
            game.navigateObjective();
          });
        content.prepend(e);
      }
    }
    if (tab === 'requests') {
      const summary = game.adventureSummary?.(),
        quests = game.adventureQuests?.() || [];
      if (summary) {
        const head = document.createElement('div');
        head.className = 'village-benefits';
        head.innerHTML =
          '<h3>Bellhollow’s recovery</h3><p>' +
          esc(summary.completed + ' / ' + summary.total + ' requests resolved') +
          '</p>' +
          (summary.benefits || []).map(text => '<p>' + esc(text) + '</p>').join('');
        content.append(head);
      }
      const controls = document.createElement('div');
      controls.className = 'request-actions';
      button(controls, 'Follow the main story', () => {
        game.trackAdventure?.(null);
        closeModal();
      });
      content.append(controls);
      for (const q of quests) {
        const entry = document.createElement('article');
        entry.className = 'quest-entry' + (q.status === 'complete' ? ' done' : '');
        entry.innerHTML =
          '<span class="request-state">' +
          esc(
            {
              available: 'SPEAK TO THE VILLAGER',
              active: 'IN PROGRESS',
              ready: 'RETURN FOR YOUR REWARD',
              complete: 'RESOLVED',
              locked: 'NOT YET AVAILABLE'
            }[q.status] || q.status
          ) +
          '</span><h3>' +
          esc(q.title) +
          '</h3><p>' +
          esc(q.status === 'locked' ? q.prerequisiteHint || q.hint : q.hint) +
          '</p><small>' +
          esc(q.giver) +
          '</small><p class="request-reward">Reward: ' +
          esc(q.reward) +
          '</p><div class="request-actions"></div>';
        if (!['locked', 'complete'].includes(q.status))
          button(
            entry.querySelector('.request-actions'),
            q.status === 'available' ? 'Find ' + q.giver : 'Follow this request',
            () => {
              if (game.trackAdventure?.(q.id)) {
                closeModal();
                game.navigateObjective();
              }
            },
            { className: 'primary' }
          );
        content.append(entry);
      }
      if (!quests.length)
        content.innerHTML +=
          '<p class="note">Speak with the villagers to learn where help is needed.</p>';
    }
    if (tab === 'clues')
      for (const n of game.notes)
        content.innerHTML +=
          '<div class="card"><h3>' +
          esc(n.title) +
          '</h3><p>' +
          esc(n.text).replace(/\n/g, '</p><p>') +
          '</p></div>';
    if (tab === 'clues' && !game.notes.length)
      content.innerHTML =
        '<p class="note journal-empty">Nothing written yet. Letters, testimony and evidence are kept here as you find them.</p>';
    if (tab === 'expeditions') {
      for (const [group, ids] of Object.entries(C.CAMPAIGN?.groups || {})) {
        const discovered = ids.some(id => game.world[id]);
        content.innerHTML +=
          '<div class="card"><h3>' +
          esc(
            {
              crypt: 'The old cemetery',
              forest: 'The Rootbound Wood',
              mill: 'The Blood Mill',
              monastery: 'The Last Bell'
            }[group]
          ) +
          '</h3><p>' +
          ids.length +
          ' connected floors</p>' +
          ids
            .map(
              id =>
                '<div class="detail-row"><span>' +
                esc(game.world[id] ? C.MAPS[id].name : 'Unexplored floor') +
                '</span><span>' +
                esc(id === game.area ? 'Here' : game.world[id] ? 'Visited' : 'Unknown') +
                '</span></div>'
            )
            .join('') +
          '</div>';
      }
    }
    if (tab === 'people')
      for (const [id, n] of Object.entries(C.NPCS).filter(
        ([id]) =>
          (id !== 'corven' || f.archiveRead) &&
          (!id.startsWith('ab_') ||
            (id === 'ab_merchant'
              ? f.ab_road_done
              : id === 'ab_miner'
                ? f.ab_mine_done
                : id === 'ab_family'
                  ? game.world.ab_hospice
                  : id === 'ab_abbess'
                    ? game.world.ab_abbey
                    : id === 'ab_pilgrim'
                      ? game.world.ab_road
                      : false))
      ))
        content.innerHTML +=
          '<div class="card"><h3>' +
          esc(n.name) +
          '</h3><small>' +
          esc(n.role) +
          '</small><p>' +
          esc(n.intro) +
          '</p></div>';
    if (tab === 'log')
      content.innerHTML =
        game.log
          .slice()
          .reverse()
          .map(x => '<div class="quest-entry"><p>' + esc(x) + '</p></div>')
          .join('') || '<p>Your journey has only just begun.</p>';
  }
  function mapModal() {
    const b = openModal(
        'map',
        game.map.name,
        C.say?.('Tab moves focus · Esc closes the map') ?? 'Tab moves focus · Esc closes the map',
        true
      ),
      m = game.map;
    b.innerHTML =
      '<div class="map-layout"><div><div class="map-legend"></div><canvas class="map-canvas"></canvas><p class="note">Your map fills as you explore. Named roads and districts help you plan the journey.</p></div><div class="map-tools"><div class="floor-heading"></div><p class="note"></p><div class="landmark-routes"></div><div class="actions"></div><div class="expedition-return"></div></div></div>';
    const legend = b.querySelector('.map-legend');
    for (const [kind, label] of [
      ['player', 'You'], ['foe', 'Foes'], ['objective', 'Objective'], ['npc', 'People'],
      ['exit', 'Exits & shrines'], ['rest', 'Candles'], ['purse', 'Grave purse']
    ]) {
      const mark = document.createElement('span');
      mark.className = 'map-' + kind;
      mark.style.setProperty('--ink', C.MAP_INK[kind]);
      mark.textContent = label;
      legend.append(mark);
    }
    b.querySelector('.floor-heading').textContent = m.campaign
      ? 'FLOOR ' + m.floorNo + ' OF ' + m.floorCount + ' · DANGER ' + m.danger
      : m.procedural
        ? 'UNFAMILIAR HALLS · DANGER ' + m.danger
        : 'THE ROADS OF BELLHOLLOW';
    const areaHint = game.areaQuest?.()?.hint;
    b.querySelector('.map-tools .note').textContent =
      (typeof areaHint === 'function' ? areaHint() : areaHint) ||
      'Leave the village along the old roads. Sheltered candles mark places to recover.';
    if (m.procedural)
      b.querySelector('.map-layout > div > .note').textContent =
        'These halls belong to this pilgrimage. Return visits and saved journeys keep the same layout. ' +
        (C.say || String)('Click a stair or press ' + C.keyLabel(game.settings, 'interact') + ' beside it to travel.');
    renderer.drawMap(b.querySelector('canvas'));
    const places = b.querySelector('.landmark-routes');
    for (const place of m.landmarks || [])
      if (game.area === 'village' || game.seen.has(Math.floor(place.y) * m.w + Math.floor(place.x)))
        button(places, 'Walk to ' + place.name.replace(/^The /, 'the '), () => {
          closeModal();
          game.moveTo(place.x, place.y);
        });
    for (const exit of game.objects.filter(
      o => o.type === 'exit' && game.seen.has(Math.floor(o.y) * m.w + Math.floor(o.x))
    ))
      button(places, exit.label, () => {
        closeModal();
        game.approach(exit);
      });
    // v0.25: the Hallowmere joins the list of regions (C.EXTRA_REGIONS, hallowmere-world.js).
    const valleyRegions = [...(C.UNBURIED_REGIONS || []), ...(C.EXTRA_REGIONS || [])];
    if (
      C.UNBURIED_REGIONS &&
      (game.area === 'village' || valleyRegions.some(r => r.id === game.area))
    ) {
      const host = document.createElement('section');
      host.className = 'valley-routes';
      const title = document.createElement('strong');
      title.textContent = 'THE WIDER VALLEY';
      host.append(title);
      const hint = document.createElement('small');
      hint.textContent = 'Discovered regions and roads from your current position.';
      host.append(hint);
      for (const r of valleyRegions) {
        const road = game.objects.find(o => o.type === 'exit' && o.to === r.id),
          visited = !!game.world[r.id],
          here = game.area === r.id;
        if (!road && !visited && !here) continue;
        const row = document.createElement('div');
        row.className = 'valley-route';
        const text = document.createElement('span');
        text.textContent =
          r.name + (here ? ' · here' : visited ? ' · visited' : ' · adjoining road');
        row.append(text);
        if (road) {
          const locked = road.requires && !game.flags[road.requires];
          button(
            row,
            locked ? 'Locked' : 'Walk to road',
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
      b.querySelector('.actions'),
      'Follow the marked route',
      () => {
        closeModal();
        navigate();
      },
      { className: 'primary' }
    );
    if (game.area === 'village')
      button(b.querySelector('.actions'), 'Village directory', directory);
    if (game.area !== 'village' && game.returnToVillage) {
      const out = b.querySelector('.expedition-return'),
        homeKey = game.settings.keys.homeward,
        home = button(
          out,
          'Homeward prayer · Bell of Return',
          () => {
            closeModal();
            game.returnToVillage();
          }
        );
      if (homeKey) {
        const kbd = document.createElement('kbd');
        kbd.textContent = homeKey.toUpperCase();
        home.append(' ', kbd);
        home.title = 'Homeward prayer (' + homeKey.toUpperCase() + ')';
      }
      const note = document.createElement('small');
      note.textContent =
        'Wait for combat to subside and find a place clear of foes. Stand still as the bell rings.';
      out.append(note);
      if (game.canRestartExpedition?.())
        button(
          out,
          game.map.ubBiome
            ? 'New expedition · repopulate the roads'
            : 'New expedition · reshape this dungeon',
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
      'directory',
      'Bellhollow directory',
      'Choose a destination to walk there. Distant entrances lie along the country roads.'
    );
    b.innerHTML = '<div class="directory-list"></div>';
    const list = b.querySelector('.directory-list');
    for (const npc of game.npcs) {
      const n = C.NPCS[npc.npc],
        row = document.createElement('div');
      row.className = 'directory-row';
      row.innerHTML =
        '<div><strong>' + esc(n.name) + '</strong><small>' + esc(n.role) + '</small></div>';
      button(row, 'Walk there', () => {
        closeModal();
        game.townTravel(npc.id);
      });
      list.append(row);
    }
    for (const o of game.objects.filter(o => o.type === 'exit')) {
      const locked = o.requires && !game.flags[o.requires],
        row = document.createElement('div');
      row.className = 'directory-row';
      row.innerHTML =
        '<div><strong>' +
        esc(o.label) +
        '</strong><small>' +
        esc(locked ? o.locked : 'Open · ready to enter') +
        '</small></div>';
      button(
        row,
        locked ? 'Details' : 'Walk to entrance',
        () => {
          if (locked) {
            lockedGate(o, o.locked);
            return;
          }
          closeModal();
          game.townTravel(o.id);
        },
        { className: locked ? '' : 'primary' }
      );
      list.append(row);
    }
  }
  function lockedGate(o, message) {
    const b = openModal('locked', o.label || 'A locked path');
    folio();
    b.innerHTML = '<p class="dialogue-text">' + esc(message) + '</p><div class="actions"></div>';
    button(b.querySelector('.actions'), 'Return', closeModal);
    if (game.area === 'village')
      button(b.querySelector('.actions'), 'Find the right villager', directory, {
        className: 'primary'
      });
  }

  /**
   * Free to Try (unlock.js): what the full game holds, the price as the store reports
   * it, Buy, Restore Purchases and Not now. Opened by a door out of the free part, from
   * the title and from Settings. `d.name` is the place that was asked for, if any.
   */
  function unlockWindow(d = {}) {
    const U = C.Unlock;
    if (!U?.hasStore()) return;
    const b = openModal('unlock', U.owned() ? 'The road is open' : 'The road goes on',
      U.owned() ? 'The full pilgrimage is unlocked on this device.' : 'Bellhollow and its crypt are free to play. The rest is one purchase.');
    folio();
    $('#modal').classList.add('unlock-window');
    let busy = false, said = '';
    const draw = () => {
      const st = U.state();
      b.innerHTML =
        (st.owned
          ? '<p class="dialogue-text">Every road, every depth and every ending is yours. Thank you for walking with the bell.</p>'
          : '<p class="dialogue-text">' +
            (d.name ? '<em>' + esc(d.name.split(' · ')[0]) + '</em> lies beyond the part that is free to try. ' : '') +
            'The full pilgrimage holds:</p><ul class="unlock-list">' +
            C.TRIAL.includes.map(x => '<li>' + esc(x) + '</li>').join('') +
            '</ul><p class="unlock-terms">One purchase. No advertising, no subscription, nothing else to buy. Your journey so far is kept either way.</p>') +
        '<p class="unlock-status" role="status" aria-live="polite"></p><div class="actions"></div>';
      const status = b.querySelector('.unlock-status'), row = b.querySelector('.actions');
      status.textContent = said || (st.pending && !st.owned ? 'A purchase is waiting for approval. The road opens by itself once it is approved.' : '');
      status.hidden = !status.textContent;
      if (st.owned) {
        button(row, 'Continue', closeModal, { className: 'primary' });
        return;
      }
      button(row, 'Not now', closeModal, { disabled: busy });
      button(row, 'Restore Purchases', restore, { disabled: busy }).dataset.unlock = 'restore';
      button(row, busy ? 'Asking the store…' : 'Unlock the full game' + (st.price ? ' · ' + st.price : ''),
        () => (st.gate ? grownUp() : buy()), { className: 'primary', disabled: busy }).dataset.unlock = 'buy';
    };
    const during = work => {
      busy = true;
      said = '';
      draw();
      return work.then(result => {
        busy = false;
        // The window may have been replaced while the store's own sheet was up.
        if (ui.kind !== 'unlock' || !b.isConnected) return;
        said = result;
        draw();
      });
    };
    const buy = () =>
      during(U.buy().then(r =>
        r.status === 'purchased' ? ''
          : r.status === 'pending' ? 'The purchase is waiting for approval. The road opens by itself once it is approved.'
            : r.status === 'cancelled' ? 'Nothing was bought.'
              : 'The store could not complete the purchase, and nothing was charged. ' + (r.message || 'Try again in a little while.')));
    function restore() {
      during(U.restore().then(r =>
        r.status === 'restored' ? ''
          : r.status === 'none' ? 'No earlier purchase was found for this Apple Account.'
            : 'The store could not be reached. Try again in a little while.'));
    }
    /** The parental gate: three figures in words, entered on a pad that needs no keyboard. */
    function grownUp(again = false) {
      const q = U.question();
      let typed = '';
      b.innerHTML =
        '<p class="dialogue-text">Buying is for grown-ups. To go on, enter these three figures:</p><p class="gate-words">' + esc(q.text) +
        '</p><p class="gate-typed" aria-live="polite"></p><p class="unlock-status" role="status">' + (again ? 'That was not it. Here are three new figures.' : '') +
        '</p><div class="gate-pad"></div><div class="actions"></div>';
      const shown = b.querySelector('.gate-typed'),
        show = () => (shown.textContent = (typed + '···').slice(0, 3).split('').join(' '));
      show();
      const press = n => {
        typed = n === '⌫' ? typed.slice(0, -1) : (typed + n).slice(0, 3);
        show();
        if (typed.length < 3) return;
        if (typed === q.answer) buy();
        else grownUp(true);
      };
      for (const n of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0'])
        button(b.querySelector('.gate-pad'), n, () => press(n)).setAttribute('aria-label', n === '⌫' ? 'Delete' : n);
      button(b.querySelector('.actions'), 'Back', draw);
    }
    draw();
  }
  /** The title's own line and button for the free part, and the HUD when the road opens. */
  function showUnlockState(st = C.Unlock?.state()) {
    const trial = !!st?.store && !st.owned, offer = $('#title-unlock');
    if (!offer) return;
    offer.hidden = !trial;
    // The offer takes the place of the line under the menu, so the title keeps its height.
    $('#title-screen').classList?.toggle('trial', trial);
    offer.querySelector('b').textContent = 'Unlock the full game' + (trial && st.price ? ' · ' + st.price : '');
  }
  let unlockKnown = null;
  C.Unlock?.onChange(st => {
    showUnlockState(st);
    const open = st.store && st.owned;
    if (unlockKnown === false && open) {
      if (ui.kind === 'unlock') unlockWindow();
      else if (started) toast('The road is open', 'The full pilgrimage is unlocked. Thank you.');
    }
    unlockKnown = st.store ? st.owned : null;
  });

  /** A piece's icon in its rarity frame, its name, and what it is. */
  function pieceHead(it) {
    const tier = it.tier || 'common';
    return (
      '<span class="piece-icon rarity-' + tier + '">' + (C.EquipmentView?.icon(it) || '') +
      (it.upgradeLevel ? '<span class="forge-badge">+' + it.upgradeLevel + '</span>' : '') +
      '</span><span class="piece-title"><strong class="tier-' + tier + '">' + esc(it.name) + '</strong><small>' +
      esc(
        [
          C.RARITY_NAMES?.[tier] || tier,
          (C.EquipmentView?.slotNames || slotNames)[it.slot] || it.slot,
          it.itemLevel ? 'level ' + it.itemLevel : ''
        ]
          .filter(Boolean)
          .join(' · ')
      ) +
      '</small></span>'
    );
  }
  function pilgrimStash() {
    const b = openModal(
      'stash',
      'The pilgrim’s chest',
      'Store what you do not wear. The chest and its contents remain in your save.',
      true
    );
    folio();
    b.innerHTML =
      '<div class="stash-columns"><section><h3>Carried</h3><div class="stash-carried"></div></section><section><h3>In the chest</h3><div class="stash-stored"></div></section></div>';
    const carried = b.querySelector('.stash-carried'),
      stored = b.querySelector('.stash-stored'),
      worn = Object.values(game.player.equipment),
      row = (host, id, i, word, move) => {
        const it = C.EquipmentView.displayItem(id);
        if (!it) return;
        const bt = button(
          host,
          '',
          () => {
            if (move(id)) keepPlace(pilgrimStash);
          },
          { className: 'stash-row' }
        );
        bt.dataset.focusKey = word + ':' + i;
        bt.innerHTML = pieceHead(it) + '<span class="stash-verb">' + word + '</span>';
        bt.setAttribute('aria-label', word + ' ' + it.name);
        C.VestryView?.attachTooltip?.(bt, () => C.VestryView.itemTooltip(game, id));
      };
    const loose = game.inventory.filter(id => !worn.includes(id)),
      kept = game.storedItems();
    loose.forEach((id, i) => row(carried, id, i, 'Store', x => game.storeItem(x)));
    kept.forEach((id, i) => row(stored, id, i, 'Take', x => game.takeStoredItem(x)));
    if (!loose.length) carried.innerHTML = '<p class="note">Everything you carry is worn.</p>';
    if (!kept.length) stored.innerHTML = '<p class="note">The chest is empty.</p>';
  }
  function roadShrine() {
    const b = openModal(
      'road-shrine',
      'The travellers’ shrine',
      'Choose one patron for this shrine. The choice remains in this journey.'
    );
    b.innerHTML = '<div class="choice-grid"></div>';
    const descriptions = {
      light: 'Restore 25 vitality and gain 10 protection.',
      blood: 'Spend 10 devotion to restore 35 vitality.',
      nature: 'Restore 25 vitality and remove roots.',
      shadow: 'Restore 15 vitality and leave a brief decoy.'
    };
    for (const [id, domain] of Object.entries(C.DOMAINS)) {
      const bt = button(
        b.querySelector('.choice-grid'),
        '',
        () => {
          if (game.dedicateRoadShrine(id)) closeModal();
        },
        { className: 'choice', disabled: !game.player.unlocked.includes(id) }
      );
      bt.innerHTML = '<strong>' + esc(domain.god) + '</strong><p>' +
        esc(game.player.unlocked.includes(id) ? descriptions[id] : 'Find this god’s altar.') + '</p>';
    }
  }
  function pause() {
    save();
    const b = openModal('pause', 'A moment of stillness', $('#save-status').textContent);
    b.innerHTML = '<div class="dialogue-options"></div>';
    let opts = b.querySelector('.dialogue-options');
    button(opts, 'Resume the pilgrimage', closeModal);
    button(opts, 'Journal', () => journal());
    button(opts, 'Settings & save files', () => settings());
    button(opts, 'Save and return to title', leaveToTitle);
  }
  function settings(tab = 'settings') {
    const s = game?.settings || {
      ...new C.Game().settings,
      ...globalSettings,
      keys: C.mergeKeys(globalSettings.keys)
    };
    C.normalizeVestrySettings?.(s);
    const b = openModal(
      'settings',
      'Settings',
      C.touching?.() ? 'Sound, display, the loot filter, a field guide and your controls.' : 'Sound, display, the loot filter, a field guide and your keys.'
    );
    $('#modal').classList.add('vestry-settings-window');
    const change = (preview = false) => {
      frozenFrame = false;
      Object.assign(globalSettings, s);
      sound.apply(s);
      C.VestryView?.applyScale(s);
      settingsDirty = true;
      if (preview === true) return;
      flushSettings();
      save();
    };
    function saveActions(host) {
      button(host, 'Credits', C.showCredits);
      if (C.Prologue) button(host, 'Watch the prologue', () => C.Prologue.play({ pilgrim: game?.player, sound }));
      if (C.Prologue?.playCards) button(host, 'Read the prologue', () => C.Prologue.playCards({ pilgrim: game?.player, sound }));
      if (started) button(host, 'Export save', exportSave);
      try {
        const primary = localStorage.getItem(C.SAVE_KEY),
          previous = previousRaw(primary),
          newer = inspect(primary).kind === 'unsupported' ? primary : localStorage.getItem(protectedKey),
          original = localStorage.getItem(migrationKey);
        if (newer) button(host, 'Export newer save', () => downloadSave(newer, 'The_Cleric_newer.json'));
        if (original) button(host, 'Export original save', () => downloadSave(original, 'The_Cleric_original.json'));
        if (previous) button(host, 'Export previous journey', () =>
          downloadSave(previous, 'The_Cleric_previous.json'));
      } catch {}
      button(host, 'Import save', () => {
        const request = ++importRequest;
        if (!started) rememberPrimary();
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = '.json,application/json';
        input.style.display = 'none';
        document.body.append(input);
        input.oncancel = () => {
          if (request === importRequest) importRequest++;
          input.remove();
        };
        input.onchange = async () => {
          try {
            if (!input.files?.length || request !== importRequest) return;
            const raw = await input.files[0].text();
            if (request !== importRequest) return;
            const imported = trial(raw);
            if (!imported) throw Error('Invalid save');
            if (!await writer(() => request === importRequest && start(true, imported))) {
              if (request !== importRequest) return;
              tell('Could not open or store this save. Your current journey has been kept.');
              return;
            }
            toast('Journey restored', 'Your imported save is ready.');
          } catch {
            if (request !== importRequest) return;
            tell('This file is not a valid The Cleric save. Your current journey has been kept.');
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
        sound.init();
        sound.apply(s);
        if (id === 'voices') sound.play('vocal_ghoul');
        else sound.preview?.(id, game);
      },
      bindKey(id, bt) {
        recordKey = { id, button: bt, settings: s, change };
        bt.classList.add('recording');
        bt.textContent = 'Press a key';
      },
      saveActions,
      purchase: C.Unlock?.hasStore() ? { state: C.Unlock.state(), open: () => unlockWindow() } : null,
      resume: started ? closeModal : null,
      saveAndLeave: started ? leaveToTitle : null
    });
  }
  function leaveToTitle() {
    const owner = game, result = save();
    if (result?.then) return result.then(ok => { if (ok && game === owner) leaveAfterSave(); });
    if (result) leaveAfterSave();
  }
  function leaveAfterSave() {
    started = false;
    game.paused = true;
    closeModal();
    $('#title-screen').hidden = false;
    $('#hud').hidden = true;
    updateContinue(readSave());
    sound.pause(true);
    sound.scene?.('title');
  }
  function death() {
    const b = openModal(
      'death',
      'The vigil is not over',
      'Equipment, knowledge and completed tasks are kept.'
    );
    folio();
    $('.close').hidden = true;
    b.innerHTML =
      '<div class="dialogue-text death-note"><p>Your prayer bell answers once in the dark. A candle still burns at the entrance.</p></div><div class="actions"></div>';
    const purse = game.gravePurse;
    if (purse) {
      const note = document.createElement('p');
      note.textContent = 'Your purse (' + purse.amount + ' gold) lies where you fell in ' + game.map.name + '. ' + C.purseHelp;
      b.querySelector('.dialogue-text').append(note);
    }
    save();
    button(
      b.querySelector('.actions'),
      'Return to the last candle',
      () => {
        ui.kind = '';
        closeModal();
        game.respawn();
      },
      { className: 'primary' }
    );
  }
  function ending() {
    if (game.storyEnding?.()) {
      storyEpilogue();
      return;
    }
    if (game.flags.ending) {
      epilogue();
      return;
    }
    const b = openModal(
      'ending',
      'A dawn freely chosen',
      'The Hollow Saint is defeated. No new covenant can bind the village without its consent.'
    );
    folio();
    b.innerHTML =
      '<div class="ending-symbol">☀</div><p class="dialogue-text">The bell is still. For the first time, the silence belongs to the people of Bellhollow. Mara asks what should stand in the chapel now.</p><div class="dialogue-options"></div>';
    for (const [id, label] of [
      ['chapel', 'Restore the old chapel, with a freely given covenant.'],
      ['temple', 'Make a shared sanctuary for the different gods.'],
      ['watch', 'Let the village watch keep its own future.']
    ])
      button(b.querySelector('.dialogue-options'), label, () => {
        game.flag('ending', id);
        game.loadArea('village');
        save();
        epilogue();
      });
  }
  function storyEpilogue() {
    const data = game.storyEnding();
    if (!data) return;
    const b = openModal('epilogue', data.title, 'The Fourth Note · your village continues');
    folio();
    b.innerHTML =
      '<div class="ending-symbol">' +
      (game.flags.st_ending === 'command' ? '◈' : '✧') +
      '</div><p class="ending-copy">' +
      esc(data.text) +
      '</p><div class="story-outcomes">' +
      data.consequences.map(t => '<p>' + esc(t) + '</p>').join('') +
      '</div><div class="actions"></div>';
    button(
      b.querySelector('.actions'),
      'Return to Bellhollow',
      () => {
        game.loadArea('village');
        closeModal();
      },
      { className: 'primary' }
    );
  }
  function epilogue() {
    const f = game.flags,
      b = openModal(
        'epilogue',
        'Bellhollow has its dawn',
        'Your journey continues beyond the end of the covenant.'
      );
    folio();
    let future =
      {
        chapel:
          'The chapel bell rings again. The words of its covenant are spoken openly, and every villager has the right to refuse.',
        temple:
          'Four small altars stand beneath a single roof. Different prayers rise from the chapel, and none is taken by force.',
        watch:
          'The villagers hang the broken covenant above their meeting table. They keep their watch, accepting the gods’ help without surrendering their own will.'
      }[f.ending] || 'The village is free.';
    b.innerHTML =
      '<div class="ending-symbol">✧</div><p class="ending-copy">' +
      esc(future) +
      '</p><p class="ending-copy">' +
      esc(
        f.brotherSaved
          ? 'Hester and her brother rebuild the gate together.'
          : 'Hester repairs the gate, leaving a place beside the forge for her brother.'
      ) +
      ' ' +
      esc(
        f.flourResolved
          ? 'Nella opens the storehouse and begins counting tomorrow’s bread.'
          : 'Nella turns the mill by hand until a new wheel can be made.'
      ) +
      ' ' +
      esc(
        f.corvenFate === 'captured'
          ? 'Corven answers before the villagers whose wills he tried to take.'
          : 'The prior’s altered words remain in the archive as evidence.'
      ) +
      '</p><p class="note">' +
      [
        C.count(game.stats.kills, 'foe') + ' defeated',
        C.count(game.stats.seals, 'binding') + ' broken',
        C.count(game.stats.parries, 'perfect guard')
      ].join(' · ') +
      '</p><div class="actions"></div>';
    button(b.querySelector('.actions'), 'Walk through the village', closeModal, {
      className: 'primary'
    });
  }
  function action(a) {
    if (!game) return;
    // Review F10: while the death window waits for "Return to the last candle" no
    // HUD button may replace it (a map opened here could be closed with Escape,
    // leaving the game unpaused at 0 HP with no way back).
    if (ui.kind === 'death' || game.player.hp <= 0) return;
    if (a === 'pause') {
      if (ui.kind) closeModal();
      else pause();
      return;
    }
    if (a === 'journal') {
      journal();
      return;
    }
    if (a === 'requests') {
      journal('requests');
      return;
    }
    if (a === 'inventory') {
      inventory();
      return;
    }
    if (a === 'development') {
      inventory('all', 'development');
      return;
    }
    if (a === 'skills') {
      inventory('all', 'skills');
      return;
    }
    if (a === 'phial1' || a === 'phial2') {
      const kind = a === 'phial1' ? 'water' : 'oil';
      if (!game.usePhial?.(kind)) {
        const ph = game.phials?.();
        if (ph && !ph[kind]) toast('No ' + C.PHIALS[kind].short.toLowerCase() + ' left', 'Phials are found on the fallen and in chests.');
        else if (ph?.cooldown > 0) toast('Not yet', 'The last phial is still working · ' + Math.ceil(ph.cooldown) + ' s');
      }
      refresh();
      return;
    }
    if (a === 'quest-fold') {
      game.settings.questFolded = !game.settings.questFolded;
      refresh();
      keepSetting('questFolded');
      return;
    }
    if (a === 'settings') {
      settings();
      return;
    }
    if (a === 'map') {
      mapModal();
      return;
    }
    if (a === 'directory') {
      directory();
      return;
    }
    if (a === 'navigate') {
      closeModal();
      navigate();
      return;
    }
    if (game.paused) return;
    // Review F11: a fresh attack command is a new input, not the held click.
    if (a === 'attack' || C.MELEE_ATTACKS[a]) game.releaseSpentTarget?.();
    if (a === 'attack') game.attack();
    if (C.MELEE_ATTACKS[a]) game.attack(a);
    if (a === 'guard') {
      game.guard(true);
      guardPulse = Date.now() + 350;
    }
    if (a === 'heal') game.heal();
    if (a === 'skill1') game.skill(1);
    if (a === 'skill2') game.skill(2);
    if (a === 'interact') game.interact();
  }
  $('#interact-hint').addEventListener('click', () => action('interact'));
  // Review UI-07: the little map opens the big one. On a phone held sideways its
  // "Map & routes" button is hidden for room and there is no Tab key, so until now
  // the map could not be opened there at all.
  $('.mini-ring').addEventListener('click', () => action('map'));
  $('.mini-ring').setAttribute('role', 'button');
  $('.mini-ring').setAttribute('title', 'Map & routes');
  for (const button of document.querySelectorAll('[data-melee]')) {
    const hint = () => {
      $('#melee-hint').textContent = C.MELEE_ATTACKS[button.dataset.melee].text;
    };
    button.addEventListener('pointerenter', hint);
    button.addEventListener('focus', hint);
  }
  document
    .querySelectorAll('[data-action]')
    .forEach(b => b.addEventListener('click', () => action(b.dataset.action)));
  $('#new-game').onclick = newGame;
  // Review F26: a Continue that fails says so on the title, which stays usable.
  $('#continue').onclick = () => {
    if (start(true) || !readSave()) return;
    const b = openModal('start-failed', 'The journey could not be opened', 'Your saved journey is untouched.');
    b.innerHTML =
      '<p class="dialogue-text">Something went wrong while preparing the world. Try again, or use Settings & controls to export the save file.</p><div class="actions"></div>';
    button(b.querySelector('.actions'), 'Back to the title', closeModal, { className: 'primary' });
  };
  $('#title-settings').onclick = () => settings();
  if ($('#title-unlock')) $('#title-unlock').onclick = () => unlockWindow();
  showUnlockState();
  unlockKnown = C.Unlock?.hasStore() ? C.Unlock.owned() : null;
  if (updateContinue(readSave())) {
    $('#new-game').classList.remove('primary');
    $('#new-game').textContent = 'Begin a new pilgrimage';
  }
  // v0.24: the title's music starts as soon as the title shows. A browser that
  // blocks audio without a gesture leaves the context suspended; then the first
  // click, key or touch resumes it, and the listeners stay until it is running.
  // The saved Settings (the shared copy over the save's own) apply first, so a
  // music or master volume of 0 is silence here too.
  const titleSettings = () => C.titleSoundSettings(titleSaveSettings, globalSettings);
  let titleShown = false,
    titleArmed = false;
  // WebKit grants sound to the end of a touch, not to its start.
  const titleGestures = ['pointerdown', 'keydown', 'touchstart', 'touchend', 'click'];
  function titleRunning() {
    return sound.ctx?.state === 'running';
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
  // Review r1 #7: the title's Prologue button plays the film through the app's
  // sound buses with the saved levels, so Master or Voices at 0 is silence.
  const titleReplay = $('#title-prologue');
  if (titleReplay && C.Prologue)
    titleReplay.onclick = () => {
      if (!started) sound.apply(titleSettings());
      try {
        sound.init();
      } catch {}
      C.Prologue.play({ sound });
    };
  function titleMusic() {
    if (started) return disarmTitle();
    sound.apply(titleSettings());
    sound.init();
    sound.scene?.('title');
    kickTitleTrack();
    const woke = sound.wake?.();
    Promise.resolve(woke).then(() => {
      if (titleRunning() && !sound._track?.el?.paused) disarmTitle();
    });
  }
  // Starts the title track's own element straight away (still inside the gesture on
  // iPad), instead of waiting for the next animation frame or a resume promise.
  function kickTitleTrack() {
    try {
      const t = sound._track;
      if (t && t.el && t.el.paused && sound.settings && sound.settings.master > 0 && sound.settings.music > 0) {
        t.wanted = true;
        const p = t.el.play();
        if (p && p.catch) p.catch(() => {});
      }
      if (sound.ctx && sound.ctx.state !== 'running' && sound.ctx.resume) {
        const r = sound.ctx.resume();
        if (r && r.catch) r.catch(() => {});
      }
    } catch {}
  }
  function titleGesture() {
    if (started) return disarmTitle();
    // The gesture itself unlocks audio: make the context now, even under the loader.
    sound.init();
    if (titleShown) titleMusic();
  }
  armTitle();
  const showTitle = () => {
    titleShown = true;
    if (!started) titleMusic();
  };
  if (window.ClericBoot?.ready) window.ClericBoot.ready(showTitle);
  else {
    $('#loading').hidden = true;
    showTitle();
  }
  /** The homeward-prayer key (review fix 4): the same as the map window's button. */
  const homeward = () => {
    if (!game.returnToVillage) return;
    if (game.area === 'village')
      game.toast('Already in Bellhollow', 'The homeward prayer is said on the road or in the deep.');
    else game.returnToVillage();
  };
  window.addEventListener('keydown', e => {
    if (recordKey) {
      e.preventDefault();
      if (e.key === 'Escape') {
        recordKey.button.textContent = recordKey.settings.keys[recordKey.id];
        recordKey.button.classList.remove('recording');
        recordKey = null;
        return;
      }
      const k = C.keyName(e);
      if (
        [
          ' ',
          'g',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'Control',
          'Shift',
          'Alt',
          'Meta'
        ].includes(k)
      ) {
        recordKey.button.textContent = 'Reserved · choose another';
        return;
      }
      const r = recordKey,
        old = r.settings.keys[r.id];
      for (const id of Object.keys(r.settings.keys))
        if (r.settings.keys[id] === k) r.settings.keys[id] = old;
      r.settings.keys[r.id] = k;
      r.change();
      recordKey = null;
      settings('controls');
      return;
    }
    // The title's own windows (Settings, the new-journey question) close with Escape too.
    if (!started && ui.kind && e.key === 'Escape') {
      closeModal();
      return;
    }
    if (!game || !started) return;
    const k = C.keyName(e);
    // Ctrl+S, Ctrl+R, Cmd+C belong to the browser, not to walking or striking.
    if ((e.ctrlKey || e.metaKey) && k !== 'Escape') return;
    // Review UI-01: the world keeps Tab, Space and the arrows to itself only while
    // no window is open. Inside a window they are the keyboard's own way around:
    // Tab moves focus, Space presses a button, arrows move a slider, and a space
    // can be typed into a field.
    if (C.worldTakesKey(k, !!ui.kind, e.target)) e.preventDefault();
    if (e.repeat) return;
    if (k === 'Escape') {
      if (ui.kind) closeModal();
      else pause();
      return;
    }
    const binds = game.settings.keys;
    if (ui.kind) {
      // Review UI-01: a letter typed into a field (the name, a search) is text, not
      // the key that closes this window.
      if (k === 'Tab') return;
      if (C.typingTarget(e.target)) return;
      if (
        (k === binds.journal && ui.kind === 'journal') ||
        (k === binds.inventory && ui.kind === 'inventory') ||
        (k === binds.skills && ui.kind === 'inventory') ||
        (k === binds.map && ui.kind === 'map')
      )
        closeModal();
      return;
    }
    keys.add(k);
    for (const id of [
      'fast',
      'power',
      'stun',
      'sweep',
      'whirlwind',
      'heal',
      'skill1',
      'skill2',
      'interact',
      'journal',
      'inventory',
      'skills',
      'phial1',
      'phial2',
      'map',
      'homeward'
    ])
      if (k === binds[id]) {
        e.preventDefault();
        if (id === 'map') mapModal();
        else if (id === 'homeward') homeward();
        else action(id);
      }
    if (k === ' ') game.guard(true);
    if (k === 'g') navigate();
  });
  window.addEventListener('keyup', e => {
    keys.delete(C.keyName(e));
    if (e.key === ' ' && game) game.guard(guardHeld());
  });
  window.addEventListener('blur', () => {
    flushSettings();
    resetInput();
    if (started && !ui.kind) pause();
    else save();
  });
  window.addEventListener('pagehide', () => {
    flushSettings();
    saveNow();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      flushSettings();
      saveNow();
      resetInput();
      if (started && !ui.kind) pause();
      else save();
    }
    // A hidden tab is silent, and sounds again when it is shown (review A-06).
    sound.hidden?.(document.hidden);
  });
  function resizeInterface() {
    // Keep the 1280 × 720 layout as the reference and leave room on short displays.
    const w = window.innerWidth, h = window.innerHeight,
      scale = Math.max(1, Math.min(1.5, w / 1280, h / 720));
    document.documentElement?.style.setProperty('--hud-scale', scale);
    // A tablet has its own layout and scale (tablet.css); turning it or sharing the
    // screen with another app may enter or leave it.
    const { tabletScale, isTablet, touching } = globalThis.Cleric || {};
    document.documentElement?.style.setProperty('--tablet-scale', tabletScale?.(w, h) ?? 1);
    document.body?.classList?.toggle('tablet', !!isTablet?.(touching?.(), w, h));
  }
  resizeInterface();
  function resized() {
    frozenFrame = false;
    resizeInterface();
    renderer?.resize();
  }
  window.addEventListener('resize', resized);
  /** The first finger (or a tablet's coarse pointer) brings the touch layout. */
  function useTouch() {
    if (C.touching?.()) return;
    document.body.classList.add('touch');
    resized();
  }
  // Review A-06: a suspended audio context (a tab that was hidden, a browser that
  // waits for a gesture) used to come back only on a press on the world itself.
  // Any key or press does it now, in a window too.
  // (On the document: the window's capture listeners are the title's own, which
  // are removed once its music runs.)
  for (const gesture of ['pointerdown', 'keydown'])
    document.addEventListener(gesture, () => {
        if (started && C.soundNeedsWake(sound)) sound.wake?.();
      }, { capture: true, passive: true });
  // WebKit grants sound to the end of a touch, not to its start.
  for (const gesture of ['touchend', 'click'])
    document.addEventListener(gesture, () => {
        if (started && C.soundNeedsWake(sound)) sound.wake?.();
      }, { capture: true, passive: true });
  const canvas = $('#world');
  function guardHeld() {
    return !!(mouseButtons & 2) || touchGuard || padGuard || keys.has(' ') || Date.now() < guardPulse;
  }
  function syncMouse(e) {
    if (worldPointer === null || e.pointerId !== worldPointer) return;
    const before = mouseButtons;
    mouseButtons = e.buttons;
    if (!(mouseButtons & 1)) mouseDown = false;
    if ((before ^ mouseButtons) & 2) game.guard(guardHeld());
    if ((mouseButtons & 1) && !(before & 1)) pressWorld(e);
    if (!mouseButtons) worldPointer = null;
  }
  function cancelMouse(e) {
    if (worldPointer === null || e.pointerId !== worldPointer) return;
    worldPointer = null;
    mouseDown = false;
    mouseButtons = 0;
    game.guard(guardHeld());
  }
  window.addEventListener('pointermove', syncMouse);
  window.addEventListener('pointerup', syncMouse);
  window.addEventListener('pointercancel', cancelMouse);
  canvas.addEventListener('lostpointercapture', cancelMouse);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  const touchOwns = e => e.pointerType === 'touch' && (typeof window.TouchEvent !== 'undefined' || 'ontouchstart' in window);
  canvas.addEventListener('pointermove', e => {
    if (touchOwns(e)) return;
    if (game && renderer) {
      if (e.pointerType === 'touch') {
        dragWorld(e);
        return;
      }
      fingers = false;
      game.aim = renderer.fromScreen(e.clientX, e.clientY);
      renderer.lootPointer = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY };
    }
  });
  canvas.addEventListener('pointerleave', () => {
    if (renderer) renderer.lootPointer = null;
  });
  canvas.addEventListener('pointerdown', e => {
    if (touchOwns(e)) return;
    if (!game || game.paused) return;
    sound.init();
    if (e.pointerType === 'touch') {
      useTouch();
      fingers = true;
      renderer.lootPointer = null;
      worldTouch = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp };
      worldPointerAt = Date.now();
      return;
    }
    fingers = false;
    worldPointer = e.pointerId;
    canvas.setPointerCapture?.(worldPointer);
    syncMouse(e);
  });
  // The finger resting on the world, until it is a tap or becomes the stick.
  let worldTouch = null;
  /** A thumb dragging on the left of the world raises the stick under itself. */
  function dragWorld(e) {
    if (e.pointerId === joyId) return setJoy(e);
    const from = worldTouch;
    if (!from || e.pointerId !== from.id || joyId !== null || game.paused) return;
    if (from.x > window.innerWidth * 0.45 || Math.hypot(e.clientX - from.x, e.clientY - from.y) <= C.TAP.slip) return;
    worldTouch = null;
    canvas.setPointerCapture?.(e.pointerId);
    takeStick(e, from);
    setJoy(e);
  }
  for (const type of ['pointerup', 'pointercancel'])
    canvas.addEventListener(type, e => {
      if (touchOwns(e)) return;
      if (e.pointerId === joyId) return dropStick();
      const from = worldTouch;
      if (!from || e.pointerId !== from.id) return;
      worldTouch = null;
      if (type === 'pointerup' && !game?.paused && C.isTap?.(from, { x: e.clientX, y: e.clientY, t: e.timeStamp }))
        tapWorld(e.clientX, e.clientY);
    });
  /** A tap: go to what lies under the finger and use it, fight it, or walk there. */
  function tapWorld(x, y) {
    if (!renderer || (renderer.onWorld && !renderer.onWorld(x, y))) return;
    const picked = C.pickNear((a, b) => renderer.pick(a, b), x, y);
    if (picked && game.enemies.includes(picked)) {
      game.setAttackTarget?.(picked);
      return;
    }
    game.clearAttackTarget?.();
    if (picked) {
      if (Math.hypot(picked.x - game.player.x, picked.y - game.player.y) < 2.35) game.interact(picked);
      else game.approach(picked);
      return;
    }
    const t = renderer.fromScreen(x, y);
    if (game.walkToward(t.x, t.y)) renderer.walkMark = { ...game.path.at(-1), at: game.time };
  }
  function pressWorld(e) {
    // Review F12: a click on the bars beside or above the painted world is not a
    // walk order to an off-screen tile.
    if (renderer.onWorld && !renderer.onWorld(e.clientX, e.clientY)) return;
    const picked = renderer.pick(e.clientX, e.clientY);
    if (picked && !game.enemies.includes(picked)) {
      game.clearAttackTarget?.();
      if (Math.hypot(picked.x - game.player.x, picked.y - game.player.y) < 2.35)
        game.interact(picked);
      else game.approach(picked);
      return;
    }
    if (picked && game.enemies.includes(picked)) {
      game.aim = { x: picked.x, y: picked.y };
      if (e.shiftKey) {
        game.clearAttackTarget?.();
        game.path = [];
        mouseDown = true;
        game.attack();
      } else {
        game.setAttackTarget?.(picked);
        mouseDown = true;
      }
      return;
    }
    game.clearAttackTarget?.();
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
  let joyId = null,
    joyBase = null;
  const stick = $('#joystick');
  /** The stick answers `e`'s finger; `at` lifts it from its place to where the thumb landed. */
  function takeStick(e, at) {
    joyId = e.pointerId;
    stick.style.transform = '';
    const r = C.clientRect(stick),
      zoom = (stick.offsetWidth && r.width / stick.offsetWidth) || 1;
    joyBase = { x: r.left + r.width / 2, y: r.top + r.height / 2, reach: r.width * 0.32, zoom };
    stick.classList.add('held');
    if (!at) return;
    stick.style.transform =
      'translate(' + (at.x - joyBase.x) / zoom + 'px,' + (at.y - joyBase.y) / zoom + 'px)';
    joyBase.x = at.x;
    joyBase.y = at.y;
  }
  dropStick = () => {
    joyId = joyBase = null;
    joy = { x: 0, y: 0 };
    stick.classList?.remove('held');
    stick.style.transform = '';
    const knob = stick.querySelector('i');
    if (knob) knob.style.transform = '';
  };
  stick.addEventListener('pointerdown', e => {
    if (touchOwns(e)) return;
    if (!game || game.paused) return;
    fingers = true;
    stick.setPointerCapture(e.pointerId);
    stickPointerAt = Date.now();
    takeStick(e);
    setJoy(e);
  });
  stick.addEventListener('pointermove', e => {
    if (touchOwns(e)) return;
    if (e.pointerId === joyId) setJoy(e);
  });
  for (const type of ['pointerup', 'pointercancel'])
    stick.addEventListener(type, e => {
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
    if (!joyBase || game?.paused) return;
    const { reach, zoom } = joyBase,
      x = e.clientX - joyBase.x,
      y = e.clientY - joyBase.y,
      l = Math.hypot(x, y) || 1,
      m = Math.min(reach, l);
    // A resting thumb trembles: the first tenth of the way is still.
    joy = m < reach * 0.1 ? { x: 0, y: 0 } : { x: ((x / l) * m) / reach, y: ((y / l) * m) / reach };
    stick.querySelector('i').style.transform =
      'translate(' + ((x / l) * m) / zoom + 'px,' + ((y / l) * m) / zoom + 'px)';
  }
  // A blow taken, a guard, a level: felt as well as heard (C.haptic, touch.js). "Camera
  // feedback" at nought in Settings turns it off with the shake.
  const playSound = sound.play;
  sound.play = function (id, ...rest) {
    if (started && game && game.settings.shake !== 0) C.haptic(id);
    return playSound.call(this, id, ...rest);
  };
  // T-14: the great mace held with no foe in reach walks up to the nearest one in
  // sight and strikes it, like a tap on that foe. Steering or letting go ends it.
  let maceLock = false;
  function maceSteps() {
    if (!game || game.paused || game.attackTargetMode || joy.x || joy.y) return;
    if (game.target(game.meleeState('fast')?.reach || 1.5)) return;
    const foe = C.foeToStepTo(game);
    if (foe && game.setAttackTarget(foe)) maceLock = true;
  }
  function maceLets() {
    if (!maceLock) return;
    maceLock = false;
    if (game?.attackTargetMode) {
      game.clearAttackTarget();
      game.path = [];
    }
  }
  // O-01: what a ring button is, said the first times it is pressed.
  let ringUses = null, ringTimer = 0;
  function nameRing(id, b) {
    const entry = C.RING.names[id];
    if (!entry || !document.body.classList.contains('tablet')) return;
    if (!ringUses)
      try {
        ringUses = JSON.parse(localStorage.getItem(C.RING.key) || '{}') || {};
      } catch {
        ringUses = {};
      }
    if ((ringUses[id] || 0) >= C.RING.uses) return;
    ringUses[id] = (ringUses[id] || 0) + 1;
    try {
      localStorage.setItem(C.RING.key, JSON.stringify(ringUses));
    } catch {}
    let plate = $('#ring-name');
    if (!plate) {
      plate = document.createElement('div');
      plate.id = 'ring-name';
      plate.setAttribute('aria-hidden', 'true');
      $('#touch-controls').append(plate);
    }
    plate.innerHTML = '<b>' + esc(/^skill/.test(id) ? b.title || entry[0] : entry[0]) + '</b>' + esc(entry[1]);
    plate.classList.add('shown');
    clearTimeout(ringTimer);
    ringTimer = setTimeout(() => plate.classList.remove('shown'), 2200);
  }
  // A lesson (for a few seconds) or the task in hand (for as long as it says so) that
  // names a ring button makes that button glow.
  const ringTaught = { hint: [], lesson: new Map() };
  function showTaught() {
    const on = new Set([...ringTaught.hint, ...ringTaught.lesson.keys()]);
    for (const b of document.querySelectorAll('.touch-buttons [data-touch]')) b.classList.toggle('taught', on.has(b.dataset.touch));
  }
  function teachRing(text, ms = 0) {
    if (!document.body.classList.contains('tablet')) return;
    const ids = C.ringNamed(text, ['skill1', 'skill2'].map(id => $('[data-touch="' + id + '"]')?.title));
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
  for (const b of document.querySelectorAll('[data-touch]')) {
    b.addEventListener('pointerdown', e => {
      if (touchOwns(e)) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      fingers = true;
      b.__pointerAt = Date.now();
      sound.init();
      let a = b.dataset.touch;
      nameRing(a, b);
      if (a === 'attack') {
        touchAttack = true;
        maceSteps();
      } else if (a === 'guard') touchGuard = true;
      else action(a);
    });
    for (const ty of ['pointerup', 'pointercancel'])
      b.addEventListener(ty, e => {
        if (touchOwns(e)) return;
        if (b.dataset.touch === 'attack') {
          touchAttack = false;
          maceLets();
        }
        if (b.dataset.touch === 'guard') {
          touchGuard = false;
          if (game) game.guard(guardHeld());
        }
      });
  }
  if (matchMedia('(pointer: coarse)').matches) useTouch();
  // UI audit 12/2026: a standard gamepad plays and browses windows (VestryView.readGamepad).
  let padPrev = [],
    padJoy = { x: 0, y: 0 },
    padAttack = false,
    padGuard = false,
    padSeen = false;
  function padWindow(a) {
    const m = $('#modal');
    if (a === 'close') return action('pause');
    const items = [...m.querySelectorAll('button:not([disabled]), a[href], input, select, [tabindex="0"]')]
      .filter(e => e.getClientRects().length);
    const at = items.indexOf(document.activeElement);
    if (a === 'press') return at >= 0 ? items[at].click() : (items[0]?.classList.add('pad-focus'), items[0]?.focus());
    const next = items[(at + (a === 'next' ? 1 : -1) + items.length) % items.length] || items[0];
    m.querySelector('.pad-focus')?.classList.remove('pad-focus');
    next?.classList.add('pad-focus');
    next?.focus();
    next?.scrollIntoView?.({ block: 'nearest' });
  }
  function pollPad() {
    const pads = typeof navigator !== 'undefined' && navigator.getGamepads?.(),
      pad = [...(pads || [])].find(p => p && p.connected);
    if (!pad || !C.VestryView?.readGamepad) {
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
      toast('Gamepad ready', C.VestryView.PAD_GUIDE);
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
  // A fault in the rules stops play at once, before an autosave can replace the last
  // good checkpoint, and says so in the game's own frame. A fault in the painting
  // leaves the rules untouched: see paint() below.
  function frame(ts) {
    try {
      updateFrame(ts);
      requestAnimationFrame(frame);
    } catch (error) {
      console.error('Journey interrupted', error);
      // Do not let a blur autosave replace the last usable checkpoint.
      started = false;
      if (game) game.paused = true;
      const notice = document.createElement('dialog');
      notice.className = 'stopped';
      notice.textContent = 'Play stopped unexpectedly. Your journey is safe: it continues from your last save.';
      const retry = document.createElement('button');
      retry.textContent = 'Continue from the last save';
      retry.onclick = () => window.location.reload();
      notice.append(retry);
      notice.addEventListener?.('cancel', e => e.preventDefault());
      document.body.append(notice);
      notice.showModal();
    }
  }
  /**
   * Draws one frame. A picture that fails to draw must not end the journey: the canvas
   * is put right and the next frame is tried. Only a painter that keeps failing (three
   * frames within two seconds) is passed on to frame() above. Returns whether it drew.
   */
  let paintFaults = [];
  function paint(ts, ...args) {
    try {
      renderer.render(...args);
      return true;
    } catch (error) {
      paintFaults = paintFaults.filter(t => ts - t < 2000);
      paintFaults.push(ts);
      if (paintFaults.length >= 3) throw error;
      console.error('A frame could not be drawn', error);
      const canvas = renderer.canvas;
      if (canvas) canvas.width = canvas.width; // drops a half-finished clip or transform
      renderer.resize();
      return false;
    }
  }
  function updateFrame(ts) {
    let dt = lastFrame ? Math.min(0.133, (ts - lastFrame) / 1000) : 1 / 60;
    lastFrame = ts;
    if (game && renderer && started) {
      pollPad();
      if (game.paused && frozenFrame) {
        sound.update(game, dt);
        return;
      }
      const b = game.settings.keys;
      let sx =
          (keys.has(b.right) || keys.has('ArrowRight') ? 1 : 0) -
          (keys.has(b.left) || keys.has('ArrowLeft') ? 1 : 0) +
          joy.x +
          padJoy.x,
        sy =
          (keys.has(b.down) || keys.has('ArrowDown') ? 1 : 0) -
          (keys.has(b.up) || keys.has('ArrowUp') ? 1 : 0) +
          joy.y +
          padJoy.y;
      let dx = sx + sy,
        dy = sy - sx;
      if (maceLock && (joy.x || joy.y || !game.attackTargetMode)) maceLets();
      if (fingers && !game.paused) game.releaseSpentTarget?.();
      if (touchAttack && !maceLock && !game.paused) maceSteps();
      if (fingers && !game.attackTargetMode) game.aim = null;
      accumulator = game.paused ? 0 : Math.min(accumulator + dt, 0.133);
      // A menu, a dialogue or the fall holds the game (no ticks), but its music plays on.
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
      // v0.23: Low graphics quality draws the world at most C.QUALITY.low.fpsCap times a second.
      const cap = C.renderQuality?.(game).fpsCap || 0;
      if (!cap || ts - lastRender >= 1000 / cap - 4) {
        const renderDt = lastRender ? (ts - lastRender) / 1000 : 0;
        // A frame that failed is drawn again even while the game is held.
        frozenFrame = paint(ts, game.paused ? 1 : accumulator * 60, renderDt, Math.min(0.133, renderDt || 1 / 60)) && game.paused;
        lastRender = ts;
      }
      hudTimer += dt;
      if (hudTimer > 0.08) {
        hudTimer = 0;
        refresh();
        const lesson = game.fieldLesson(document.body.classList.contains('touch'));
        if (lesson) {
          toast(...lesson);
          teachRing(lesson.join('. '), 6000);
        }
      }
    }
  }
  requestAnimationFrame(frame);
  // Source modules share a namespace; the application keeps its input and UI state private.
})();
