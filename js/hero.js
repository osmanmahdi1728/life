// Homepage opening: one tilted window that goes through the real products, and the page takes each one's color.
(() => {
  const { $, el, button } = Kit;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const SLIDES = [
    ['platform', 'Internal Platform', 'platform.html', 'platform.webp'],
    ['guide', 'Desktop Assistant', 'guide.html', 'assistant.webp'],
    ['desk', 'Delivery Tracker', 'desk.html', 'desk-1.webp'],
    ['board', 'Executive Dashboard', 'board.html', 'board-2.webp'],
    ['ready', 'Launch Checklist', 'ready.html', 'ready-2.webp'],
    ['waz', 'Wazihealth', 'wazihealth.html', 'waz.webp'],
  ];
  const hero = $('hero');
  const frame = $('hero-window');
  const shots = SLIDES.map(([, , , file], i) => {
    if (i === 0) return frame.querySelector('img');
    const img = el('img');
    img.alt = '';
    img.dataset.src = `shots/${file}`;
    frame.append(img);
    return img;
  });
  const dots = SLIDES.map(([, name], i) => {
    const dot = button('', () => { play(false); go(i); }, '');
    dot.setAttribute('aria-label', `Show ${name}`);
    dot.append(el('i'));
    return dot;
  });
  let at = 0;
  let timer = null;
  let turn = 0;

  const load = (img) => { if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; } return img.decode().catch(() => {}); };
  async function go(next) {
    const mine = turn += 1;
    await load(shots[next]);
    if (mine !== turn) return;
    shots.forEach((img, i) => { img.className = i === next ? 'on' : i === at && next !== at ? 'gone' : ''; });
    hero.classList.replace(`p-${SLIDES[at][0]}`, `p-${SLIDES[next][0]}`);
    at = next;
    $('hero-now').href = SLIDES[at][2];
    $('hero-name').textContent = SLIDES[at][1];
    dots.forEach((dot, i) => dot.setAttribute('aria-pressed', String(i === at)));
    load(shots[(at + 1) % SLIDES.length]);
  }
  function play(on) {
    clearInterval(timer);
    timer = on ? setInterval(() => { if (!document.hidden && onScreen) go((at + 1) % SLIDES.length); }, 5000) : null;
    hero.classList.toggle('playing', on);
    $('hero-pause').textContent = on ? 'Pause' : 'Play';
  }
  let onScreen = true;
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; }).observe(hero);
  $('hero-pause').addEventListener('click', () => play(!timer));
  $('hero-dots').append(...dots);
  $('hero-play').hidden = false;
  play(!still.matches);
  if (document.readyState === 'complete') go(0); else addEventListener('load', () => go(at));

  // The window leans a little toward the mouse.
  if (still.matches || !matchMedia('(hover: hover)').matches) return;
  hero.addEventListener('pointermove', (event) => {
    frame.style.setProperty('--lean-x', ((event.clientX / innerWidth - 0.5) * 5).toFixed(2));
    frame.style.setProperty('--lean-y', ((event.clientY / innerHeight - 0.5) * -4).toFixed(2));
  });
})();
