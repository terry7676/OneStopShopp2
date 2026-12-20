(() => {
  const defaultBoard = ["NCTABEFC","ORBITSPO","AMARSNWM","DOJWRZCE","RSZAWTST","SJNMNMTP","AUJQBEAP","LNOVAYRP"];
  const defaultWords = ['ORBIT', 'COMET', 'LUNAR', 'NOVA', 'MARS', 'STAR'];
  const line = (start, end, width) => {
    if (start < 0 || end < 0) return [];
    const row = Math.floor(start / width);
    const col = start % width;
    const dy = Math.floor(end / width) - row;
    const dx = end % width - col;
    if (dx && dy && Math.abs(dx) !== Math.abs(dy)) return [];
    return Array.from({ length: Math.max(Math.abs(dx), Math.abs(dy)) + 1 },
      (_, i) => (row + i * Math.sign(dy)) * width + col + i * Math.sign(dx));
  };

  const makePuzzle = ({ board = defaultBoard, words = defaultWords, title = "Outer Space" } = {}) => {
    const width = board.length;
    const game = document.createElement('section');
    game.className = 'space-puzzle';
    game.setAttribute('aria-label', title + ' mini word search');
    game.innerHTML = `
      <p class="space-puzzle-kicker">WEB BONUS · MINI WORD SEARCH</p>
      <p id="space-instructions">Drag across a word, or tap its first and last letters. Words can run straight or diagonally, in either direction.</p>
      <div class="space-puzzle-board" role="group" aria-label="Puzzle letters" aria-describedby="space-instructions"></div>
      <ul class="space-puzzle-words" aria-label="Words to find"></ul>
      <div class="space-puzzle-footer"><p role="status">0 of ${words.length} found</p><button type="button" class="space-reset">Reset</button></div>`;
    const grid = game.querySelector('.space-puzzle-board');
    const bank = game.querySelector('ul');
    const status = game.querySelector('[role=status]');
    const reset = game.querySelector('.space-reset');
    const found = new Set();
    const letters = board.join('');
    const tokens = new Map();
    const buttons = Array.from(letters, (letter, i) => {
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.dataset.cell = i;
      cell.tabIndex = i === 0 ? 0 : -1;
      cell.textContent = letter;
      cell.setAttribute('aria-label', letter + ', row ' + (Math.floor(i / width) + 1) + ', column ' + (i % width + 1));
      grid.append(cell);
      return cell;
    });
    for (const word of words) {
      const item = document.createElement('li');
      item.textContent = word;
      tokens.set(word, item);
      bank.append(item);
    }
    let anchor = -1;
    let activeIndex = 0;
    let pointer = null;
    const paint = path => {
      const selected = new Set(path);
      buttons.forEach((cell, i) => cell.classList.toggle('space-selected', selected.has(i)));
    };
    const setFocus = (i, move) => {
      buttons[activeIndex].tabIndex = -1;
      activeIndex = i;
      buttons[i].tabIndex = 0;
      if (move) buttons[i].focus({ preventScroll: true });
    };
    const finish = (a, b) => {
      anchor = -1;
      paint([]);
      const path = line(a, b, width);
      const guess = path.map(i => letters[i]).join('');
      const reverse = [...guess].reverse().join('');
      const hit = words.find(word => word === guess || word === reverse);
      if (!hit) { status.textContent = 'Not a match. ' + found.size + ' of ' + words.length + ' found.'; return; }
      if (found.has(hit)) { status.textContent = hit + ' is already found.'; return; }
      found.add(hit);
      tokens.get(hit).classList.add('space-word-found');
      tokens.get(hit).setAttribute('aria-label', hit + ', found');
      path.forEach(i => buttons[i].classList.add('space-found'));
      status.textContent = found.size === words.length
        ? 'Mission complete! All ' + words.length + ' words found.'
        : hit + '! ' + found.size + ' of ' + words.length + ' found.';
    };
    const choose = i => {
      setFocus(i, false);
      if (anchor === i) { anchor = -1; paint([]); return; }
      if (anchor >= 0) { finish(anchor, i); return; }
      anchor = i;
      paint([i]);
      status.textContent = 'Start selected. Choose the last letter.';
    };

    const getIndex = el => el?.closest?.('[data-cell]')?.parentElement === grid
      ? Number(el.closest('[data-cell]').dataset.cell) : -1;
    const point = e => getIndex(document.elementFromPoint(e.clientX, e.clientY));
    grid.addEventListener('pointerdown', e => {
      const i = getIndex(e.target);
      if (i < 0 || !e.isPrimary || e.button !== 0) return;
      e.preventDefault();
      pointer = { id: e.pointerId, start: i, dragged: false };
      grid.setPointerCapture(e.pointerId);
      paint([i]);
    });
    grid.addEventListener('pointermove', e => {
      if (pointer?.id !== e.pointerId) return;
      const i = point(e);
      if (i >= 0 && i !== pointer.start) pointer.dragged = true;
      if (pointer.dragged) paint(line(pointer.start, i, width));
    });
    grid.addEventListener('pointerup', e => {
      if (pointer?.id !== e.pointerId) return;
      const { start, dragged } = pointer;
      pointer = null;
      const end = point(e);
      if (end < 0) { paint(anchor < 0 ? [] : [anchor]); return; }
      if (dragged || end !== start) { setFocus(end, false); finish(start, end); }
      else choose(end);
    });
    grid.addEventListener('pointercancel', () => { pointer = null; paint(anchor < 0 ? [] : [anchor]); });
    grid.addEventListener('click', e => {
      const i = getIndex(e.target);
      if (i >= 0 && e.detail === 0) choose(i);
    });
    grid.addEventListener('keydown', e => {
      const i = getIndex(e.target);
      if (i < 0) return;
      const row = Math.floor(i / width);
      const col = i % width;
      const targets = {
        ArrowRight: col < width - 1 ? i + 1 : i,
        ArrowLeft: col > 0 ? i - 1 : i,
        ArrowDown: row < width - 1 ? i + width : i,
        ArrowUp: row > 0 ? i - width : i,
      };
      if (!(e.key in targets)) return;
      e.preventDefault();
      setFocus(targets[e.key], true);
      if (anchor >= 0) paint(line(anchor, targets[e.key], width));
    });
    reset.addEventListener('click', () => {
      found.clear(); anchor = -1; pointer = null; paint([]);
      setFocus(0, false);
      buttons.forEach(cell => cell.classList.remove('space-found'));
      tokens.forEach(token => { token.classList.remove('space-word-found'); token.removeAttribute('aria-label'); });
      status.textContent = '0 of ' + words.length + ' found';
    });
    return game;
  };
  window.oneStopShoppSpacePuzzle = makePuzzle;
})();
