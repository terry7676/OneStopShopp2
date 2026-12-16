/* Motion mini is vendored locally; content stays visible if scripts fail. */
(() => {
  const animate = window.BookMotion?.animate;
  if (!animate || !window.matchMedia) return;

  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (preference.matches) return;

  const active = new Set();
  const entrance = (element, distance, delay = 0) => {
    if (preference.matches || !element || element.contains(document.activeElement)) return;
    const controls = animate(
      element,
      { opacity: [0.22, 1], transform: [`translateY(${distance}px)`, "translateY(0px)"] },
      { duration: 0.48, delay, ease: [0.2, 0.7, 0.25, 1] }
    );
    active.add(controls);
    controls.then(() => active.delete(controls), () => active.delete(controls));
  };

  document.querySelectorAll(".hero-content > *").forEach((part, i) => entrance(part, 12, i * 0.07));
  let observer;
  if ("IntersectionObserver" in window) {
    observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting);
      visible.forEach(({ target }, i) => {
        observer.unobserve(target);
        entrance(target, 16, Math.min(i, 3) * 0.065);
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".book-card, #services .card").forEach((card) => {
      // A direct link to a book should stay visible immediately.
      const anchor = document.getElementById(location.hash.slice(1));
      if (!anchor || (!card.contains(anchor) && !anchor.contains(card))) observer.observe(card);
    });
  }

  preference.addEventListener?.("change", (event) => {
    if (!event.matches) return;
    observer?.disconnect();
    active.forEach((controls) => controls.cancel());
    active.clear();
  }, { once: true });
})();
