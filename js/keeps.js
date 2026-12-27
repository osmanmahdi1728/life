// Keeps: design a stamp card, then stamp it.
(() => {
  const { $, el, say } = Kit;
  const TOTAL = 10;
  const LOOKS = [
    { name: 'Forest', bg: '#214d3a', ink: '#f3eadc', accent: '#d9743f' },
    { name: 'Lilac', bg: '#ecdcfb', ink: '#23143a', accent: '#d94a2b' },
    { name: 'Night', bg: '#16202e', ink: '#eef3fa', accent: '#e8b84a' },
  ];
  let look = LOOKS[0];
  let ink = look.ink;
  let count = 4;

  const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a, b) => {
    const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };

  function renderCard(stampedNow) {
    const pass = $('pass');
    pass.style.setProperty('--pass-bg', look.bg);
    pass.style.setProperty('--pass-ink', ink);
    pass.style.setProperty('--pass-accent', look.accent);
    $('pass-name').textContent = $('shop').value.trim() || 'Your shop';
    $('pass-reward').textContent = $('reward').value.trim() || 'Your reward';
    $('pass-count').textContent = `${count}/${TOTAL}`;
    $('stamps').setAttribute('aria-label', `${count} of ${TOTAL} stamps`);
    $('stamps').replaceChildren(...Array.from({ length: TOTAL }, (_, i) => {
      const on = i < count;
      return el('span', `${on ? 'on' : ''}${stampedNow && i === count - 1 ? ' pop' : ''}`, on ? '★' : String(i + 1));
    }));
    const full = count === TOTAL;
    $('stamp').textContent = full ? 'Give the reward' : 'Add a stamp';
    $('stamp-note').textContent = full ? 'The card is full. The reward is ready.' : `${TOTAL - count} to go`;
  }

  function renderContrast() {
    const ok = contrast(ink, look.bg) >= 4.5;
    const box = $('contrast');
    box.className = ok ? 'check good' : 'check bad';
    box.replaceChildren(el('span', '', ok ? 'The text is easy to read.' : 'This text is too faint to read on the card.'));
    if (!ok) {
      box.append(Kit.button('Fix it', () => {
        ink = contrast('#ffffff', look.bg) > contrast('#14211c', look.bg) ? '#ffffff' : '#14211c';
        $('ink').value = ink;
        render();
        $('ink').focus();
        say('Fixed. The text is easy to read.');
      }, 'btn quiet'));
    }
  }

  function render() {
    renderCard();
    renderContrast();
  }

  LOOKS.forEach((option, i) => {
    const label = el('label');
    const input = el('input');
    input.type = 'radio';
    input.name = 'look';
    input.checked = i === 0;
    input.addEventListener('change', () => {
      look = option;
      ink = option.ink;
      $('ink').value = ink;
      render();
    });
    const face = el('span', '', option.name);
    face.style.background = option.bg;
    face.style.color = option.ink;
    label.append(input, face);
    $('looks').append(label);
  });

  $('ink').value = ink;
  $('ink').addEventListener('input', () => { ink = $('ink').value; render(); });
  ['shop', 'reward'].forEach((id) => $(id).addEventListener('input', () => renderCard()));
  $('stamp').addEventListener('click', () => {
    if (count === TOTAL) {
      count = 0;
      renderCard();
      $('stamp-note').textContent = 'Reward given. A new card has started.';
    } else {
      count += 1;
      renderCard(true);
    }
    say(`${count} of ${TOTAL} stamps. ${$('stamp-note').textContent}`);
  });

  render();
})();
