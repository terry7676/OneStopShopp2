(() => {
  const wrapper = document.querySelector('.heading-trace');
  const heading = wrapper?.querySelector('h1');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!heading) return;
  const HOLD_MS = 5000;
  let visible = !('IntersectionObserver' in window);
  let paused = false;
  let timer;
  let active;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'headline-motion-toggle';
  toggle.textContent = 'Pause headline animation';
  const actions = wrapper.parentElement.querySelector('.hero-buttons');
  (actions || wrapper).after(toggle);
  const eligible = () => visible && !document.hidden && !motion.matches && !paused;
  const stop = () => {
    window.clearTimeout(timer);
    active?.();
  };
  const schedule = (delay = HOLD_MS) => {
    window.clearTimeout(timer);
    if (eligible()) timer = window.setTimeout(play, delay);
  };
  const ns = 'http://www.w3.org/2000/svg';
  const make = (tag, attrs = {}) => {
    const el = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
    return el;
  };
  const play = () => {
    if (!eligible() || active) return;
    const node = heading.firstChild;
    if (node?.nodeType !== Node.TEXT_NODE) return;
    const box = heading.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const style = getComputedStyle(heading);
    const setFont = el => {
      el.style.fontFamily = style.fontFamily;
      el.style.fontWeight = style.fontWeight;
      el.style.fontSize = style.fontSize;
      el.style.fontStyle = style.fontStyle;
      el.style.fontVariant = style.fontVariant;
      el.style.fontStretch = style.fontStretch;
    };

    // Measure the original font's baseline instead of guessing from its point size.
    const gauge = document.createElement('span');
    gauge.style.cssText = 'position:fixed;left:-10000px;top:0;visibility:hidden;white-space:nowrap;';
    gauge.setAttribute('aria-hidden', 'true');
    setFont(gauge);
    const sample = document.createTextNode('Hg');
    const baseline = document.createElement('i');
    baseline.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline;';
    gauge.append(sample, baseline);
    document.body.append(gauge);
    const range = document.createRange();
    range.selectNode(sample);
    const baselineOffset = baseline.getBoundingClientRect().top - range.getBoundingClientRect().top;
    gauge.remove();

    const svg = make('svg', { width: box.width, height: box.height, 'aria-hidden':'true', focusable:'false' });
    setFont(svg);
    const defs = make('defs');
    const ink = make('linearGradient', { id:'heading-ink', gradientUnits:'userSpaceOnUse', x1:0, y1:0, x2:box.width, y2:0 });
    [['0%','#f4f8ff'],['34%','#7db7ff'],['73%','#af80fc'],['100%','#dcecff']].forEach(([offset,color]) => {
      ink.append(make('stop', {offset, 'stop-color':color}));
    });
    defs.append(ink);
    svg.append(defs);
    const origin = wrapper.getBoundingClientRect();
    let count = 0;
    for (const [i, char] of Array.from(node.data).entries()) {
      if (/\s/.test(char)) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      const rect = range.getBoundingClientRect();
      if (rect.width <= 0) continue;
      const glyph = make('text', {
        class:'headline-glyph',
        x: rect.left - origin.left,
        y: rect.top - origin.top + baselineOffset
      });
      glyph.textContent = char;
      glyph.style.setProperty('--stroke-delay', (count++ * .019).toFixed(3) + 's');
      svg.append(glyph);
    }
    if (!count || !Number.isFinite(baselineOffset)) return;
    wrapper.append(svg);
    wrapper.classList.add('is-inking');
    const clear = () => {
      svg.remove();
      wrapper.classList.remove('is-inking', 'is-resolving');
      active = undefined;
    };
    active = clear;
    timer = window.setTimeout(() => {
      if (!svg.isConnected) return;
      wrapper.classList.add('is-resolving');
      timer = window.setTimeout(() => {
        clear();
        schedule();
      }, 380);
    }, 820 + 19 * (count - 1));
  };

  toggle.addEventListener('click', () => {
    paused = !paused;
    toggle.textContent = paused ? 'Play headline animation' : 'Pause headline animation';
    if (paused) stop();
    else if (eligible()) play();
  });
  const sync = () => {
    toggle.hidden = motion.matches;
    if (eligible()) schedule();
    else stop();
  };
  document.addEventListener('visibilitychange', sync);
  motion.addEventListener?.('change', sync);
  window.addEventListener('resize', () => {
    stop();
    schedule();
  });
  toggle.hidden = motion.matches;

  if (visible) { play(); return; }
  let entered = false;
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .1;
    if (!visible) { stop(); return; }
    if (entered) { schedule(); return; }
    entered = true;
    play();
  }, { threshold: .1 });
  observer.observe(heading);
})();
