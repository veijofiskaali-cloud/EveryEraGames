'use strict';
(() => {
  const C = globalThis.Cleric;
  // Share the exact same rendering path with the offline provenance check.
  C.renderCredits = (host, manifest) => {
    const line = (tag, text) => {
      const row = document.createElement(tag);
      row.textContent = text;
      host.append(row);
    };
    line('h3', 'Choirs and arrangements · CC-BY 4.0');
    line('p', 'https://creativecommons.org/licenses/by/4.0/');
    line('p', 'ERH’s three choirs were trimmed and normalized. The Cleric retuned, filtered and layered samples with other sounds and reverb for the spells. The quest stinger uses a filtered excerpt of choir a.wav with bells and organ. The arrangements below retain CC-BY 4.0. On iPad and other Apple devices every recording is played from a copy converted to AAC.');
    const list = license => {
      const groups = new Map();
      for (const [file, credit] of Object.entries(manifest)) {
        if (credit.license !== license) continue;
        const key = [credit.title, credit.author, credit.source].filter(Boolean).join(' — ');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(file.replace(/^audio\//, ''));
      }
      for (const [key, files] of groups) {
        line('p', key);
        line('small', files.join(', '));
      }
    };
    list('CC-BY 4.0');
    line('h3', 'Recorded sources · CC0 1.0');
    line('p', 'https://creativecommons.org/publicdomain/zero/1.0/');
    list('CC0 1.0');
    line('h3', 'The Cleric');
    line('p', 'Original art, synthesis and locally generated guardian dialogue. Full production notes in audio/CREDITS.txt.');
    line('p', 'Intro film: pictures rendered by the game itself; English narration generated locally with Chatterbox TTS by Resemble AI (MIT licence), using the model’s built-in default voice.');
  };
  C.showCredits = () => {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-labelledby', 'credits-heading');
    // The game's own frame (tablet.css, dialog.credits) instead of a bare browser box.
    dialog.className = 'credits';
    dialog.innerHTML = '<div class="credits-top"><h2 id="credits-heading">Credits</h2><button autofocus>Close</button></div>' +
      '<div class="credits-body" tabindex="0" role="region" aria-label="Audio credits">Loading credits…</div>';
    const body = dialog.querySelector('.credits-body');
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.onclose = () => dialog.remove();
    dialog.onkeydown = e => e.stopPropagation();
    document.body.append(dialog);
    dialog.showModal();
    const draw = () => {
      body.textContent = '';
      C.renderCredits(body, C.assetProvenance);
    };
    if (C.assetProvenance) return draw();
    const script = document.createElement('script');
    script.src = 'credits/asset-provenance.js';
    script.onload = draw;
    script.onerror = () => {
      body.innerHTML = 'Credits unavailable. <a style="color:inherit" href="audio/CREDITS.txt" target="_blank" rel="noopener">Open the attribution file</a>';
    };
    document.head.append(script);
  };
  const button = globalThis.document?.getElementById?.('title-credits');
  if (button) button.onclick = C.showCredits;
})();
