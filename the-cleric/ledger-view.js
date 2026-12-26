'use strict';
// The two columns of the cleric's ledger (ledger.js), in the Development screen.
(() => {
  const C = Cleric;
  if (!C.Renderer || !C.LEDGER) return;
  const esc = s =>
    String(s).replace(
      /[&<>"]/g,
      ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]
    );
  /**
   * The margin beside the columns (v0.20): the penances kept and broken at the
   * bell-rope. Neither column counts them. Shown once something is written there.
   */
  function margin(l) {
    const lines = (l.margin || []).slice(-4).reverse();
    if (!lines.length) return '';
    return (
      '<div class="ledger-columns"><div class="ledger-column ledger-margin"><h4>In the margin<strong>' +
      l.margin.length +
      '</strong></h4><ul>' +
      lines.map(m => '<li>' + esc(m.text) + '</li>').join('') +
      '</ul></div></div>'
    );
  }
  /** Adds the ledger to the Development screen. */
  C.drawLedger = function (host, game) {
    const l = game.ledger(),
      standing = game.ledgerStanding(),
      s = C.LEDGER_STANDINGS[standing],
      section = document.createElement('section');
    section.className = 'book-of-hours ledger';
    const column = (id, title) => {
      const deeds = l.deeds
        .filter(d => d.column === id)
        .slice(-4)
        .reverse();
      return (
        '<div class="ledger-column' +
        (standing === id ? ' leads' : '') +
        '"><h4>' +
        title +
        '<strong>' +
        (l[id] || 0) +
        '</strong></h4><ul>' +
        (deeds.length
          ? deeds.map(d => '<li>' + esc(d.text) + '</li>').join('')
          : '<li class="none">Nothing written yet.</li>') +
        '</ul></div>'
      );
    };
    section.innerHTML =
      '<div class="development-section-heading"><div><h3>The two columns</h3><p>The abbey keeps its books in two columns: what was given and what was taken. Your choices on the road are kept the same way. Neither column is wrong, and each has a price.</p></div></div><p class="ledger-standing"><strong>' +
      esc(s.name) +
      '.</strong> ' +
      esc(s.text) +
      '</p><div class="ledger-columns">' +
      column('mercy', 'Given') +
      column('gain', 'Taken') +
      '</div>' +
      margin(l);
    host.append(section);
  };
})();
