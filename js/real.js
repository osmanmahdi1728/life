// The real app: pick a screen on the left, see it on the right.
document.querySelectorAll('.real').forEach((section) => {
  const tabs = [...section.querySelectorAll('[role=tab]')];
  const pick = (tab, focus, event = true) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    if (event) { const url = new URL(location.href); url.searchParams.set('screen', tabs.indexOf(tab) + 1); history.replaceState(null, '', url); }
  };
  const asked = tabs[Number(new URLSearchParams(location.search).get('screen')) - 1];
  if (asked) pick(asked, false, false);
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => pick(tab));
    tab.addEventListener('keydown', (e) => {
      const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (by) { e.preventDefault(); pick(tabs[(i + by + tabs.length) % tabs.length], true); }
    });
  });
});
