(() => {
  const catalog = document.querySelector('#publications');
  if (!catalog) return;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cards = [...catalog.querySelectorAll('.book-card')];
  if ('IntersectionObserver' in window) {
    const sweep = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        if (!motion.matches) entry.target.classList.add('book-cover-swept');
        sweep.unobserve(entry.target);
      }
    }, { threshold: 0.40 });
    cards.forEach(card => {
      const cover = card.querySelector('a:has(img)');
      if (cover) {
        cover.classList.add('book-cover-shine');
        sweep.observe(cover);
      }
    });
  }

  const dialog = document.createElement('dialog');
  if (typeof dialog.showModal !== 'function') return;
  dialog.className = 'book-preview-dialog';
  dialog.setAttribute('aria-labelledby', 'book-preview-title');
  dialog.innerHTML = `
    <form method="dialog"><button class="book-preview-close" aria-label="Close book preview" autofocus>×</button></form>
    <div class="book-preview-stage">
      <div class="book-preview-paper">
        <p class="book-preview-series"></p>
        <h2 id="book-preview-title"></h2>
        <p class="book-preview-author">Terry S. Hilliard</p>
        <div class="book-preview-details"></div>
        <a class="book-preview-amazon" target="_blank" rel="noopener noreferrer">View on Amazon</a>
      </div>
      <div class="book-preview-leaf" aria-hidden="true"><img alt="" /><span></span></div>
    </div>`;
  document.body.append(dialog);
  const title = dialog.querySelector('h2');
  const series = dialog.querySelector('.book-preview-series');
  const coverFace = dialog.querySelector('.book-preview-leaf img');
  const details = dialog.querySelector('.book-preview-details');
  const amazon = dialog.querySelector('a');
  const entries = window.oneStopShoppBookPreviews || {};
  const add = (parent, tag, text, klass) => {
    const node = document.createElement(tag);
    node.textContent = text;
    if (klass) node.className = klass;
    parent.append(node);
    return node;
  };
  const course = (entry) => {
    add(details, 'p', entry.hook, 'preview-hook');
    add(details, 'p', entry.body);
    if (entry.prompt) {
      const activity = add(details, 'div', '', 'preview-activity');
      add(activity, 'p', 'Try this · website activity', 'preview-eyebrow');
      add(activity, 'p', entry.prompt);
      add(details, 'p', 'This is a book overview and companion activity, not a book excerpt.', 'preview-note');
    }
    if (!entry.pages) return;
    const reader = add(details, 'section', '', 'preview-reader');
    add(reader, 'p', 'From the expanded manuscript', 'preview-eyebrow');
    add(reader, 'h3', 'Chapter 1: The Forgotten Map');
    const page = add(reader, 'div', '', 'preview-reader-page');
    const controls = add(reader, 'div', '', 'preview-reader-controls');
    const prev = add(controls, 'button', 'Previous');
    const count = add(controls, 'p', '', 'preview-reader-count');
    count.setAttribute('role', 'status');
    const next = add(controls, 'button', 'Next page');
    prev.type = next.type = 'button';
    const pdf = add(reader, 'a', 'Open the two-page excerpt (PDF)', 'preview-reader-pdf');
    pdf.href = './assets/timeless-friendship-chapter-one.pdf';
    pdf.target = '_blank';
    pdf.rel = 'noopener noreferrer';
    let current = 0;
    const render = () => {
      page.replaceChildren();
      page.scrollTop = 0;
      for (const paragraph of entry.pages[current]) add(page, 'p', paragraph);
      prev.disabled = current === 0;
      next.disabled = current === entry.pages.length - 1;
      count.textContent = 'Page ' + (current + 1) + ' of ' + entry.pages.length;
    };
    prev.addEventListener('click', () => { if (current > 0) { current--; render(); next.focus({preventScroll:true}); } });
    next.addEventListener('click', () => { if (current < entry.pages.length - 1) { current++; render(); prev.focus({preventScroll:true}); } });
    render();
  };
  let trigger;
  for (const card of cards) {
    const cover = card.querySelector('a img');
    const link = cover?.closest('a');
    const name = card.querySelector('h4')?.innerText.replace(/\s+/g, ' ').trim();
    if (!cover || !link || !name) continue;
    const asin = new URL(link.href).pathname.split('/').pop();
    const entry = entries[asin];
    const outer = asin === 'B0FHDQDHW8';
    const canPlay = typeof window.oneStopShoppSpacePuzzle === 'function' && (outer || !!entry?.game);
    const collection = card.closest('.book-grid')?.previousElementSibling?.textContent.trim() || 'OneStopShopp Solutions';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'book-preview-trigger';
    button.textContent = canPlay ? 'Try a puzzle' : entry?.pages ? 'Read a sample' : 'Preview';
    if (canPlay) button.classList.add('space-puzzle-trigger');
    button.setAttribute('aria-label', (canPlay ? 'Try the ' + name + ' puzzle' : 'Preview ' + name));
    button.setAttribute('aria-haspopup', 'dialog');
    card.append(button);
    const open = source => {
      trigger = source;
      title.textContent = name;
      series.textContent = collection;
      coverFace.src = cover.currentSrc || cover.src;
      details.replaceChildren();
      if (canPlay) {
        if (entry?.game?.summary) add(details, 'p', entry.game.summary, 'preview-game-note');
        add(details, 'p', entry?.game ? entry.game.title + ' · a bonus puzzle made for this site.' : 'Try a bonus space-themed puzzle made for this site.', 'preview-game-note');
        details.append(window.oneStopShoppSpacePuzzle(entry?.game));
        if (outer) {
          const printable = add(details, 'a', 'Printable mini puzzle', 'space-print-link');
          printable.href = './outer-space-print.html';
        }
      } else if (entry) {
        course(entry);
      }
      dialog.classList.toggle('space-puzzle-dialog', canPlay);
      dialog.classList.toggle('book-chapter-dialog', !!entry?.pages);
      amazon.textContent = canPlay ? 'View the puzzle book on Amazon' : 'View the book on Amazon';
      amazon.href = link.href;
      dialog.showModal();
      dialog.scrollTop = 0;
    };
    button.addEventListener('click', () => open(button));
    if (outer && canPlay) {
      const featured = document.querySelector('[data-space-spotlight-play]');
      if (featured) {
        featured.hidden = false;
        featured.addEventListener('click', () => open(featured));
      }
    }
  }
  dialog.addEventListener('close', () => {
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
})();
