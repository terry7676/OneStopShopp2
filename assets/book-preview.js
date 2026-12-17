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
        <img class="book-preview-thumbnail" alt="" />
        <a class="book-preview-amazon" target="_blank" rel="noopener noreferrer">View on Amazon</a>
      </div>
      <div class="book-preview-leaf" aria-hidden="true"><img alt="" /><span></span></div>
    </div>`;
  document.body.append(dialog);
  const title = dialog.querySelector('h2');
  const series = dialog.querySelector('.book-preview-series');
  const coverFace = dialog.querySelector('.book-preview-leaf img');
  const thumbnail = dialog.querySelector('.book-preview-thumbnail');
  const amazon = dialog.querySelector('a');
  let trigger;
  for (const card of cards) {
    const cover = card.querySelector('a img');
    const link = cover?.closest('a');
    const name = card.querySelector('h4')?.innerText.replace(/\s+/g, ' ').trim();
    if (!cover || !link || !name) continue;
    const collection = card.closest('.book-grid')?.previousElementSibling?.textContent.trim() || 'OneStopShopp Solutions';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'book-preview-trigger';
    button.textContent = 'Preview';
    button.setAttribute('aria-label', 'Preview ' + name);
    button.setAttribute('aria-haspopup', 'dialog');
    card.append(button);
    button.addEventListener('click', () => {
      trigger = button;
      title.textContent = name;
      series.textContent = collection;
      coverFace.src = thumbnail.src = cover.currentSrc || cover.src;
      amazon.href = link.href;
      dialog.showModal();
    });
  }
  dialog.addEventListener('close', () => {
    if (trigger?.isConnected) trigger.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
})();
