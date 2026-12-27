// Homepage: one message, read by the same model as the message desk. The model is only loaded when it's asked for.
(() => {
  const { $, el, say } = Kit;
  const TOPICS = { track: 'It asks where the delivery is', time: 'It asks for another time', address: 'It changes the address', damage: 'It’s about damage', bill: 'It’s about a bill or a price', access: 'It’s a note for the driver', return: 'It’s a return or a cancellation', person: 'It’s about something else' };
  let words = null;
  const load = (name) => new Promise((resolve, reject) => { const s = el('script'); s.src = `js/${name}.js`; s.onload = resolve; s.onerror = reject; document.head.append(s); });
  $('try-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = $('try-text').value.trim(); const out = $('try-out');
    if (text.split(/\s+/).length < 2) { out.replaceChildren(el('p', '', 'Write at least two words.')); $('try-text').focus(); return; }
    try {
      if (!words) { await Promise.all(['reader', 'reader-words', 'reader-model'].map(load)); words = Reader.lexicon(READER_WORDS); }
      const { topic, sure } = Reader.read(READER_MODEL, words, text);
      const share = Math.min(99, Math.round(sure * 100));
      const next = topic === 'damage' ? 'Damage always goes to a person.' : topic === 'person' || share < 80 ? 'A person would answer this one.' : 'It would answer from the help page.';
      out.replaceChildren(el('strong', '', TOPICS[topic]), el('p', '', `${share}% sure. ${next}`));
      say(`${TOPICS[topic]}. ${share}% sure. ${next}`);
    } catch { out.replaceChildren(el('p', '', 'The model didn’t load. Check your connection and try again.')); }
  });
})();
