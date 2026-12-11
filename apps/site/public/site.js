// @ts-check
// Único script da landing (SITE-02): marca data-play quando [data-animate] entra na tela e
// conta [data-value] de 0 ao valor. O estado final já está no HTML: sem IntersectionObserver
// ou com movimento reduzido, nada muda. Só textContent (CSP script-src 'self').
(() => {
  if (typeof IntersectionObserver !== 'function') return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const COUNT_MS = 1200;
  const money = new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  /** @param {Element} el */
  function countUp(el) {
    const target = Number(el.getAttribute('data-value'));
    if (!Number.isFinite(target)) return;
    let start = -1;
    /** @param {number} now */
    function step(now) {
      if (start < 0) start = now;
      const t = Math.min(1, (now - start) / COUNT_MS);
      // ease-out cúbico
      el.textContent = money.format(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /** @param {Element} block */
  function play(block) {
    block.setAttribute('data-play', '');
    for (const el of block.querySelectorAll('[data-value]')) countUp(el);
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        play(entry.target);
      }
    },
    { threshold: 0.3 },
  );

  // Hero já vem com data-play (CSS toca ao carregar): conta já.
  for (const block of document.querySelectorAll('[data-animate]')) {
    if (block.hasAttribute('data-play')) play(block);
    else observer.observe(block);
  }
})();
