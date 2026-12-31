// Shared parts for the project apps: icons, small charts, the sidebar and the pop-over menu.
const App = (() => {
  const { $, el } = Kit;
  const list = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);
  const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  // Builds an element around text and other elements.
  function h(tag, className, ...kids) {
    const node = el(tag, className);
    node.append(...kids.filter((kid) => kid !== null && kid !== undefined && kid !== false));
    return node;
  }

  function svg(tag, attributes, ...kids) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, value));
    node.append(...kids);
    return node;
  }

  const PATHS = {
    today: 'M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z',
    crew: 'M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 20c0-3.5 2.5-6 6-6s6 2.5 6 6M16 11a3 3 0 1 0 0-6M17 14c3 .4 5 2.7 5 6',
    orders: 'M4 8l8-4 8 4v9l-8 4-8-4zM4 8l8 4 8-4M12 12v9',
    owes: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-3.5 2.5-6 6-6 1.5 0 2.8.4 3.8 1.2M15 18h7M19 15l3 3-3 3',
    activity: 'M2 12h5l3-8 4 16 3-8h5',
    search: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5L20 20',
    play: 'M7 4l13 8-13 8z',
    check: 'M4 12.5l5 5L20 6.5',
    down: 'M6 9l6 6 6-6',
    next: 'M9 6l6 6-6 6',
    back: 'M15 6l-6 6 6 6',
    file: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h6',
    jam: 'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z',
    date: 'M4 6h16v15H4zM4 11h16M8 3v5M16 3v5',
    retry: 'M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5',
    ready: 'M4 12.5l5 5L20 6.5',
    call: 'M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4M12 18v.5',
    home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z',
    timeline: 'M4 6h9M8 12h10M12 18h8',
    alert: 'M12 4l9 16H3zM12 10v4M12 17v.5',
    clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
    send: 'M4 12l16-8-5 16-4-6zM11 14l9-10',
    shop: 'M4 10h16v10H4zM3 10l2-6h14l2 6M10 20v-6h4v6',
    layout: 'M4 5h16v14H4zM4 10h16M10 10v9',
    hide: 'M4 4l16 16M9.5 5.4C15 4 19 8 21 12c-.7 1.4-1.6 2.7-2.7 3.8M6 7.5C4.6 8.8 3.7 10.4 3 12c2.3 4.8 7.5 8 12.5 5.9',
    member: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4 3.5-7 8-7s8 3 8 7',
    gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1',
    card: 'M3 6h18v13H3zM3 11h18M7 15h4',
    stamp: 'M9 13c0-2-2-3-2-6a5 5 0 0 1 10 0c0 3-2 4-2 6M5 13h14v4H5zM5 21h14',
    message: 'M4 5h16v11H10l-5 4v-4H4z',
    music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z',
    download: 'M12 4v11M7 11l5 5 5-5M4 20h16',
    shield: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
    pulse: 'M3 12h4l2-6 4 12 3-8 1 2h4',
    plus: 'M12 5v14M5 12h14',
    close: 'M6 6l12 12M18 6L6 18',
    pause: 'M8 5v14M16 5v14',
    map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
    truck: 'M2 7h12v10H2zM14 10h4l4 4v3h-8M7 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17.5 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
    yard: 'M3 20h18M4 20v-6h7v6M13 20v-6h7v6M8 14V8h8v6',
    phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1C11 20 4 13 4 5a1 1 0 0 1 1-1z',
    door: 'M6 21V3h12v18M3 21h18M14 12v.5',
    screen: 'M3 5h18v12H3zM8 21h8M12 17v4',
    agent: 'M12 3v4M5 8h14v11H5zM9 13v1M15 13v1M2 12v4M22 12v4',
    lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
    pin: 'M12 21c5-5.5 7-8.5 7-11.5a7 7 0 1 0-14 0c0 3 2 6 7 11.5zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
    mic: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM6 11.5a6 6 0 0 0 12 0M12 18v3',
    arrow: 'M5 12h14M13 6l6 6-6 6',
    up: 'M12 19V6M6 11l6-6 6 6',
    chart: 'M5 20v-8M12 20V5M19 20V9M3 20h18',
    wave: 'M2 13h4l3-8 4 15 3-10 2 3h4',
    dollar: 'M12 3v18M16.5 7.5C16 6 14.3 5.5 12 5.5c-2.7 0-4.5 1.2-4.5 3.2 0 4.5 9 2 9 6.6 0 2-1.8 3.2-4.5 3.2-2.5 0-4.3-.8-4.8-2.5',
    target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    sparkle: 'M12 3l2 6.5L20.5 12 14 14.5 12 21l-2-6.5L3.5 12 10 9.5zM19 3v4M17 5h4',
    pencil: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
    moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z',
    bell: 'M6 17V11a6 6 0 0 1 12 0v6l1.5 1.5h-15zM10 21h4',
    layers: 'M12 3l9 5-9 5-9-5zM3 12.5l9 5 9-5M3 16.5l9 5 9-5',
    book: 'M5 4h13v16H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11',
    grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    rise: 'M4 17l6-6 4 4 6-8M15 7h5v5',
    fall: 'M4 7l6 6 4-4 6 8M15 17h5v-5',
    lanes: 'M4 6h8M9 12h9M6 18h7M3 3v18',
    question: 'M4 5h16v11H10l-5 4v-4H4z',
  };
  function icon(name) {
    return svg('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'ico' }, svg('path', { d: PATHS[name] }));
  }

  // A score drawn as a ring. The number itself is always written next to it or inside.
  function ring(value, className = 'ring-chart') {
    const circle = (name, share) => svg('circle', { class: name, cx: 24, cy: 24, r: 21, pathLength: 100, 'stroke-dasharray': `${share} 100` });
    return h('div', className, svg('svg', { viewBox: '0 0 48 48', 'aria-hidden': 'true' }, circle('ring-back', 100), circle('ring-front', value)), el('strong', '', String(value)));
  }

  // Small columns. The last one is the current one.
  function columns(values, className = 'cols', current = values.length - 1) {
    const most = Math.max(...values);
    const box = el('div', className);
    box.setAttribute('aria-hidden', 'true');
    values.forEach((value, i) => {
      const bar = el('i', i === current ? 'now' : '');
      bar.style.height = `${Math.max(3, (value / most) * 100)}%`;
      box.append(bar);
    });
    return box;
  }

  function remember(name, value) {
    const url = new URL(location.href);
    url.searchParams.set(name, value);
    history.replaceState(null, '', url);
  }
  const recall = (name, allowed, fallback) => { const value = new URLSearchParams(location.search).get(name); return allowed.includes(value) ? value : fallback; };

  // The sidebar menu. `items` are { id, label, icon, badge, hot }.
  // The open page is kept in the address, so a link or a refresh comes back to it.
  function nav(host, items, current, go) {
    if (host.dataset.view && host.dataset.view !== current) remember('view', current);
    host.dataset.view = current;
    host.replaceChildren(...items.map((item) => {
      const b = Kit.button('', () => { go(item.id); host.querySelector(`[data-go="${item.id}"]`)?.focus({ preventScroll: true }); }, '');
      b.dataset.go = item.id;
      b.append(icon(item.icon), el('span', '', item.label));
      if (item.badge) b.append(el('em', item.hot ? 'hot' : '', String(item.badge)));
      if (item.id === current) b.setAttribute('aria-current', 'page');
      return h('li', '', b);
    }));
  }

  // A pop-over list under a button. Escape, a click outside or a choice closes it.
  function menu(trigger, panel, fill) {
    const shut = (focus) => {
      if (panel.hidden) return;
      panel.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      if (focus) trigger.focus({ preventScroll: true });
    };
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', () => {
      if (!panel.hidden) { shut(); return; }
      fill(shut);
      panel.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      (panel.querySelector('[aria-current]') || panel.querySelector('button'))?.focus({ preventScroll: true });
    });
    panel.addEventListener('keydown', (event) => {
      const items = [...panel.querySelectorAll('button')];
      const by = { ArrowDown: 1, ArrowUp: -1 }[event.key];
      if (event.key === 'Escape') shut(true);
      if (by) { event.preventDefault(); items[(items.indexOf(document.activeElement) + by + items.length) % items.length].focus(); }
    });
    document.addEventListener('click', (event) => { if (!panel.contains(event.target) && !trigger.contains(event.target)) shut(); });
    return shut;
  }

  // On a small screen a choice can change something further down the page. This brings it into view, and does nothing if it's already there.
  function reveal(selector) {
    const node = document.querySelector(selector);
    if (!node) return;
    const box = node.getBoundingClientRect();
    if (box.top >= 0 && box.top < innerHeight * .6) return;
    node.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
  }

  // Names a control, so it can get the focus back after a redraw.
  const key = (node, name) => { node.dataset.key = name; return node; };
  // Redraws an app, puts the focus back and tells a screen reader what changed.
  const updater = (root, render) => (focus, message) => {
    render();
    if (focus) root.querySelector(`[data-key="${focus}"]`)?.focus({ preventScroll: true });
    if (message) Kit.say(message);
  };

  // Boxes drawn in three dimensions, seen from the front right. One unit is `size` pixels.
  // Draw them in order of x, then y, then z, so the near ones cover the far ones.
  function iso(size) {
    const at = (x, y, z = 0) => [((x - y) * .866 * size).toFixed(1), ((x + y) * .5 * size - z * size).toFixed(1)];
    const face = (className, ...points) => svg('polygon', { class: className, points: points.map((p) => at(...p).join(',')).join(' ') });
    const line = (className, ...points) => svg('polyline', { class: className, points: points.map((p) => at(...p).join(',')).join(' ') });
    const box = (x, y, z, w, d, t, className = '') => svg('g', { class: `iso ${className}` },
      face('iso-l', [x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + t], [x, y + d, z + t]),
      face('iso-r', [x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + t], [x + w, y, z + t]),
      face('iso-t', [x, y, z + t], [x + w, y, z + t], [x + w, y + d, z + t], [x, y + d, z + t]));
    return { at, face, line, box };
  }

  return { $, h, svg, icon, ring, columns, nav, menu, list, count, reveal, still, key, updater, iso, remember, recall };
})();
