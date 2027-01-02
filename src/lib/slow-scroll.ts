/** Glides the page down to an element, slowly enough to follow with the eyes. Returns a way to stop it. */
export function slowScrollTo(element: HTMLElement, { wait = 1500, duration = 4000 } = {}): () => void {
  const target = () => Math.max(0, element.getBoundingClientRect().top + window.scrollY - 80);
  let frame = 0;
  const events = ["touchstart", "wheel", "keydown", "mousedown"] as const;
  // Whoever touches the screen takes over
  const stop = () => {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    events.forEach((e) => window.removeEventListener(e, stop));
  };
  const timer = setTimeout(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      window.scrollTo({ top: target(), behavior: "instant" });
      return stop();
    }
    const from = window.scrollY;
    const began = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - began) / duration));
      const eased = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
      window.scrollTo({ top: from + (target() - from) * eased, behavior: "instant" });
      if (p < 1) frame = requestAnimationFrame(tick);
      else stop();
    };
    frame = requestAnimationFrame(tick);
  }, wait);
  events.forEach((e) => window.addEventListener(e, stop, { passive: true }));
  return stop;
}
