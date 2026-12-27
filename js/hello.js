// A personal link for outreach: add ?hi=Sam to the address and the page greets Sam.
// Only a short name made of letters is accepted, and it is written as text, never as HTML.
(() => {
  const name = (new URLSearchParams(location.search).get('hi') || '').trim();
  if (!/^[\p{L}][\p{L}\p{M}' -]{0,23}$/u.test(name)) return;
  const line = document.getElementById('hello');
  line.textContent = `Hi ${name}, thanks for taking a look.`;
  line.hidden = false;
})();
