(() => {
  const stage = document.getElementById('brand-stage');
  const replay = document.getElementById('replay-brand');
  if (!stage || !replay || !window.matchMedia) return;
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  const play = () => {
    if (preference.matches) return;
    stage.classList.remove('is-playing');
    void stage.offsetWidth;
    stage.classList.add('is-playing');
  };
  const reflect = () => {
    replay.hidden = preference.matches;
    if (preference.matches) stage.classList.remove('is-playing');
  };
  replay.addEventListener('click', play);
  preference.addEventListener?.('change', reflect);
  reflect();
  if (preference.matches) return;
  if (!('IntersectionObserver' in window)) { play(); return; }
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    play();
  }, { threshold: .25 });
  observer.observe(stage);
})();
