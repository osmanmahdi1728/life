// Every page: the menu on small screens, and sections that come in as you reach them.
(() => {
  const top = document.querySelector('.top');
  const nav = top.querySelector('nav');
  const toggle = document.createElement('button');
  const open = (on) => { toggle.setAttribute('aria-expanded', String(on)); top.classList.toggle('open', on); };
  toggle.type = 'button';
  toggle.className = 'top-menu';
  toggle.textContent = 'Menu';
  nav.id = 'top-nav';
  toggle.setAttribute('aria-controls', nav.id);
  open(false);
  toggle.addEventListener('click', () => open(!top.classList.contains('open')));
  nav.addEventListener('click', () => open(false));
  document.addEventListener('click', (event) => { if (!top.contains(event.target)) open(false); });
  document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && top.classList.contains('open')) { open(false); toggle.focus(); } });
  nav.before(toggle);
  top.classList.add('js');

  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const PARTS = '.section-head, .card, .with li, .both-map, .both-answers, .jobs > div, .story h2, .problem, .flow li, .limits > div, .notes li, .real-head, .real-body, .inquire .wrap > *';
  // Only things still below the screen wait, so nothing already visible blinks.
  const parts = [...document.querySelectorAll(PARTS)].filter((node) => node.getBoundingClientRect().top > innerHeight);
  const show = (node, delay = 0) => {
    seen.unobserve(node);
    node.style.opacity = '';
    node.animate([{ opacity: 0, translate: '0 36px' }, { opacity: 1, translate: '0 0' }], { duration: 850, delay, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' });
  };
  const seen = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting || entry.boundingClientRect.bottom < 0).forEach((entry, i) => show(entry.target, Math.min(i, 5) * 80));
  }, { rootMargin: '0px 0px -8% 0px' });
  parts.forEach((node) => { node.style.opacity = '0'; seen.observe(node); });
  addEventListener('beforeprint', () => parts.forEach((node) => { node.style.opacity = ''; }));
})();
