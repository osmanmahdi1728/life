// The real app: pick a screen on the left, see it on the right.
document.querySelectorAll('.real').forEach((section) => {
  const tabs = [...section.querySelectorAll('[role=tab]')];
  const pick = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => pick(tab));
    tab.addEventListener('keydown', (e) => {
      const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (by) { e.preventDefault(); pick(tabs[(i + by + tabs.length) % tabs.length], true); }
    });
  });
});
