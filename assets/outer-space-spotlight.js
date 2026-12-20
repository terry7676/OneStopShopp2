(() => {
  const stage = document.querySelector('.outer-space-stage');
  if (!stage) return;
  const pointer = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  let frame = 0;
  stage.addEventListener('pointermove', e => {
    if (!pointer.matches || e.pointerType === 'touch') return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const rect = stage.getBoundingClientRect();
      const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      stage.style.setProperty('--beam-x', x * 100 + '%');
      stage.style.setProperty('--beam-y', y * 100 + '%');
      stage.style.setProperty('--cover-y', (x - .5) * 20 + 'deg');
      stage.style.setProperty('--cover-x', (.5 - y) * 10 + 'deg');
    });
  }, { passive: true });
  const settle = () => {
    cancelAnimationFrame(frame);
    for (const prop of ['--beam-x','--beam-y','--cover-x','--cover-y']) stage.style.removeProperty(prop);
  };
  stage.addEventListener('pointerleave', settle);
  pointer.addEventListener?.('change', settle);
})();
